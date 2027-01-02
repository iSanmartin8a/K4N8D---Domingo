import type { CalendarEvent, Category, DateKey, MediaItem } from '../types.ts'
import { cloudStore } from './cloud.ts'
import { localStore } from './local.ts'
import { supabase } from './supabase.ts'

export interface Store {
  listCategories(): Promise<Category[]>
  saveCategory(category: Category): Promise<void>
  deleteCategory(id: string): Promise<void>
  /** Eventos que tocan el rango, con ambas fechas incluidas, y los anuales que ya hayan empezado. */
  listEvents(from: DateKey, to: DateKey): Promise<CalendarEvent[]>
  saveEvent(event: CalendarEvent): Promise<void>
  deleteEvent(id: string): Promise<void>
  listMedia(): Promise<MediaItem[]>
  /** Todas o ninguna. */
  saveMedia(items: MediaItem[]): Promise<void>
  deleteMedia(id: string): Promise<void>
  /** Guarda un póster ya reducido y devuelve su URL. */
  uploadPoster(image: Blob): Promise<string>
  /** Borra un póster subido; ignora las URL de otros sitios. */
  deletePoster(url: string): Promise<void>
}

export const isCloud = supabase !== null
export const store: Store = supabase ? cloudStore(supabase) : localStore
