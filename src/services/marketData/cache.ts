type CacheEntry<T> = { value: T; expiresAt: number }

const cache = new Map<string, CacheEntry<unknown>>()
const inFlight = new Map<string, Promise<unknown>>()
const providerCooldowns = new Map<string, number>()

export function getCached<T>(key: string): T | undefined {
  const entry = cache.get(key) as CacheEntry<T> | undefined
  if (!entry) return undefined
  if (Date.now() >= entry.expiresAt) {
    cache.delete(key)
    return undefined
  }
  return entry.value
}

export function setCached<T>(key: string, value: T, ttlSeconds: number): T {
  cache.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 })
  return value
}

export function getOrLoad<T>(key: string, ttlSeconds: number, failureTtlSeconds: number, loader: () => Promise<T>): Promise<T> {
  const cached = getCached<T>(key)
  if (cached !== undefined) return Promise.resolve(cached)

  const pending = inFlight.get(key) as Promise<T> | undefined
  if (pending) return pending

  const request = loader()
    .then((value) => {
      setCached(key, value, value === null ? failureTtlSeconds : ttlSeconds)
      return value
    })
    .catch((error: unknown) => {
      // Do not cache exceptions as a value of an unrelated generic type.
      throw error
    })
    .finally(() => inFlight.delete(key))
  inFlight.set(key, request)
  return request
}

export function canRequestProvider(provider: string): boolean {
  const blockedUntil = providerCooldowns.get(provider) ?? 0
  if (Date.now() >= blockedUntil) {
    providerCooldowns.delete(provider)
    return true
  }
  return false
}

export function coolDownProvider(provider: string, durationMs: number): void {
  providerCooldowns.set(provider, Date.now() + durationMs)
}

export function resetProviderCooldown(provider: string): void {
  providerCooldowns.delete(provider)
}

export function getCacheSeconds(name: 'quote' | 'history' | 'search', fallback: number): number {
  const variable = `MARKET_DATA_${name.toUpperCase()}_CACHE_SECONDS`
  const configured = Number(process.env[variable])
  return Number.isInteger(configured) && configured > 0 ? configured : fallback
}
