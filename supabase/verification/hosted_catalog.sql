-- Read-only catalog snapshot for the seven Milestone 4.0 application tables.
with expected(name) as (
  values ('profiles'), ('workspaces'), ('projects'), ('project_milestones'),
    ('tasks'), ('task_labels'), ('task_label_links')
), relations as (
  select e.name, c.oid, c.relrowsecurity
  from expected e
  left join pg_catalog.pg_class c
    on c.oid = pg_catalog.to_regclass('public.' || e.name)
    and c.relkind in ('r', 'p')
)
select jsonb_build_object(
  'server_version', current_setting('server_version'),
  'migration_versions', (
    select jsonb_agg(version order by version)
    from supabase_migrations.schema_migrations
    where version in ('20261210000000', '20261210010000')
  ),
  'tables', (
    select jsonb_object_agg(r.name, jsonb_build_object(
      'exists', r.oid is not null,
      'rls', r.relrowsecurity,
      'constraints', (
        select coalesce(jsonb_object_agg(c.conname, pg_catalog.pg_get_constraintdef(c.oid)), '{}'::jsonb)
        from pg_catalog.pg_constraint c
        where c.conrelid = r.oid
      ),
      'policies', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'name', p.policyname, 'roles', p.roles, 'operation', p.cmd,
          'mode', p.permissive, 'using', p.qual, 'with_check', p.with_check
        ) order by p.policyname), '[]'::jsonb)
        from pg_catalog.pg_policies p
        where p.schemaname = 'public' and p.tablename = r.name
      ),
      'grants', (
        select jsonb_object_agg(a.role_name, jsonb_build_object(
          'select', has_table_privilege(a.role_name, r.oid, 'SELECT'),
          'insert', has_table_privilege(a.role_name, r.oid, 'INSERT'),
          'update', has_table_privilege(a.role_name, r.oid, 'UPDATE'),
          'delete', has_table_privilege(a.role_name, r.oid, 'DELETE'),
          'truncate', has_table_privilege(a.role_name, r.oid, 'TRUNCATE'),
          'references', has_any_column_privilege(a.role_name, r.oid, 'REFERENCES'),
          'trigger', has_table_privilege(a.role_name, r.oid, 'TRIGGER'),
          'insert_columns', (
            select coalesce(jsonb_agg(c.attname order by c.attname), '[]'::jsonb)
            from pg_catalog.pg_attribute c
            where c.attrelid = r.oid and c.attnum > 0 and not c.attisdropped
              and has_column_privilege(a.role_name, r.oid, c.attnum, 'INSERT')
          ),
          'update_columns', (
            select coalesce(jsonb_agg(c.attname order by c.attname), '[]'::jsonb)
            from pg_catalog.pg_attribute c
            where c.attrelid = r.oid and c.attnum > 0 and not c.attisdropped
              and has_column_privilege(a.role_name, r.oid, c.attnum, 'UPDATE')
          ),
          'select_columns', (
            select coalesce(jsonb_agg(c.attname order by c.attname), '[]'::jsonb)
            from pg_catalog.pg_attribute c
            where c.attrelid = r.oid and c.attnum > 0 and not c.attisdropped
              and has_column_privilege(a.role_name, r.oid, c.attnum, 'SELECT')
          )
        ))
        from (values ('anon'), ('authenticated')) a(role_name)
      )
    ))
    from relations r
  ),
  'profile_trigger_present', exists (
    select 1 from pg_catalog.pg_trigger
    where tgrelid = 'auth.users'::regclass
      and tgname = 'profiles_on_auth_user_insert' and tgenabled in ('O', 'A')
  )
) as audit;
