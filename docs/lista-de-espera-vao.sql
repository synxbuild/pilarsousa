-- ════════════════════════════════════════════════════════════════════════════
-- LISTA DE ESPERA VAO — objetos de base de datos dedicados (Supabase)
--
-- Crea SOLO objetos con prefijo vao_waitlist_. No toca ninguna tabla existente
-- (leads, Respuestas_Game, …). No borra datos. Se puede ejecutar más de una vez:
-- lo que ya existe con la forma correcta se deja como está.
--
-- Modelo de seguridad (el mismo que ya usa el proyecto en public.leads):
--   · RLS activado y SIN policies → las claves públicas (anon / authenticated)
--     no pueden leer ni escribir nada.
--   · Además se les retiran los permisos (defensa en profundidad).
--   · Solo el servidor de Next.js, con la service_role, ejecuta las funciones.
--
-- Entornos: 'production' y 'test' llevan contadores SEPARADOS. Las visitas de
-- desarrollo y de previews nunca consumen números de la lista real.
-- ════════════════════════════════════════════════════════════════════════════

begin;

-- ── 0. Comprobación previa: si ya existe algo con estos nombres y NO tiene la
--       forma esperada, se aborta sin tocar nada (en vez de mezclar estructuras).
do $$
declare
  faltan text;
begin
  if to_regclass('public.vao_waitlist_visits') is not null then
    select string_agg(c, ', ') into faltan
    from unnest(array['id','environment','arrival_position','visitor_token_hash',
                      'created_at','last_seen_at','unlocked_at']) as c
    where not exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'vao_waitlist_visits'
        and column_name = c);
    if faltan is not null then
      raise exception 'public.vao_waitlist_visits ya existe con otra estructura (faltan: %). No se ha modificado nada.', faltan;
    end if;
  end if;

  if to_regclass('public.vao_waitlist_registrations') is not null then
    select string_agg(c, ', ') into faltan
    from unnest(array['id','visit_id','environment','arrival_position',
                      'invitation_code','name','email','email_normalized',
                      'whatsapp_e164','why_now','created_at']) as c
    where not exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'vao_waitlist_registrations'
        and column_name = c);
    if faltan is not null then
      raise exception 'public.vao_waitlist_registrations ya existe con otra estructura (faltan: %). No se ha modificado nada.', faltan;
    end if;
  end if;
end
$$;

-- ── 1. Contadores de llegada (uno por entorno) ──────────────────────────────
-- Una secuencia de Postgres es atómica: dos visitas simultáneas nunca reciben
-- el mismo número. Puede dejar huecos (es lo esperado, ver la explicación).
create sequence if not exists public.vao_waitlist_position_production_seq
  as bigint start with 1 increment by 1 minvalue 1 no cycle;

create sequence if not exists public.vao_waitlist_position_test_seq
  as bigint start with 1 increment by 1 minvalue 1 no cycle;

-- ── 2. Llegadas: una fila por visitante anónimo ─────────────────────────────
create table if not exists public.vao_waitlist_visits (
  id                 uuid        primary key default gen_random_uuid(),
  environment        text        not null
                     check (environment in ('production', 'test')),
  -- Posición de llegada: la asigna la base, nunca el navegador.
  arrival_position   bigint      not null check (arrival_position > 0),
  -- SHA-256 (hex) del identificador anónimo que guarda la cookie del visitante.
  -- Se guarda el hash, no el valor: una fuga de esta tabla no permite
  -- suplantar a nadie.
  visitor_token_hash text        not null
                     check (visitor_token_hash ~ '^[0-9a-f]{64}$'),
  created_at         timestamptz not null default now(),
  last_seen_at       timestamptz not null default now(),
  -- Cuándo resolvió la contraseña del sobre. El registro exige que no sea nulo.
  unlocked_at        timestamptz,
  -- Atribución de la PRIMERA llegada (opcional; la landing funciona sin UTM).
  utm_source         text check (char_length(utm_source)   <= 150),
  utm_medium         text check (char_length(utm_medium)   <= 150),
  utm_campaign       text check (char_length(utm_campaign) <= 150),
  utm_content        text check (char_length(utm_content)  <= 150),
  utm_term           text check (char_length(utm_term)     <= 150),

  constraint vao_waitlist_visits_token_key    unique (visitor_token_hash),
  constraint vao_waitlist_visits_position_key unique (environment, arrival_position),
  -- Destino de la FK compuesta de registrations (garantiza que el número del
  -- registro es exactamente el de su visita).
  constraint vao_waitlist_visits_identity_key unique (id, environment, arrival_position)
);

comment on table public.vao_waitlist_visits is
  'Lista de espera VAO: llegadas anónimas y su número de invitación (posición de llegada). Solo servidor.';

-- ── 3. Registros completados ────────────────────────────────────────────────
create table if not exists public.vao_waitlist_registrations (
  id                  uuid        primary key default gen_random_uuid(),
  visit_id            uuid        not null,
  environment         text        not null
                      check (environment in ('production', 'test')),
  -- Copia de la posición de su visita (la FK compuesta impide que difiera).
  arrival_position    bigint      not null check (arrival_position > 0),
  -- "VAO · 0412". Con 5 cifras o más no se recorta: "VAO · 12345".
  invitation_code     text        generated always as (
                        'VAO · ' || case
                          when arrival_position < 10000
                            then lpad(arrival_position::text, 4, '0')
                          else arrival_position::text
                        end
                      ) stored,
  name                text        not null
                      check (char_length(btrim(name)) between 1 and 120),
  email               text        not null
                      check (char_length(email) between 3 and 254
                             and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  email_normalized    text        generated always as (lower(btrim(email))) stored,
  -- Formato internacional E.164: +34600000000
  whatsapp_e164       text        not null
                      check (whatsapp_e164 ~ '^\+[1-9][0-9]{6,14}$'),
  why_now             text        not null
                      check (char_length(btrim(why_now)) between 1 and 1000),
  -- Consentimiento: pendiente de definir. Quedan preparadas, opcionales.
  privacy_accepted_at timestamptz,
  privacy_version     text        check (char_length(privacy_version) <= 40),
  created_at          timestamptz not null default now(),

  -- Una visita (un navegador) = como mucho un registro.
  constraint vao_waitlist_registrations_visit_key unique (visit_id),
  -- Un email = como mucho un registro por entorno.
  constraint vao_waitlist_registrations_email_key unique (environment, email_normalized),
  constraint vao_waitlist_registrations_visit_fkey
    foreign key (visit_id, environment, arrival_position)
    references public.vao_waitlist_visits (id, environment, arrival_position)
    on update restrict on delete restrict
);

comment on table public.vao_waitlist_registrations is
  'Lista de espera VAO: registros completados. Datos personales. Solo servidor.';

create index if not exists vao_waitlist_registrations_list_idx
  on public.vao_waitlist_registrations (environment, arrival_position);
create index if not exists vao_waitlist_registrations_created_idx
  on public.vao_waitlist_registrations (environment, created_at desc);

-- ── 4. RLS: activado y sin policies ─────────────────────────────────────────
alter table public.vao_waitlist_visits        enable row level security;
alter table public.vao_waitlist_registrations enable row level security;

-- ── 5. Funciones (las únicas puertas de entrada) ────────────────────────────
-- SECURITY INVOKER (por defecto): se ejecutan con los permisos de quien llama,
-- que solo puede ser service_role (ver los GRANT de abajo). search_path vacío y
-- nombres calificados, para que nadie pueda interceptarlas con otro esquema.

-- 5.1 Llegada: devuelve SIEMPRE el mismo número para el mismo visitante.
create or replace function public.vao_waitlist_arrive(
  p_token_hash   text,
  p_environment  text,
  p_utm_source   text default null,
  p_utm_medium   text default null,
  p_utm_campaign text default null,
  p_utm_content  text default null,
  p_utm_term     text default null
)
returns table (visit_id uuid, arrival_position bigint, is_new boolean, unlocked boolean)
language plpgsql
set search_path = ''
as $$
declare
  v_id       uuid;
  v_position bigint;
  v_unlocked timestamptz;
begin
  if p_environment is null or p_environment not in ('production', 'test') then
    raise exception 'vao_waitlist_arrive: entorno no válido' using errcode = '22023';
  end if;
  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'vao_waitlist_arrive: identificador no válido' using errcode = '22023';
  end if;

  -- ¿Ya llegó antes? Se devuelve su número y NO se consume otro.
  select v.id, v.arrival_position, v.unlocked_at
    into v_id, v_position, v_unlocked
    from public.vao_waitlist_visits v
   where v.visitor_token_hash = p_token_hash;

  if found then
    update public.vao_waitlist_visits
       set last_seen_at = now()
     where id = v_id
       and last_seen_at < now() - interval '1 minute';
    return query select v_id, v_position, false, v_unlocked is not null;
    return;
  end if;

  -- Primera llegada: número atómico de la secuencia de su entorno.
  insert into public.vao_waitlist_visits as v
    (environment, arrival_position, visitor_token_hash,
     utm_source, utm_medium, utm_campaign, utm_content, utm_term)
  values (
    p_environment,
    nextval(case p_environment
              when 'production' then 'public.vao_waitlist_position_production_seq'
              else 'public.vao_waitlist_position_test_seq'
            end::regclass),
    p_token_hash,
    left(nullif(btrim(p_utm_source),   ''), 150),
    left(nullif(btrim(p_utm_medium),   ''), 150),
    left(nullif(btrim(p_utm_campaign), ''), 150),
    left(nullif(btrim(p_utm_content),  ''), 150),
    left(nullif(btrim(p_utm_term),     ''), 150)
  )
  on conflict (visitor_token_hash) do nothing
  returning v.id, v.arrival_position into v_id, v_position;

  if v_id is not null then
    return query select v_id, v_position, true, false;
    return;
  end if;

  -- Carrera: otra petición con el mismo identificador insertó primero.
  -- Se devuelve la suya (aquí se pierde un número: hueco aceptado).
  select v.id, v.arrival_position, v.unlocked_at
    into v_id, v_position, v_unlocked
    from public.vao_waitlist_visits v
   where v.visitor_token_hash = p_token_hash;

  return query select v_id, v_position, false, v_unlocked is not null;
end;
$$;

-- 5.2 Sobre abierto: el servidor ya validó la contraseña; aquí solo se anota.
create or replace function public.vao_waitlist_unlock(p_token_hash text)
returns boolean
language plpgsql
set search_path = ''
as $$
begin
  update public.vao_waitlist_visits
     set unlocked_at = coalesce(unlocked_at, now())
   where visitor_token_hash = p_token_hash;
  return found;
end;
$$;

-- 5.3 Registro.
--   status:
--     'created'            → registro nuevo; devuelve su número de invitación
--     'already_registered' → este visitante ya se había registrado; devuelve
--                            el MISMO número (reintentos, doble clic, recarga)
--     'email_taken'        → ese email ya está en la lista desde otro
--                            navegador; NO devuelve número ni modifica nada
--     'locked'             → no resolvió la contraseña
--     'visit_not_found'    → identificador desconocido
create or replace function public.vao_waitlist_register(
  p_token_hash          text,
  p_name                text,
  p_email               text,
  p_whatsapp_e164       text,
  p_why_now             text,
  p_privacy_accepted_at timestamptz default null,
  p_privacy_version     text        default null
)
returns table (status text, invitation_code text, arrival_position bigint)
language plpgsql
set search_path = ''
as $$
declare
  v_visit public.vao_waitlist_visits%rowtype;
  v_code  text;
  v_pos   bigint;
begin
  -- Bloquea la fila de la visita: dos envíos simultáneos del mismo visitante
  -- se procesan de uno en uno (el segundo ve el registro del primero).
  select * into v_visit
    from public.vao_waitlist_visits
   where visitor_token_hash = p_token_hash
   for update;

  if not found then
    return query select 'visit_not_found'::text, null::text, null::bigint;
    return;
  end if;

  if v_visit.unlocked_at is null then
    return query select 'locked'::text, null::text, null::bigint;
    return;
  end if;

  select r.invitation_code, r.arrival_position into v_code, v_pos
    from public.vao_waitlist_registrations r
   where r.visit_id = v_visit.id;
  if found then
    return query select 'already_registered'::text, v_code, v_pos;
    return;
  end if;

  if exists (
    select 1 from public.vao_waitlist_registrations r
     where r.environment = v_visit.environment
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
      (v_visit.id, v_visit.environment, v_visit.arrival_position,
       btrim(p_name), btrim(p_email), p_whatsapp_e164, btrim(p_why_now),
       p_privacy_accepted_at, p_privacy_version)
    returning r.invitation_code, r.arrival_position into v_code, v_pos;
  exception when unique_violation then
    -- Carrera con otro navegador que registró el mismo email a la vez.
    return query select 'email_taken'::text, null::text, null::bigint;
    return;
  end;

  return query select 'created'::text, v_code, v_pos;
end;
$$;

-- ── 6. Permisos: mínimo privilegio ──────────────────────────────────────────
-- Supabase da por defecto TODOS los permisos a anon, authenticated y
-- service_role sobre lo nuevo en public. Aquí se retiran todos —también los de
-- service_role— y después se concede solo lo imprescindible: el servidor puede
-- crear llegadas y registros, pero no borrar ni modificar registros.
-- (El Table Editor y el SQL Editor de Supabase usan otro rol y siguen pudiendo
-- administrar las tablas.)
revoke all on table public.vao_waitlist_visits        from public, anon, authenticated, service_role;
revoke all on table public.vao_waitlist_registrations from public, anon, authenticated, service_role;
revoke all on sequence public.vao_waitlist_position_production_seq from public, anon, authenticated, service_role;
revoke all on sequence public.vao_waitlist_position_test_seq       from public, anon, authenticated, service_role;

revoke all on function public.vao_waitlist_arrive(text, text, text, text, text, text, text) from public, anon, authenticated;
revoke all on function public.vao_waitlist_unlock(text) from public, anon, authenticated;
revoke all on function public.vao_waitlist_register(text, text, text, text, text, timestamptz, text) from public, anon, authenticated;

-- update solo de las columnas que cambian después de llegar.
grant select, insert on table public.vao_waitlist_visits to service_role;
grant update (last_seen_at, unlocked_at) on table public.vao_waitlist_visits to service_role;
grant select, insert         on table public.vao_waitlist_registrations to service_role;
grant usage on sequence public.vao_waitlist_position_production_seq to service_role;
grant usage on sequence public.vao_waitlist_position_test_seq       to service_role;

grant execute on function public.vao_waitlist_arrive(text, text, text, text, text, text, text) to service_role;
grant execute on function public.vao_waitlist_unlock(text) to service_role;
grant execute on function public.vao_waitlist_register(text, text, text, text, text, timestamptz, text) to service_role;

commit;
