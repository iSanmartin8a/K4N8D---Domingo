-- Domingo: pégalo entero en Supabase → SQL Editor → Run (una sola vez).
-- Cada fila pertenece a una cuenta y las políticas RLS impiden ver las ajenas.

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  color text not null,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

-- Las fechas son civiles (sin zona horaria): una cena a las 21:00 sigue siendo
-- a las 21:00 aunque viajes. end_date es inclusiva.
create table public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category_id uuid,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  notes text not null default '' check (char_length(notes) <= 5000),
  start_date date not null,
  end_date date not null,
  start_time time,
  end_time time,
  -- Se guarda una vez; las repeticiones las calcula la app.
  yearly boolean not null default false,
  created_at timestamptz not null default now(),
  -- La clave incluye user_id para que nadie pueda usar una categoría ajena.
  foreign key (category_id, user_id) references public.categories (id, user_id)
    on delete set null (category_id),
  check ((start_time is null) = (end_time is null)),
  check (
    case when start_time is null then end_date >= start_date
    else end_date + end_time > start_date + start_time end
  )
);

create table public.media (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('movie', 'book', 'concert')),
  title text not null check (char_length(btrim(title)) between 1 and 300),
  creator text,
  year int,
  poster_url text check (poster_url ~ '^https://'),
  finished_on date not null,
  start_time time,
  source_id text,
  favorite boolean not null default false,
  created_at timestamptz not null default now()
);

create index on public.categories (user_id);
create index on public.events (user_id, start_date);
create index on public.events (category_id);
create index on public.media (user_id, finished_on);

alter table public.categories enable row level security;
alter table public.events enable row level security;
alter table public.media enable row level security;

create policy "own rows" on public.categories for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own rows" on public.events for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own rows" on public.media for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.categories, public.events, public.media from anon;
grant select, insert, update, delete
  on public.categories, public.events, public.media to authenticated;

-- Pósters subidos a mano. Se leen por URL pública (con nombre aleatorio), pero
-- cada cuenta solo puede escribir y borrar dentro de su carpeta.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('posters', 'posters', true, 2097152, array['image/jpeg']);

create policy "own posters: read" on storage.objects for select to authenticated
  using (bucket_id = 'posters' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own posters: upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'posters' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own posters: delete" on storage.objects for delete to authenticated
  using (bucket_id = 'posters' and (storage.foldername(name))[1] = (select auth.uid())::text);
