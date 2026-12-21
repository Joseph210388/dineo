-- Plano del local: posición de cada mesa (en % del plano, 0–100) e imagen de fondo.
-- Solo AÑADE columnas nulas: las mesas sin posición siguen mostrándose como cuadrícula.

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

alter table restaurant_settings
  add column if not exists floor_plan_url text;
