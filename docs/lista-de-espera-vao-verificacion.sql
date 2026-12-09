select 'RLS en vao_waitlist_visits (debe ser true)' as chequeo,
       (select relrowsecurity from pg_class where oid = 'public.vao_waitlist_visits'::regclass)::text as valor
union all
select 'RLS en vao_waitlist_registrations (debe ser true)',
       (select relrowsecurity from pg_class where oid = 'public.vao_waitlist_registrations'::regclass)::text
union all
select 'Policies en las tablas (debe ser 0)',
       (select count(*) from pg_policies where tablename like 'vao_waitlist_%')::text
union all
select 'Permisos de anon / authenticated (debe ser 0)',
       (select count(*) from information_schema.role_table_grants
         where table_name like 'vao_waitlist_%' and grantee in ('anon', 'authenticated'))::text
union all
select 'Permisos de service_role (debe ser solo INSERT y SELECT)',
       (select string_agg(table_name || ': ' || privilege_type, ' | ' order by table_name, privilege_type)
          from information_schema.role_table_grants
         where table_name like 'vao_waitlist_%' and grantee = 'service_role')
union all
select 'Funciones SECURITY DEFINER (debe ser 0)',
       (select count(*) from pg_proc where proname like 'vao_waitlist_%' and prosecdef)::text
union all
select 'Funciones con search_path vacío (debe ser 3)',
       (select count(*) from pg_proc
         where proname like 'vao_waitlist_%'
           and array_to_string(proconfig, ',') like '%search_path=""%')::text
union all
select 'anon puede ejecutar arrive (debe ser false)',
       has_function_privilege('anon', 'public.vao_waitlist_arrive(text,text,text,text,text,text,text)', 'execute')::text
union all
select 'authenticated puede ejecutar register (debe ser false)',
       has_function_privilege('authenticated', 'public.vao_waitlist_register(text,text,text,text,text,timestamptz,text)', 'execute')::text
union all
select 'service_role puede ejecutar register (debe ser true)',
       has_function_privilege('service_role', 'public.vao_waitlist_register(text,text,text,text,text,timestamptz,text)', 'execute')::text
union all
select 'Registros guardados (debe ser 0)',
       (select count(*) from public.vao_waitlist_registrations)::text
union all
select 'Llegadas guardadas (debe ser 0)',
       (select count(*) from public.vao_waitlist_visits)::text;
