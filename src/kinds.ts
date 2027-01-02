import type { MediaKind } from './types.ts'

/** Cómo se habla de cada cosa de la estantería. */
export const KINDS: Record<MediaKind, {
  one: string
  many: string
  doneOne: string
  doneMany: string
  first: string
  none: string
  ready: string
  ask: string
  hint: string
  when: string
  title: string
  creator: string
  picture: string
  favorite: string
}> = {
  movie: {
    one: 'peli', many: 'pelis', doneOne: 'peli vista', doneMany: 'pelis vistas',
    first: 'Primera peli', none: 'Ninguna peli', ready: 'la primera',
    ask: '¿Qué peli has visto?', hint: 'Escribe el título y elige la tuya. Domingo pone el póster.',
    when: '¿Cuándo la viste?', title: 'Título', creator: 'Dirección', picture: 'póster', favorite: 'favorita',
  },
  book: {
    one: 'libro', many: 'libros', doneOne: 'libro leído', doneMany: 'libros leídos',
    first: 'Primer libro', none: 'Ningún libro', ready: 'el primero',
    ask: '¿Qué libro has leído?', hint: 'Escribe el título y elige el tuyo. Domingo pone la portada.',
    when: '¿Cuándo lo terminaste?', title: 'Título', creator: 'Autor', picture: 'portada', favorite: 'favorito',
  },
  concert: {
    one: 'concierto', many: 'conciertos', doneOne: 'concierto', doneMany: 'conciertos',
    first: 'Primer concierto', none: 'Ningún concierto', ready: 'el primero',
    ask: '¿A quién vas a ver?', hint: 'Busca al artista. Vale uno al que ya fuiste o uno con la entrada comprada.',
    when: '¿Qué día?', title: 'Artista', creator: 'Sala o ciudad', picture: 'foto', favorite: 'favorito',
  },
}
export const KIND_LIST = Object.keys(KINDS) as MediaKind[]
