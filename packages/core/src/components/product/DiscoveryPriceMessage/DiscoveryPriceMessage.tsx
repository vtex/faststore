import { Button } from '@faststore/ui'
import { useEffect, useState } from 'react'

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
  PRICE_CALCULATING_LABEL,
  usePriceRetry,
} from 'src/sdk/cart/usePriceRetry'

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
  const {
    requesting,
    canRetry,
    retry,
    label: retryLabel,
  } = usePriceRetry({
    retryKey,
    onRetry,
  })

  useEffect(() => {
    if (layout !== 'details') {
      return
    }

    const returnUrl = `${window.location.pathname}${window.location.search}`

    setSignInHref(`/login?returnUrl=${encodeURIComponent(returnUrl)}`)
  }, [layout])

  const text = discoveryPriceText(priceState, formatted, variant)

  if (variant === 'listing' || priceState?.available !== false) {
    return text
  }

  const requestFailed = priceState.reasonKey === PRICE_REQUEST_FAILED
  const requiresLogin = priceState.reasonKey === PRICE_REQUIRES_LOGIN
  const failedSentence =
    layout === 'details' && requestFailed ? PDP_REQUEST_FAILED : text
  const sentence = requesting ? PRICE_CALCULATING_LABEL : failedSentence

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
            {retryLabel}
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

// Module scope, so the price atom receives a formatter that is not a component
// defined inside the product card.
export const discoveryPriceFormatter =
  (priceState: DiscoveryPriceState, formatPrice: (price: number) => string) =>
  (value: number, variant?: string) => (
    <DiscoveryPriceMessage
      priceState={priceState}
      formatted={formatPrice(value)}
      variant={variant}
    />
  )

export default DiscoveryPriceMessage
