import { beforeEach, describe, expect, it } from 'vitest'

import {
  blockPriceRetry,
  clearPriceRetry,
  PRICE_RETRY_LIMIT,
  PRICE_RETRY_WINDOW_MS,
  priceRetryCooldownMs,
  readPriceRetry,
  registerPriceRetryFailure,
} from 'src/sdk/cart/priceRetry'

const KEY = 'sku-1'
const STORED_KEY = `fsPriceRetry:${KEY}`

beforeEach(() => {
  window.sessionStorage.clear()
})

describe('priceRetry', () => {
  it('counts the first failure and holds a two second cooldown', () => {
    const state = registerPriceRetryFailure(KEY, 1_000)

    expect(state).toEqual({
      attempts: 1,
      windowStartedAt: 1_000,
      nextRetryAt: 3_000,
    })
    expect(priceRetryCooldownMs(state, 1_000)).toBe(2_000)
    expect(priceRetryCooldownMs(state, 3_000)).toBe(0)
  })

  it('doubles the cooldown on the second failure and keeps the window', () => {
    registerPriceRetryFailure(KEY, 1_000)
    const state = registerPriceRetryFailure(KEY, 3_000)

    expect(state).toEqual({
      attempts: 2,
      windowStartedAt: 1_000,
      nextRetryAt: 7_000,
    })
  })

  it('blocks the retries until the window ends after the third failure', () => {
    registerPriceRetryFailure(KEY, 1_000)
    registerPriceRetryFailure(KEY, 3_000)
    const state = registerPriceRetryFailure(KEY, 7_000)

    expect(state.attempts).toBe(PRICE_RETRY_LIMIT)
    expect(state.nextRetryAt).toBe(1_000 + PRICE_RETRY_WINDOW_MS)
    expect(priceRetryCooldownMs(state, 7_000)).toBe(54_000)
  })

  it('restarts the count after the window expires', () => {
    registerPriceRetryFailure(KEY, 1_000)

    expect(readPriceRetry(KEY, 1_000 + PRICE_RETRY_WINDOW_MS)).toBeNull()
    expect(window.sessionStorage.getItem(STORED_KEY)).toBeNull()

    const state = registerPriceRetryFailure(KEY, 1_000 + PRICE_RETRY_WINDOW_MS)

    expect(state.attempts).toBe(1)
    expect(state.windowStartedAt).toBe(1_000 + PRICE_RETRY_WINDOW_MS)
  })

  it('blocks at once when the upstream returns a rate limit', () => {
    const state = blockPriceRetry(KEY, 1_000)

    expect(state.attempts).toBe(PRICE_RETRY_LIMIT)
    expect(state.nextRetryAt).toBe(1_000 + PRICE_RETRY_WINDOW_MS)
    expect(readPriceRetry(KEY, 1_000)?.attempts).toBe(PRICE_RETRY_LIMIT)
  })

  it('clears the stored state', () => {
    registerPriceRetryFailure(KEY, 1_000)
    clearPriceRetry(KEY)

    expect(readPriceRetry(KEY, 1_000)).toBeNull()
  })

  it('ignores a corrupted entry', () => {
    window.sessionStorage.setItem(STORED_KEY, '{not json')

    expect(readPriceRetry(KEY, 1_000)).toBeNull()
    expect(window.sessionStorage.getItem(STORED_KEY)).toBeNull()
  })

  it('returns no cooldown when there is no state', () => {
    expect(priceRetryCooldownMs(null, 1_000)).toBe(0)
  })
})
