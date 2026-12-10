-- LISTA DE ESPERA VAO — número por REGISTRO, no por navegador ni por visita.
-- Ejecutar en el SQL Editor del proyecto omqgkvgzxnhmxrpjdryj.
--
-- Conserva todas las filas y los códigos ya asignados. Permite varios emails
-- desde una visita y rechaza un email repetido incluso desde el mismo navegador.
-- El contador cambia en la misma transacción que el INSERT: si el registro
-- falla o está repetido, no consume un número. Producción y test van separados.
-- Se puede ejecutar otra vez sin reiniciar contadores.

begin;

-- Impide que un alta se cuele entre la lectura del último número y el cambio.
lock table public.vao_waitlist_registrations in share row exclusive mode;

alter table public.vao_waitlist_registrations
  add column if not exists registration_position bigint;

-- Los códigos existentes conservan su número original.
update public.vao_waitlist_registrations
   set registration_position = arrival_position
 where registration_position is null;

alter table public.vao_waitlist_registrations
  alter column registration_position set not null,
  alter column invitation_code drop expression if exists,
  alter column invitation_code set not null;

-- DROP EXPRESSION conserva los valores de la columna. A partir de ahora los
-- asigna el trigger, sin depender de la posición de llegada de la visita.
alter table public.vao_waitlist_registrations
  drop constraint if exists vao_waitlist_registrations_visit_key;

do $$
begin
  if not exists (
    select 1 from pg_constraint
     where conrelid = 'public.vao_waitlist_registrations'::regclass
       and conname = 'vao_waitlist_registrations_registration_position_check'
  ) then
    alter table public.vao_waitlist_registrations
      add constraint vao_waitlist_registrations_registration_position_check
      check (registration_position > 0);
  end if;
end;
$$;

create unique index if not exists vao_waitlist_registrations_number_key
  on public.vao_waitlist_registrations (environment, registration_position);
create unique index if not exists vao_waitlist_registrations_code_key
  on public.vao_waitlist_registrations (environment, invitation_code);
create index if not exists vao_waitlist_registrations_visit_idx
  on public.vao_waitlist_registrations (visit_id);

create table if not exists public.vao_waitlist_registration_counters (
  environment text primary key check (environment in ('production', 'test')),
  last_position bigint not null check (last_position >= 0)
);

insert into public.vao_waitlist_registration_counters as c
  (environment, last_position)
select e.environment, coalesce(max(r.registration_position), 0)
  from (values ('production'::text), ('test'::text)) as e(environment)
  left join public.vao_waitlist_registrations r
    on r.environment = e.environment
 group by e.environment
on conflict (environment) do update
  set last_position = greatest(c.last_position, excluded.last_position);

create or replace function public.vao_waitlist_assign_registration_number()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_position bigint;
begin
  -- El UPDATE bloquea la fila de este entorno hasta el COMMIT. Dos registros
  -- concurrentes reciben números distintos; un fallo revierte el contador.
  insert into public.vao_waitlist_registration_counters as c
    (environment, last_position)
  values (new.environment, 1)
  on conflict (environment) do update
    set last_position = c.last_position + 1
  returning c.last_position into v_position;

  new.registration_position := v_position;
  new.invitation_code := 'VAO · ' || case
    when v_position < 10000 then lpad(v_position::text, 4, '0')
    else v_position::text
  end;
  return new;
end;
$$;

drop trigger if exists vao_waitlist_registration_number
  on public.vao_waitlist_registrations;
create trigger vao_waitlist_registration_number
  before insert on public.vao_waitlist_registrations
  for each row
  execute function public.vao_waitlist_assign_registration_number();

create or replace function public.vao_waitlist_register_v2(
  p_token_hash text,
  p_environment text,
  p_name text,
  p_email text,
  p_whatsapp_e164 text,
  p_why_now text,
  p_privacy_accepted_at timestamptz default null,
  p_privacy_version text default null
)
returns table (status text, invitation_code text, registration_position bigint)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_visit public.vao_waitlist_visits%rowtype;
  v_code text;
  v_position bigint;
begin
  if p_environment is null or p_environment not in ('production', 'test') then
    raise exception 'vao_waitlist_register_v2: entorno no válido'
      using errcode = '22023';
  end if;

  select v.* into v_visit
    from public.vao_waitlist_visits v
   where v.visitor_token_hash = p_token_hash
     and v.environment = p_environment
   for update;

  if not found then
    return query select 'visit_not_found'::text, null::text, null::bigint;
    return;
  end if;
  if v_visit.unlocked_at is null then
    return query select 'locked'::text, null::text, null::bigint;
    return;
  end if;

  -- Se comprueba el EMAIL, aunque esa visita ya haya registrado a otra persona.
  if exists (
    select 1 from public.vao_waitlist_registrations r
     where r.environment = p_environment
       and r.email_normalized = lower(btrim(p_email))
  ) then
    return query select 'email_taken'::text, null::text, null::bigint;
    return;
  end if;

  begin
    insert into public.vao_waitlist_registrations as r
      (visit_id, environment, arrival_position, name, email, whatsapp_e164,
       why_now, privacy_accepted_at, privacy_version)
    values
      (v_visit.id, p_environment, v_visit.arrival_position,
       btrim(p_name), btrim(p_email), p_whatsapp_e164, btrim(p_why_now),
       p_privacy_accepted_at, p_privacy_version)
    returning r.invitation_code, r.registration_position into v_code, v_position;
  exception when unique_violation then
    -- Otro navegador pudo registrar el mismo email mientras este esperaba
    -- el contador. El subbloque revierte también su incremento.
    if exists (
      select 1 from public.vao_waitlist_registrations r
       where r.environment = p_environment
         and r.email_normalized = lower(btrim(p_email))
    ) then
      return query select 'email_taken'::text, null::text, null::bigint;
      return;
    end if;
    raise;
  end;

  return query select 'created'::text, v_code, v_position;
end;
$$;

-- Compatibilidad con el despliegue anterior mientras se publica el nuevo.
-- Esta función deja de devolver el primer registro de la visita.
create or replace function public.vao_waitlist_register(
  p_token_hash text,
  p_name text,
  p_email text,
  p_whatsapp_e164 text,
  p_why_now text,
  p_privacy_accepted_at timestamptz default null,
  p_privacy_version text default null
)
returns table (status text, invitation_code text, arrival_position bigint)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_environment text;
begin
  select v.environment into v_environment
    from public.vao_waitlist_visits v
   where v.visitor_token_hash = p_token_hash;
  if not found then
    return query select 'visit_not_found'::text, null::text, null::bigint;
    return;
  end if;
  return query
    select r.status, r.invitation_code, r.registration_position
      from public.vao_waitlist_register_v2(
        p_token_hash, v_environment, p_name, p_email, p_whatsapp_e164,
        p_why_now, p_privacy_accepted_at, p_privacy_version
      ) r;
end;
$$;

-- Mantiene los datos privados. No se abre acceso a las claves del navegador.
alter table public.vao_waitlist_registration_counters enable row level security;
revoke all on table public.vao_waitlist_registration_counters
  from public, anon, authenticated, service_role;
grant select, insert on table public.vao_waitlist_registration_counters
  to service_role;
grant update (last_position) on public.vao_waitlist_registration_counters
  to service_role;

revoke all on function public.vao_waitlist_assign_registration_number()
  from public, anon, authenticated;
revoke all on function public.vao_waitlist_register_v2(text,text,text,text,text,text,timestamptz,text)
  from public, anon, authenticated;
revoke all on function public.vao_waitlist_register(text,text,text,text,text,timestamptz,text)
  from public, anon, authenticated;
grant execute on function public.vao_waitlist_assign_registration_number()
  to service_role;
grant execute on function public.vao_waitlist_register_v2(text,text,text,text,text,text,timestamptz,text)
  to service_role;
grant execute on function public.vao_waitlist_register(text,text,text,text,text,timestamptz,text)
  to service_role;

comment on column public.vao_waitlist_registrations.registration_position is
  'Orden del registro completado; determina el código VAO. Independiente de la llegada.';
comment on table public.vao_waitlist_registration_counters is
  'Contador transaccional de registros VAO por entorno. Solo servidor.';

notify pgrst, 'reload schema';
commit;

-- Resultado esperado si solo estaba el primer registro: production, 1, 2, 1.
select c.environment,
       c.last_position as ultimo_numero,
       c.last_position + 1 as siguiente_numero,
       (select count(*) from public.vao_waitlist_registrations r
         where r.environment = c.environment) as registros_guardados
  from public.vao_waitlist_registration_counters c
 order by c.environment;
