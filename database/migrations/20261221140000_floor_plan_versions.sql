-- Historial del plano del local: cada vez que se guarda el plano se añade una versión
-- (imagen + posición/aforo/zona de cada mesa). Así una reserva pasada puede mostrar el
-- plano que tenía el local en su fecha, aunque después se cambie. Solo AÑADE una tabla.

create table if not exists floor_plan_versions (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  plan_url text,
  tables jsonb not null default '[]'::jsonb
);

create index if not exists floor_plan_versions_created_idx on floor_plan_versions (created_at desc);

alter table floor_plan_versions enable row level security;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon')
     and exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on table floor_plan_versions from anon, authenticated;
  end if;
end $$;

-- Versión inicial = el plano actual (solo si todavía no hay ninguna)
insert into floor_plan_versions (plan_url, tables)
select
  (select floor_plan_url from restaurant_settings where id = 1),
  coalesce(
    (
      select jsonb_agg(
        jsonb_build_object(
          'id', id::text,
          'number', number,
          'capacity', capacity,
          'zone', zone,
          'x', pos_x,
          'y', pos_y
        )
        order by sort_order asc, number asc
      )
      from restaurant_tables
      where is_active = true and deleted = false
    ),
    '[]'::jsonb
  )
where not exists (select 1 from floor_plan_versions);
