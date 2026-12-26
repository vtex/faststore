import { Button } from '@faststore/ui'
import { useCallback, useEffect, useState } from 'react'

import LinkButton from 'src/components/ui/LinkButton'
import { retryCartPrice } from 'src/sdk/cart'
import {
  PRICE_REQUEST_FAILED,
  PRICE_REQUIRES_LOGIN,
} from 'src/sdk/cart/priceLine'
import {
  PRICE_CALCULATING_LABEL,
  usePriceRetry,
} from 'src/sdk/cart/usePriceRetry'

interface CartPriceNoticeProps {
  sku: string
  message: string
  reasonKey?: string | null
}

// Replaces the price of the cart line. The request failure is the only reason
// a buyer can ask for again; a login price offers Sign in instead.
const CartPriceNotice = ({ sku, message, reasonKey }: CartPriceNoticeProps) => {
  const onRetry = useCallback(() => retryCartPrice(sku), [sku])
  const { requesting, canRetry, retry, label } = usePriceRetry({
    retryKey: `cart:${sku}`,
    onRetry,
  })
  const [signInHref, setSignInHref] = useState('/login')

  useEffect(() => {
    if (reasonKey !== PRICE_REQUIRES_LOGIN) {
      return
    }

    const returnUrl = `${window.location.pathname}${window.location.search}`

    setSignInHref(`/login?returnUrl=${encodeURIComponent(returnUrl)}`)
  }, [reasonKey])

  const sentence = requesting ? PRICE_CALCULATING_LABEL : message

  return (
    <>
      <span data-fs-cart-item-price-unavailable-message>{sentence}</span>
      {reasonKey === PRICE_REQUIRES_LOGIN && !requesting && (
        <LinkButton href={signInHref} variant="secondary" size="small">
          Sign in
        </LinkButton>
      )}
      {reasonKey === PRICE_REQUEST_FAILED && !requesting && (
        <Button
          type="button"
          variant="secondary"
          size="small"
          disabled={!canRetry}
          onClick={retry}
        >
          {label}
        </Button>
      )}
    </>
  )
}

export default CartPriceNotice
