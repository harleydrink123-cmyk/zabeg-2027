import type { ApiMode } from './types';

const rawUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const rawKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const rawCanonicalUrl = import.meta.env.VITE_SUPABASE_CANONICAL_URL as
  | string
  | undefined;

export const SUPABASE_URL = rawUrl?.trim() || '';
export const SUPABASE_ANON_KEY = rawKey?.trim() || '';
// Исходный адрес Supabase. Нужен, если VITE_SUPABASE_URL указывает на прокси:
// ссылки на фото из Storage в базе хранятся с исходным доменом.
export const SUPABASE_CANONICAL_URL =
  rawCanonicalUrl?.trim() || SUPABASE_URL;

export const IS_SUPABASE_CONFIGURED = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

function isDemoRequested(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (new URLSearchParams(window.location.search).get('demo') === '1') {
      return true;
    }
    return window.location.hash.includes('demo=1');
  } catch {
    return false;
  }
}

export const DEMO_REQUESTED = isDemoRequested();

export const API_MODE: ApiMode =
  IS_SUPABASE_CONFIGURED && !DEMO_REQUESTED ? 'supabase' : 'demo';

export const IS_DEMO = API_MODE === 'demo';

export const APP_NAME = 'Забег 2027';

export const DEMO_ADMIN_PASSWORD = 'admin';

export const EMPLOYEE_STORAGE_KEY = 'zabeg-2027-employee';
export const SEEN_FINALE_KEY = 'zabeg-2027-seen-finale';
