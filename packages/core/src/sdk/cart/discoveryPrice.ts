import {
  DEFAULT_CART_PRICE_MESSAGES,
  formatCartLinePrice,
  type CartPriceLine,
} from './priceLine'
import { applyPriceMock, readPriceMock, type PriceMockName } from './priceMock'

export type DiscoveryPriceState = Exclude<
  CartPriceLine['priceState'],
  undefined
>

type DefinedDiscoveryPriceState = Exclude<DiscoveryPriceState, undefined>

export interface DiscoveryOffer {
  price: number
  priceWithTaxes: number
  priceState?: DefinedDiscoveryPriceState
}

export interface DiscoverySpot {
  spot: number
  spotWithTaxes: number
}

export interface PresentedDiscoveryOffer {
  spot: number
  spotWithTaxes: number
  priceState?: DefinedDiscoveryPriceState
  canBuy: boolean
}

const rewritesNumber = (mock: PriceMockName | null) =>
  mock === 'gift' || mock === 'priced'

const canBuyOffer = (priceState: DiscoveryPriceState | undefined) =>
  priceState?.available !== false

export const presentDiscoveryOffer = (
  offer: DiscoveryOffer,
  numbers: DiscoverySpot,
  mock: PriceMockName | null = readPriceMock()
): PresentedDiscoveryOffer => {
  const [next] = applyPriceMock(
    [
      {
        price: offer.price,
        priceWithTaxes: offer.priceWithTaxes,
        priceState: offer.priceState,
      },
    ],
    mock
  )

  return {
    spot: rewritesNumber(mock) ? next.price : numbers.spot,
    spotWithTaxes: rewritesNumber(mock)
      ? next.priceWithTaxes
      : numbers.spotWithTaxes,
    priceState: next.priceState,
    canBuy: canBuyOffer(next.priceState),
  }
}

export const spotText = (
  priceState: DiscoveryPriceState | undefined,
  formatted: string,
  showReason: boolean
) =>
  formatCartLinePrice(
    { priceState },
    formatted,
    DEFAULT_CART_PRICE_MESSAGES,
    showReason
  )

export const discoveryPriceText = (
  priceState: DiscoveryPriceState | undefined,
  formatted: string,
  variant?: string
) => spotText(priceState, formatted, variant !== 'listing')

export const toMatrixVariantPrice = (
  offer: DiscoveryOffer,
  mock: PriceMockName | null = readPriceMock()
) => {
  const presented = presentDiscoveryOffer(
    offer,
    { spot: offer.price, spotWithTaxes: offer.priceWithTaxes },
    mock
  )

  return {
    price: presented.spot,
    priceWithTaxes: presented.spotWithTaxes,
    priceState: presented.priceState,
    priceLabel: presented.canBuy
      ? undefined
      : spotText(presented.priceState, '', true),
  }
}

export const variantsForCart = <
  T extends {
    selectedCount: number
    priceState?: DefinedDiscoveryPriceState
  },
>(
  variants: T[]
) =>
  variants.filter(
    (variant) => variant.selectedCount > 0 && canBuyOffer(variant.priceState)
  )
