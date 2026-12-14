import { Button } from '@faststore/ui'
import { useCallback, useEffect, useState } from 'react'

import LinkButton from 'src/components/ui/LinkButton'
import {
  discoveryPriceText,
  type DiscoveryPriceState,
} from 'src/sdk/cart/discoveryPrice'
import {
  PRICE_REQUEST_FAILED,
  PRICE_REQUIRES_LOGIN,
} from 'src/sdk/cart/priceLine'
import {
  blockPriceRetry,
  clearPriceRetry,
  PRICE_RETRY_WINDOW_MS,
  readPriceRetry,
  registerPriceRetryFailure,
  type PriceRetryState,
} from 'src/sdk/cart/priceRetry'

const CALCULATING_LABEL = 'Calculating your price…'
const RETRY_LABEL = 'Try again'
const countdownLabel = (seconds: number) => `Try again in ${seconds}s`
const PDP_REQUEST_FAILED =
  "We couldn't calculate a price for this product right now."

interface DiscoveryPriceMessageProps {
  priceState: DiscoveryPriceState
  formatted: string
  variant?: string
  layout?: 'card' | 'details'
  retryKey?: string
  onRetry?: () => Promise<boolean>
}

const DiscoveryPriceMessage = ({
  priceState,
  formatted,
  variant,
  layout = 'card',
  retryKey,
  onRetry,
}: DiscoveryPriceMessageProps) => {
  const [signInHref, setSignInHref] = useState('/login')
  const [retryState, setRetryState] = useState<PriceRetryState | null>(null)
  const [requesting, setRequesting] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (layout !== 'details') {
      return
    }

    const returnUrl = `${window.location.pathname}${window.location.search}`

    setSignInHref(`/login?returnUrl=${encodeURIComponent(returnUrl)}`)
  }, [layout])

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

  const cooldownMs =
    retryActive && retryState ? Math.max(0, retryState.nextRetryAt - now) : 0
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
      setNow(Date.now())
      setRetryState(
        (error as { status?: number } | undefined)?.status === 429
          ? blockPriceRetry(retryKey)
          : registerPriceRetryFailure(retryKey)
      )
    } finally {
      setRequesting(false)
    }
  }, [onRetry, retryKey, requesting, cooling])

  const text = discoveryPriceText(priceState, formatted, variant)

  if (variant === 'listing' || priceState?.available !== false) {
    return text
  }

  const requestFailed = priceState.reasonKey === PRICE_REQUEST_FAILED
  const requiresLogin = priceState.reasonKey === PRICE_REQUIRES_LOGIN
  const sentence = requesting
    ? CALCULATING_LABEL
    : layout === 'details' && requestFailed
      ? PDP_REQUEST_FAILED
      : text

  if (layout === 'details') {
    return (
      <div data-fs-discovery-price-details>
        <p data-fs-discovery-price-message>{sentence}</p>
        {requiresLogin && !requesting && (
          <LinkButton href={signInHref} variant="primary">
            Sign in
          </LinkButton>
        )}
        {onRetry && retryKey && requestFailed && !requesting && (
          <Button
            type="button"
            variant="secondary"
            disabled={!canRetry}
            onClick={retry}
          >
            {cooling
              ? countdownLabel(Math.ceil(cooldownMs / 1000))
              : RETRY_LABEL}
          </Button>
        )}
      </div>
    )
  }

  return (
    <span data-fs-discovery-price-message>
      <span data-fs-discovery-price-message-text>{sentence}</span>
    </span>
  )
}

export default DiscoveryPriceMessage
