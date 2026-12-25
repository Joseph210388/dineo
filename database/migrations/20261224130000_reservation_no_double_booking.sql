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
