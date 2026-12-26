import { useCallback, useEffect, useState } from 'react'

import {
  blockPriceRetry,
  clearPriceRetry,
  PRICE_RETRY_WINDOW_MS,
  priceRetryCooldownMs,
  readPriceRetry,
  registerPriceRetryFailure,
  type PriceRetryState,
} from './priceRetry'

export const PRICE_CALCULATING_LABEL = 'Calculating your price…'
export const PRICE_RETRY_LABEL = 'Try again'
export const priceRetryCountdownLabel = (seconds: number) =>
  `Try again in ${seconds}s`

interface UsePriceRetryOptions {
  retryKey?: string
  // One request per call. Resolves to whether the price is available now.
  onRetry?: () => Promise<boolean>
}

export const usePriceRetry = ({ retryKey, onRetry }: UsePriceRetryOptions) => {
  const [retryState, setRetryState] = useState<PriceRetryState | null>(null)
  const [requesting, setRequesting] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  // The stored state is read after mount, so the first client render matches
  // the server HTML.
  useEffect(() => {
    setRetryState(retryKey ? readPriceRetry(retryKey) : null)
    setRequesting(false)
  }, [retryKey])

  useEffect(() => {
    if (!retryState) {
      return
    }

    const id = window.setInterval(() => setNow(Date.now()), 250)

    return () => window.clearInterval(id)
  }, [retryState])

  const retryActive =
    !!retryState && now - retryState.windowStartedAt < PRICE_RETRY_WINDOW_MS

  useEffect(() => {
    if (retryState && !retryActive && retryKey) {
      clearPriceRetry(retryKey)
      setRetryState(null)
    }
  }, [retryState, retryActive, retryKey])

  const cooldownMs = retryActive ? priceRetryCooldownMs(retryState, now) : 0
  const cooling = cooldownMs > 0
  const canRetry = !requesting && !cooling

  const retry = useCallback(async () => {
    if (!onRetry || !retryKey || requesting || cooling) {
      return
    }

    setRequesting(true)

    try {
      const available = await onRetry()

      if (available) {
        clearPriceRetry(retryKey)
        setRetryState(null)
      } else {
        setNow(Date.now())
        setRetryState(registerPriceRetryFailure(retryKey))
      }
    } catch (error) {
      // `retryCartPrice` wraps a rejection that is not an Error, so read the
      // original reason from the cause first.
      const reason = error instanceof Error ? (error.cause ?? error) : error

      setNow(Date.now())
      setRetryState(
        (reason as { status?: number } | undefined)?.status === 429
          ? blockPriceRetry(retryKey)
          : registerPriceRetryFailure(retryKey)
      )
    } finally {
      setRequesting(false)
    }
  }, [onRetry, retryKey, requesting, cooling])

  return {
    requesting,
    cooling,
    cooldownMs,
    canRetry,
    retry,
    label: cooling
      ? priceRetryCountdownLabel(Math.ceil(cooldownMs / 1000))
      : PRICE_RETRY_LABEL,
  }
}
