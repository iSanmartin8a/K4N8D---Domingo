-- Solo si creaste las tablas antes de que hubiera conciertos: pégalo en SQL Editor → Run.
-- No toca ninguna fila; solo amplía los tipos que admite la estantería.
alter table public.media
  drop constraint if exists media_kind_check,
  add constraint media_kind_check check (kind in ('movie', 'book', 'concert'));
