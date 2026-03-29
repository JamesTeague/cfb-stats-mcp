import { client, getConferences } from "cfbd";
import { cacheKey, getCached, setCached } from "./cache.js";
import { logger } from "./logger.js";

export function initCfbdClient(): void {
  const apiKey = process.env.CFBD_API_KEY;
  if (!apiKey) {
    logger.warn(
      "CFBD_API_KEY not set -- cfb-stats tools will return errors on use",
    );
    return;
  }
  client.setConfig({
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
  });
  logger.info("CFBD client initialized");
}

export async function checkCfbdStatus(): Promise<{
  ok: boolean;
  message: string;
}> {
  try {
    const result = await getConferences();
    const count = result.data?.length ?? 0;
    const status = {
      ok: true,
      message: `Connected. ${count} conferences returned.`,
    };
    logger.info("CFBD status check passed", { conferences: count });
    return status;
  } catch (error) {
    const message = `CFBD API error: ${error instanceof Error ? error.message : String(error)}`;
    logger.error("CFBD status check failed", { error: message });
    return { ok: false, message };
  }
}

export async function cachedFetch<T>(
  endpoint: string,
  params: Record<string, unknown>,
  fetcher: () => Promise<{ data?: T }>,
): Promise<T> {
  const key = cacheKey(endpoint, params);

  const cached = getCached<T>(key);
  if (cached !== undefined) {
    logger.debug("Cache hit", { endpoint, key });
    return cached;
  }

  logger.debug("Cache miss, fetching from API", { endpoint, key });
  const result = await fetcher();

  if (result.data === undefined) {
    throw new Error(`CFBD API returned no data for ${endpoint}`);
  }

  setCached(key, result.data);
  return result.data;
}
