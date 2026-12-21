-- Mensajes del formulario de Contacto de la web pública. El personal los lee en /staff/messages.
-- Solo AÑADE una tabla. Se accede únicamente desde el servidor (como el resto de tablas).

create table if not exists contact_messages (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 200),
  message text not null check (char_length(message) between 1 and 2000),
  is_read boolean not null default false
);

create index if not exists contact_messages_created_idx on contact_messages (created_at desc);

alter table contact_messages enable row level security;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon')
     and exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on table contact_messages from anon, authenticated;
  end if;
end $$;
