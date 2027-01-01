import { createClient } from '@supabase/supabase-js'
import { isDemo } from './demo.ts'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

/** null = modo local, sin cuenta: en la demo o si no hay claves. */
export const supabase = url && key && !isDemo ? createClient(url, key) : null
