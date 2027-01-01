-- Solo si creaste las tablas antes de que los conciertos tuvieran hora: SQL Editor → Run.
-- No toca ninguna fila; añade una columna vacía.
alter table public.media add column if not exists start_time time;
