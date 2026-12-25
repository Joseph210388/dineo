-- Una reserva puede tener varias preferencias alimentarias, separadas por comas.
alter table public.reservations
  drop constraint if exists reservations_dietary_note_allowed;

alter table public.reservations
  add constraint reservations_dietary_note_allowed check (
    dietary_note ~ '^(none|otra|(gluten|lactosa|marisco|frutos_secos)(,(gluten|lactosa|marisco|frutos_secos))*)$'
  );
