import { getPrisma } from "./db"

export async function getCached<T>(key: string): Promise<T | null> {
  const row = await getPrisma().externalCache.findUnique({ where: { key } })
  if (!row) return null

  try {
    return JSON.parse(row.payload) as T
  } catch {
    return null
  }
}

export async function setCache(key: string, payload: unknown): Promise<void> {
  const serialized = JSON.stringify(payload)
  await getPrisma().externalCache.upsert({
    where: { key },
    create: { key, payload: serialized, fetchedAt: new Date() },
    update: { payload: serialized, fetchedAt: new Date() },
  })
}

export function isCacheFresh(fetchedAt: Date, ttlMs: number): boolean {
  return Date.now() - fetchedAt.getTime() < ttlMs
}

export async function getCacheMeta(key: string) {
  const row = await getPrisma().externalCache.findUnique({ where: { key } })
  if (!row) return null

  return {
    key: row.key,
    payload: row.payload,
    fetchedAt: row.fetchedAt,
  }
}
