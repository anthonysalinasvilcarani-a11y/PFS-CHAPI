import type { SupabaseClient } from '@supabase/supabase-js';
import { crearLocalRepo } from './localRepo';
import { crearClienteSupabase, crearSupabaseRepo } from './supabaseRepo';
import type { Repo } from './repo';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase: SupabaseClient | null = url && key ? crearClienteSupabase(url, key) : null;
export const repo: Repo = supabase ? crearSupabaseRepo(supabase) : crearLocalRepo();

export { notificarCambio, escucharCambios } from './repo';
