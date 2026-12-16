import { SUPABASE_CANONICAL_URL, SUPABASE_URL } from '../config';

function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

const apiBase = stripTrailingSlash(SUPABASE_URL);
const canonicalBase = stripTrailingSlash(
  SUPABASE_CANONICAL_URL || SUPABASE_URL,
);
const hasPhotoProxy = Boolean(
  apiBase && canonicalBase && apiBase !== canonicalBase,
);

export function toDisplayPhotoUrl(url: string | null | undefined): string | null {
  if (!url) return url ?? null;
  if (hasPhotoProxy && url.startsWith(canonicalBase)) {
    return `${apiBase}${url.slice(canonicalBase.length)}`;
  }
  return url;
}

export function toCanonicalPhotoUrl(
  url: string | null | undefined,
): string | null {
  if (!url) return url ?? null;
  if (hasPhotoProxy && url.startsWith(apiBase)) {
    return `${canonicalBase}${url.slice(apiBase.length)}`;
  }
  return url;
}

/** Переписать все поля photoUrl/employeePhotoUrl в ответе API. */
export function rewritePhotoUrls<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => rewritePhotoUrls(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const source = value as Record<string, unknown>;
    const result: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(source)) {
      if (
        (key === 'photoUrl' || key === 'employeePhotoUrl') &&
        typeof item === 'string'
      ) {
        result[key] = toDisplayPhotoUrl(item);
      } else {
        result[key] = rewritePhotoUrls(item);
      }
    }
    return result as T;
  }
  return value;
}
