export const PRICE_REQUIRES_LOGIN = 'PRICE_REQUIRES_LOGIN'
export const PRICE_REQUEST_FAILED = 'PRICE_REQUEST_FAILED'
const REQUEST_FAILED_MESSAGE = "We couldn't calculate the price right now."

export interface CartPriceMessages {
  login: string
  generic: string
  request?: string
}

export const DEFAULT_CART_PRICE_MESSAGES: CartPriceMessages = {
  login: 'Sign in to see the price',
  generic: 'Calculating',
  request: REQUEST_FAILED_MESSAGE,
}

export interface CartPriceState {
  available: boolean
  reasonKey?: string | null
}

export interface CartPriceLine {
  price: number
  quantity: number
  priceState?: CartPriceState | null
}

const isPriceUnavailable = (item: Pick<CartPriceLine, 'priceState'>) =>
  item.priceState?.available === false

export const isGift = (item: Pick<CartPriceLine, 'price' | 'priceState'>) =>
  item.price === 0 && !isPriceUnavailable(item)

export const lineTotal = (item: CartPriceLine) =>
  isPriceUnavailable(item) ? 0 : item.price * item.quantity

export const lineTotalWithTaxes = (
  item: CartPriceLine & { priceWithTaxes: number }
) => (isPriceUnavailable(item) ? 0 : item.priceWithTaxes * item.quantity)

export const subtotalAmount = (
  item: Pick<CartPriceLine, 'priceState'>,
  amount: number
) => (isPriceUnavailable(item) ? 0 : amount)

export const formatCartLinePrice = (
  item: Pick<CartPriceLine, 'priceState'>,
  formatted: string,
  messages: CartPriceMessages = DEFAULT_CART_PRICE_MESSAGES,
  showReason = true
) => {
  if (isPriceUnavailable(item)) {
    if (!showReason) {
      return ''
    }

    if (item.priceState?.reasonKey === PRICE_REQUIRES_LOGIN) {
      return messages.login
    }

    if (item.priceState?.reasonKey === PRICE_REQUEST_FAILED) {
      return messages.request ?? REQUEST_FAILED_MESSAGE
    }

    return messages.generic
  }

  return formatted
}
