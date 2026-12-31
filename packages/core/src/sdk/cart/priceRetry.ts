export const PRICE_RETRY_LIMIT = 3
export const PRICE_RETRY_WINDOW_MS = 60_000
export const PRICE_RETRY_COOLDOWNS_MS = [2_000, 4_000] as const

const STORAGE_PREFIX = 'fsPriceRetry:'

export interface PriceRetryState {
  attempts: number
  windowStartedAt: number
  nextRetryAt: number
}

const getStorage = (): Storage | null => {
  if (typeof window === 'undefined') {
    return null
  }

  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

const storageKey = (key: string) => `${STORAGE_PREFIX}${key}`

const isPriceRetryState = (value: unknown): value is PriceRetryState => {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const state = value as Partial<PriceRetryState>

  return (
    typeof state.attempts === 'number' &&
    typeof state.windowStartedAt === 'number' &&
    typeof state.nextRetryAt === 'number'
  )
}

const remove = (storage: Storage, key: string) => {
  try {
    storage.removeItem(storageKey(key))
  } catch {
    // Storage can be unavailable in private mode. The limit is best effort.
  }
}

const write = (key: string, state: PriceRetryState) => {
  const storage = getStorage()

  if (!storage) {
    return
  }

  try {
    storage.setItem(storageKey(key), JSON.stringify(state))
  } catch {
    // Storage can be unavailable in private mode. The limit is best effort.
  }
}

export const readPriceRetry = (
  key: string,
  now = Date.now()
): PriceRetryState | null => {
  const storage = getStorage()

  if (!storage) {
    return null
  }

  let raw: string | null = null

  try {
    raw = storage.getItem(storageKey(key))
  } catch {
    return null
  }

  if (!raw) {
    return null
  }

  let state: unknown

  try {
    state = JSON.parse(raw)
  } catch {
    remove(storage, key)
    return null
  }

  if (!isPriceRetryState(state)) {
    remove(storage, key)
    return null
  }

  if (now - state.windowStartedAt >= PRICE_RETRY_WINDOW_MS) {
    remove(storage, key)
    return null
  }

  return state
}

export const clearPriceRetry = (key: string) => {
  const storage = getStorage()

  if (storage) {
    remove(storage, key)
  }
}

export const registerPriceRetryFailure = (
  key: string,
  now = Date.now()
): PriceRetryState => {
  const current = readPriceRetry(key, now)
  const attempts = (current?.attempts ?? 0) + 1
  const windowStartedAt = current?.windowStartedAt ?? now
  const windowEnd = windowStartedAt + PRICE_RETRY_WINDOW_MS
  const cooldown = PRICE_RETRY_COOLDOWNS_MS[attempts - 1] ?? 0
  const state: PriceRetryState = {
    attempts,
    windowStartedAt,
    nextRetryAt:
      attempts >= PRICE_RETRY_LIMIT
        ? windowEnd
        : Math.min(now + cooldown, windowEnd),
  }

  write(key, state)

  return state
}

// An upstream rate limit stops the retries at once. The next window opens after
// the current one ends, not after a cooldown.
export const blockPriceRetry = (
  key: string,
  now = Date.now()
): PriceRetryState => {
  const current = readPriceRetry(key, now)
  const windowStartedAt = current?.windowStartedAt ?? now
  const state: PriceRetryState = {
    attempts: PRICE_RETRY_LIMIT,
    windowStartedAt,
    nextRetryAt: windowStartedAt + PRICE_RETRY_WINDOW_MS,
  }

  write(key, state)

  return state
}

export const priceRetryCooldownMs = (
  state: PriceRetryState | null,
  now = Date.now()
) => (state ? Math.max(0, state.nextRetryAt - now) : 0)
