type CacheEntry<T> = {
  data: T;
  cachedAt: number;
};

const cache = new Map<string, CacheEntry<unknown>>();

export function cacheKey(
  endpoint: string,
  params: Record<string, unknown>,
): string {
  const sorted = Object.entries(params)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${String(v)}`)
    .join("&");
  return `${endpoint}?${sorted}`;
}

export function getCached<T>(key: string): T | undefined {
  const entry = cache.get(key);
  return entry?.data as T | undefined;
}

export function setCached<T>(key: string, data: T): void {
  cache.set(key, { data, cachedAt: Date.now() });
}
