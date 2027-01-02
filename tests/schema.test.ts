import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { after, before, test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'

// Va con --single-threaded (package.json): si no, Node 23 se bloquea al compilar el WebAssembly.
// Ejecuta el esquema real en un Postgres embebido, con lo mínimo de Supabase simulado.
const ANA = '00000000-0000-0000-0000-00000000000a'
const BEA = '00000000-0000-0000-0000-00000000000b'
const db = new PGlite()
after(() => db.close())

async function as<T = Record<string, unknown>>(user: string, sql: string, params: unknown[] = []) {
  return db.transaction(async (tx) => {
    await tx.exec(`set local role authenticated; set local request.jwt.claim.sub = '${user}'`)
    return (await tx.query<T>(sql, params)).rows
  })
}

before(async () => {
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create schema storage;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create table storage.buckets (id text, name text, public bool, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (bucket_id text, name text);
    alter table storage.objects enable row level security;
    create function storage.foldername(name text) returns text[] language sql
      as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
    grant usage on schema auth, storage, public to authenticated, anon;
    grant all on storage.objects to authenticated;
    insert into auth.users values ('${ANA}'), ('${BEA}');
  `)
  await db.exec(await readFile(new URL('../supabase/schema.sql', import.meta.url), 'utf8'))
})

const CATEGORY = '10000000-0000-0000-0000-000000000000'
const upsertCategory = `insert into categories (id, name, color) values ($1, $2, 'blue')
  on conflict (id) do update set name = excluded.name, color = excluded.color returning name`

test('cada cuenta solo ve y toca lo suyo', async () => {
  await as(ANA, upsertCategory, [CATEGORY, 'Trabajo'])
  assert.deepEqual(await as(ANA, upsertCategory, [CATEGORY, 'Curro']), [{ name: 'Curro' }])
  assert.deepEqual(await as(BEA, 'select * from categories'), [])
  assert.deepEqual(await as(BEA, 'delete from categories returning id'), [])
  await assert.rejects(as(BEA, upsertCategory, [CATEGORY, 'Robada']), /row-level security/)
  await assert.rejects(
    as(BEA, `insert into categories (user_id, name, color) values ('${ANA}', 'x', 'blue')`),
    /row-level security/,
  )
})

test('no se puede usar la categoría de otra cuenta', async () => {
  const insert = `insert into events (title, category_id, start_date, end_date) values ('x', $1, '2027-01-01', '2027-01-01')`
  await assert.rejects(as(BEA, insert, [CATEGORY]), /foreign key/)
})

test('borrar una categoría conserva sus eventos', async () => {
  await as(ANA, `insert into events (title, category_id, start_date, end_date) values ('Reunión', $1, '2027-01-01', '2027-01-01')`, [CATEGORY])
  await as(ANA, 'delete from categories')
  assert.deepEqual(await as(ANA, 'select title, category_id from events'), [{ title: 'Reunión', category_id: null }])
})

test('rechaza eventos que terminan antes de empezar', async () => {
  const insert = `insert into events (title, start_date, end_date, start_time, end_time) values ('x', $1, $2, $3, $4)`
  await assert.rejects(as(ANA, insert, ['2027-01-02', '2027-01-01', null, null]), /check constraint/)
  await assert.rejects(as(ANA, insert, ['2027-01-01', '2027-01-01', '10:00', '09:00']), /check constraint/)
  await assert.rejects(as(ANA, insert, ['2027-01-01', '2027-01-01', '10:00', null]), /check constraint/)
  await as(ANA, insert, ['2027-01-01', '2027-01-02', '23:00', '02:00'])
})

test('los pósters solo se suben a la carpeta propia', async () => {
  const upload = `insert into storage.objects values ('posters', $1)`
  await as(ANA, upload, [`${ANA}/a.jpg`])
  await assert.rejects(as(BEA, upload, [`${ANA}/b.jpg`]), /row-level security/)
  assert.deepEqual(await as(BEA, 'delete from storage.objects returning name'), [])
})

test('la migración de conciertos actualiza una base antigua sin perder nada', async () => {
  const insert = `insert into media (kind, title, finished_on) values ($1, 'x', '2027-01-01')`
  await db.exec(`alter table media drop constraint media_kind_check;
    alter table media add constraint media_kind_check check (kind in ('movie', 'book'));
    alter table media drop column start_time`)
  await as(ANA, insert, ['movie'])
  await assert.rejects(as(ANA, insert, ['concert']), /check constraint/)
  await db.exec(await readFile(new URL('../supabase/2027-01-conciertos.sql', import.meta.url), 'utf8'))
  await db.exec(await readFile(new URL('../supabase/2027-01-hora-conciertos.sql', import.meta.url), 'utf8'))
  await as(ANA, insert, ['concert'])
  await as(ANA, `update media set start_time = '21:00' where kind = 'concert'`)
  await assert.rejects(as(ANA, insert, ['otra']), /check constraint/)
  assert.equal((await as(ANA, 'select * from media')).length, 2)
})

test('la migración de eventos anuales conserva los que había', async () => {
  await db.exec('alter table events drop column yearly')
  const before = await as(ANA, 'select id from events order by id')
  assert.ok(before.length > 0)
  await db.exec(await readFile(new URL('../supabase/2027-01-eventos-anuales.sql', import.meta.url), 'utf8'))
  assert.deepEqual(await as(ANA, 'select id from events where not yearly order by id'), before)
})

test('la migración de favoritas conserva la estantería', async () => {
  await db.exec('alter table media drop column favorite')
  const before = await as(ANA, 'select id from media order by id')
  assert.ok(before.length > 0)
  await db.exec(await readFile(new URL('../supabase/2027-01-favoritas.sql', import.meta.url), 'utf8'))
  assert.deepEqual(await as(ANA, 'select id from media where not favorite order by id'), before)
})
