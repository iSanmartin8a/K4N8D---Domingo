-- Solo si creaste las tablas antes de que los eventos pudieran repetirse cada año: SQL Editor → Run.
-- No cambia tus eventos; añade una columna que empieza en «no».
alter table public.events add column if not exists yearly boolean not null default false;
