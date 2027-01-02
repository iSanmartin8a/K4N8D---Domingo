-- Solo si creaste las tablas antes de que hubiera favoritas: SQL Editor → Run.
-- No cambia lo que tienes; añade una columna que empieza en «no».
alter table public.media add column if not exists favorite boolean not null default false;
