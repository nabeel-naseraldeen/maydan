import { LocalBackend } from './local';
import { SupabaseBackend, supabaseConfigured } from './supabase';
import type { RoomBackend } from './types';

/** Pick the room backend: the local test backend when requested in the URL, else Supabase. */
export function getBackend(): RoomBackend | null {
  const params = new URLSearchParams(location.search);
  if (
    params.get('backend') === 'local' &&
    (import.meta.env.DEV || import.meta.env.VITE_ALLOW_LOCAL_BACKEND)
  ) {
    return new LocalBackend(params.get('user') ?? 'local');
  }
  return supabaseConfigured() ? new SupabaseBackend() : null;
}
