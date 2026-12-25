-- EatTime / Taipei — estado actual del esquema (PostgreSQL)
-- Este archivo es la fuente de verdad para un host NUEVO (Supabase, Neon, VPS…).
-- Historia de cambios y cómo migrar: database/README.md
-- No usa auth.users ni Supabase Auth: las cuentas viven en public.users.
-- El backend de Next.js se conecta con DATABASE_URL (rol postgres / pooler).
-- No incluye las tablas viejas dish_ingredients / dish_allergens (siguen en Supabase, vacías).

-- ---------------------------------------------------------------------------
-- Utilidad: actualizar updated_at en cada UPDATE
-- ---------------------------------------------------------------------------
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Usuarios (auth propia: email + hash de contraseña)
-- ---------------------------------------------------------------------------
create table if not exists users (
  id bigint generated always as identity primary key,
  email text not null,
  password_hash text not null,
  first_name text not null,
  last_name text not null,
  photo_url text,
  role text not null default 'customer',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint users_email_unique unique (email),
  constraint users_email_format check (position('@' in email) > 1),
  constraint users_role_allowed check (role in ('customer', 'employee', 'admin'))
);

create trigger users_set_updated_at
before update on users
for each row
execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- Sesiones (cookie httpOnly en el backend; no JWT suelto en localStorage)
-- ---------------------------------------------------------------------------
create table if not exists sessions (
  id bigint generated always as identity primary key,
  user_id bigint not null references users(id) on delete cascade,
  token_hash text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  constraint sessions_token_hash_unique unique (token_hash)
);

create index if not exists sessions_user_id_idx on sessions (user_id);
create index if not exists sessions_expires_at_idx on sessions (expires_at);

-- ---------------------------------------------------------------------------
-- Categorías de carta (catálogo). dishes.category guarda el nombre en texto.
-- ---------------------------------------------------------------------------
create table if not exists categories (
  id bigint generated always as identity primary key,
  name text not null,
  created_at timestamptz not null default now(),
  constraint categories_name_unique unique (name)
);

create index if not exists categories_name_idx on categories (name);

-- ---------------------------------------------------------------------------
-- Platillos
-- ---------------------------------------------------------------------------
create table if not exists dishes (
  id bigint generated always as identity primary key,
  name text not null,
  description text not null,
  -- numeric evita el error actual de Mongo: price como string
  price numeric(10, 2) not null,
  image_url text not null,
  category text not null,
  stock integer not null default 0,
  is_available boolean not null default true,
  recommendation text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint dishes_price_non_negative check (price >= 0),
  constraint dishes_stock_non_negative check (stock >= 0)
);

create trigger dishes_set_updated_at
before update on dishes
for each row
execute function set_updated_at();

create index if not exists dishes_category_idx on dishes (category);
create index if not exists dishes_is_available_idx on dishes (is_available);

-- Catálogo compartido: un ingrediente o alérgeno se crea una vez y se relaciona a varios platos
create table if not exists ingredients (
  id bigint generated always as identity primary key,
  name text not null,
  created_at timestamptz not null default now(),
  constraint ingredients_name_unique unique (name)
);

create table if not exists allergens (
  id bigint generated always as identity primary key,
  name text not null,
  created_at timestamptz not null default now(),
  constraint allergens_name_unique unique (name)
);

create table if not exists dish_ingredient_links (
  dish_id bigint not null references dishes(id) on delete cascade,
  ingredient_id bigint not null references ingredients(id) on delete cascade,
  primary key (dish_id, ingredient_id)
);

create table if not exists dish_allergen_links (
  dish_id bigint not null references dishes(id) on delete cascade,
  allergen_id bigint not null references allergens(id) on delete cascade,
  primary key (dish_id, allergen_id)
);

create index if not exists dish_ingredient_links_ingredient_idx on dish_ingredient_links (ingredient_id);
create index if not exists dish_allergen_links_allergen_idx on dish_allergen_links (allergen_id);

create table if not exists dish_images (
  id bigint generated always as identity primary key,
  dish_id bigint not null references dishes(id) on delete cascade,
  image_url text not null,
  sort_order integer not null default 0
);

create index if not exists dish_images_dish_id_idx on dish_images (dish_id);

-- ---------------------------------------------------------------------------
-- Carrito: un carrito por usuario (en Mongo cartId era un array innecesario)
-- ---------------------------------------------------------------------------
create table if not exists carts (
  id bigint generated always as identity primary key,
  user_id bigint not null references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint carts_user_id_unique unique (user_id)
);

create trigger carts_set_updated_at
before update on carts
for each row
execute function set_updated_at();

create table if not exists cart_items (
  id bigint generated always as identity primary key,
  cart_id bigint not null references carts(id) on delete cascade,
  dish_id bigint not null references dishes(id) on delete cascade,
  quantity integer not null default 1,
  -- Precio al añadir: si el plato cambia de precio, el carrito no miente
  unit_price numeric(10, 2) not null,
  created_at timestamptz not null default now(),
  constraint cart_items_quantity_positive check (quantity > 0),
  constraint cart_items_unit_price_non_negative check (unit_price >= 0),
  constraint cart_items_cart_dish_unique unique (cart_id, dish_id)
);

create index if not exists cart_items_cart_id_idx on cart_items (cart_id);
create index if not exists cart_items_dish_id_idx on cart_items (dish_id);

-- ---------------------------------------------------------------------------
-- Reservas (un usuario puede tener muchas)
-- ---------------------------------------------------------------------------
create table if not exists reservations (
  id bigint generated always as identity primary key,
  user_id bigint not null references users(id) on delete cascade,
  reservation_date date not null,
  reservation_time time not null,
  number_of_people integer not null default 1,
  total_price numeric(10, 2) not null default 0,
  status text not null default 'pending',
  notes text,
  payment_method text not null default 'local',
  table_type text not null default 'salon',
  dietary_note text not null default 'none',
  kitchen_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reservations_people_positive check (number_of_people > 0),
  constraint reservations_total_non_negative check (total_price >= 0),
  constraint reservations_status_allowed check (
    status in ('pending', 'confirmed', 'cancelled', 'completed')
  ),
  constraint reservations_payment_method_allowed check (
    payment_method in ('local', 'card', 'bizum')
  ),
  constraint reservations_table_type_allowed check (
    table_type in ('salon', 'ventana', 'reservada', 'barra')
  ),
  constraint reservations_dietary_note_allowed check (
    dietary_note ~ '^(none|otra|(gluten|lactosa|marisco|frutos_secos)(,(gluten|lactosa|marisco|frutos_secos))*)$'
  )
);

create trigger reservations_set_updated_at
before update on reservations
for each row
execute function set_updated_at();

create index if not exists reservations_user_id_idx on reservations (user_id);
create index if not exists reservations_date_idx on reservations (reservation_date);
create index if not exists reservations_status_idx on reservations (status);

-- Líneas de la reserva: copiamos nombre y precio por si el plato se borra o cambia
create table if not exists reservation_items (
  id bigint generated always as identity primary key,
  reservation_id bigint not null references reservations(id) on delete cascade,
  dish_id bigint references dishes(id) on delete set null,
  dish_name text not null,
  quantity integer not null,
  unit_price numeric(10, 2) not null,
  constraint reservation_items_quantity_positive check (quantity > 0),
  constraint reservation_items_unit_price_non_negative check (unit_price >= 0)
);

create index if not exists reservation_items_reservation_id_idx on reservation_items (reservation_id);
create index if not exists reservation_items_dish_id_idx on reservation_items (dish_id);

-- ---------------------------------------------------------------------------
-- Mesas físicas del local
-- ---------------------------------------------------------------------------
create table if not exists restaurant_tables (
  id bigint generated always as identity primary key,
  number integer not null,
  capacity integer not null default 2,
  label text not null default '',
  zone text not null default 'salon',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint restaurant_tables_number_unique unique (number),
  constraint restaurant_tables_capacity_positive check (capacity > 0),
  constraint restaurant_tables_zone_allowed check (zone in ('salon', 'ventana', 'reservada', 'barra'))
);

create index if not exists restaurant_tables_active_idx on restaurant_tables (is_active, sort_order);

-- Historial del plano (para mostrar en cada reserva el plano de su fecha)
create table if not exists floor_plan_versions (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  plan_url text,
  tables jsonb not null default '[]'::jsonb
);
create index if not exists floor_plan_versions_created_idx on floor_plan_versions (created_at desc);
alter table floor_plan_versions enable row level security;

-- Mensajes del formulario de Contacto (los lee el personal en /staff/messages)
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

-- Plano del local: posición en % (0–100) sobre la imagen o el lienzo del plano
alter table restaurant_tables
  add column if not exists pos_x numeric(5, 2),
  add column if not exists pos_y numeric(5, 2);
alter table restaurant_tables
  drop constraint if exists restaurant_tables_position_range;
alter table restaurant_tables
  add constraint restaurant_tables_position_range check (
    (pos_x is null or (pos_x >= 0 and pos_x <= 100))
    and (pos_y is null or (pos_y >= 0 and pos_y <= 100))
  );

alter table reservations
  add column if not exists table_id bigint references restaurant_tables(id) on delete set null;

create index if not exists reservations_table_id_idx on reservations (table_id);
create index if not exists reservations_date_table_idx on reservations (reservation_date, table_id);

-- ---------------------------------------------------------------------------
-- Blog del local (noticias, promos, platos destacados, eventos)
-- ---------------------------------------------------------------------------
create table if not exists posts (
  id bigint generated always as identity primary key,
  title text not null,
  slug text not null,
  excerpt text not null default '',
  body text not null,
  cover_image_url text,
  kind text not null default 'news',
  status text not null default 'draft',
  author_id bigint references users(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint posts_slug_unique unique (slug),
  constraint posts_kind_allowed check (kind in ('news', 'promo', 'dish', 'event')),
  constraint posts_status_allowed check (status in ('draft', 'published')),
  constraint posts_title_not_empty check (char_length(trim(title)) > 0),
  constraint posts_body_not_empty check (char_length(trim(body)) > 0)
);

create trigger posts_set_updated_at
before update on posts
for each row
execute function set_updated_at();

create index if not exists posts_status_published_at_idx
  on posts (status, published_at desc);

create index if not exists posts_kind_idx on posts (kind);

-- ---------------------------------------------------------------------------
-- Cerrar la API pública de Supabase (PostgREST) si esos roles existen.
-- En un Postgres normal (Neon, VPS, local) este bloque no hace nada.
-- El frontend NO habla con Supabase: solo el backend Next.js con DATABASE_URL.
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon')
     and exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on table users from anon, authenticated;
    revoke all on table sessions from anon, authenticated;
    revoke all on table dishes from anon, authenticated;
    revoke all on table ingredients from anon, authenticated;
    revoke all on table allergens from anon, authenticated;
    revoke all on table dish_ingredient_links from anon, authenticated;
    revoke all on table dish_allergen_links from anon, authenticated;
    revoke all on table dish_images from anon, authenticated;
    revoke all on table carts from anon, authenticated;
    revoke all on table cart_items from anon, authenticated;
    revoke all on table reservations from anon, authenticated;
    revoke all on table reservation_items from anon, authenticated;
    revoke all on table posts from anon, authenticated;
    revoke all on table categories from anon, authenticated;
    revoke all on table restaurant_tables from anon, authenticated;
  end if;
end $$;

alter table users enable row level security;
alter table sessions enable row level security;
alter table dishes enable row level security;
alter table categories enable row level security;
alter table ingredients enable row level security;
alter table allergens enable row level security;
alter table dish_ingredient_links enable row level security;
alter table dish_allergen_links enable row level security;
alter table dish_images enable row level security;
alter table carts enable row level security;
alter table cart_items enable row level security;
alter table reservations enable row level security;
alter table reservation_items enable row level security;
alter table posts enable row level security;
alter table restaurant_tables enable row level security;

-- Impide que dos reservas ocupen la misma mesa en la misma franja, aunque lleguen a la vez.
-- Repite la regla de lib/reservation-duration.js (duración + margen).
create or replace function public.prevent_table_double_booking()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  per_person int;
  min_minutes int;
  max_minutes int;
  buffer int;
  new_start timestamp;
  new_end timestamp;
begin
  if new.table_id is null or new.status = 'cancelled' then
    return new;
  end if;

  -- Editar notas o estado no mueve la reserva: no hay nada que volver a comprobar
  if tg_op = 'UPDATE' then
    if old.status <> 'cancelled'
      and new.table_id is not distinct from old.table_id
      and new.reservation_date = old.reservation_date
      and new.reservation_time = old.reservation_time
      and new.number_of_people = old.number_of_people
      and new.duration_minutes is not distinct from old.duration_minutes then
      return new;
    end if;
  end if;

  -- Turno por mesa hasta que termine la transacción: la segunda reserva espera y ya ve la primera
  perform pg_advisory_xact_lock(hashtext('reservations.table'), new.table_id::int);

  select minutes_per_person, min_duration_minutes, max_duration_minutes, buffer_minutes
    into per_person, min_minutes, max_minutes, buffer
    from restaurant_settings
    where id = 1;
  per_person := coalesce(per_person, 45);
  min_minutes := coalesce(min_minutes, 60);
  max_minutes := coalesce(max_minutes, 180);
  buffer := coalesce(buffer, 15);

  new_start := new.reservation_date + new.reservation_time;
  new_end := new_start + make_interval(mins => coalesce(
    new.duration_minutes,
    greatest(min_minutes, least(max_minutes, greatest(1, new.number_of_people) * per_person))
  ) + buffer);

  if exists (
    select 1
    from reservations r
    where r.table_id = new.table_id
      and r.reservation_date = new.reservation_date
      and r.status <> 'cancelled'
      and r.id is distinct from new.id
      and r.reservation_date + r.reservation_time < new_end
      and new_start < r.reservation_date + r.reservation_time + make_interval(mins => coalesce(
        r.duration_minutes,
        greatest(min_minutes, least(max_minutes, greatest(1, r.number_of_people) * per_person))
      ) + buffer)
  ) then
    raise exception 'Esa mesa ya está reservada en esa franja' using errcode = '23P01';
  end if;

  return new;
end;
$$;

drop trigger if exists reservations_no_double_booking on public.reservations;
create trigger reservations_no_double_booking
  before insert or update on public.reservations
  for each row execute function public.prevent_table_double_booking();
