import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  presentDiscoveryOffer,
  spotText,
  type DiscoveryOffer,
  type DiscoverySpot,
} from '../../../src/sdk/cart/discoveryPrice'

const offer: DiscoveryOffer = {
  price: 12,
  priceWithTaxes: 14,
  priceState: { available: true, reasonKey: null },
}

const screen: DiscoverySpot = { spot: 8, spotWithTaxes: 9 }

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('discovery price phrase', () => {
  it('shows the login phrase when the price requires login', () => {
    expect(
      spotText(
        { available: false, reasonKey: 'PRICE_REQUIRES_LOGIN' },
        'R$ 10',
        true
      )
    ).toBe('Sign in to see the price')
  })

  it('shows the request failure phrase', () => {
    expect(
      spotText(
        { available: false, reasonKey: 'PRICE_REQUEST_FAILED' },
        'R$ 10',
        true
      )
    ).toBe("We couldn't calculate the price right now.")
  })

  it('shows the generic phrase for any other reason, including an empty one', () => {
    expect(
      spotText({ available: false, reasonKey: 'OTHER' }, 'R$ 10', true)
    ).toBe('Calculating')
    expect(spotText({ available: false, reasonKey: '' }, 'R$ 10', true)).toBe(
      'Calculating'
    )
    expect(spotText({ available: false, reasonKey: null }, 'R$ 10', true)).toBe(
      'Calculating'
    )
    expect(spotText({ available: false }, 'R$ 10', true)).toBe('Calculating')
  })

  it('leaves the list price blank when the reason is hidden', () => {
    expect(
      spotText(
        { available: false, reasonKey: 'PRICE_REQUIRES_LOGIN' },
        'R$ 20',
        false
      )
    ).toBe('')
    expect(spotText({ available: false, reasonKey: '' }, 'R$ 20', false)).toBe(
      ''
    )
  })

  it('keeps a zero price when it is still available', () => {
    expect(spotText({ available: true, reasonKey: null }, 'R$ 0', true)).toBe(
      'R$ 0'
    )
    expect(spotText(undefined, 'R$ 0', true)).toBe('R$ 0')
    expect(spotText(null, 'R$ 0', true)).toBe('R$ 0')
  })
})

describe('discovery offer presentation', () => {
  it('keeps the screen number and the offer state when no mock is selected', () => {
    expect(presentDiscoveryOffer(offer, screen, null)).toEqual({
      spot: 8,
      spotWithTaxes: 9,
      priceState: offer.priceState,
      canBuy: true,
    })
  })

  it('keeps a zero available price buyable', () => {
    expect(
      presentDiscoveryOffer(
        {
          price: 0,
          priceWithTaxes: 0,
          priceState: { available: true, reasonKey: null },
        },
        { spot: 0, spotWithTaxes: 0 },
        null
      )
    ).toMatchObject({ spot: 0, spotWithTaxes: 0, canBuy: true })
  })

  it('drops priceState for the missing mock and keeps the screen number', () => {
    expect(presentDiscoveryOffer(offer, screen, 'missing')).toEqual({
      spot: 8,
      spotWithTaxes: 9,
      priceState: undefined,
      canBuy: true,
    })
  })

  it('marks the offer unavailable and keeps the screen number', () => {
    expect(presentDiscoveryOffer(offer, screen, 'unavailable')).toEqual({
      spot: 8,
      spotWithTaxes: 9,
      priceState: {
        available: false,
        reasonKey: 'PRICE_REQUIRES_LOGIN',
      },
      canBuy: false,
    })
  })

  it('marks a request failure and keeps the screen number', () => {
    expect(presentDiscoveryOffer(offer, screen, 'request-error')).toEqual({
      spot: 8,
      spotWithTaxes: 9,
      priceState: {
        available: false,
        reasonKey: 'PRICE_REQUEST_FAILED',
      },
      canBuy: false,
    })
  })

  it('turns the offer into an available gift', () => {
    expect(presentDiscoveryOffer(offer, screen, 'gift')).toEqual({
      spot: 0,
      spotWithTaxes: 0,
      priceState: { available: true, reasonKey: null },
      canBuy: true,
    })
  })

  it('keeps a positive available price from the offer', () => {
    expect(presentDiscoveryOffer(offer, screen, 'priced')).toEqual({
      spot: 12,
      spotWithTaxes: 14,
      priceState: { available: true, reasonKey: null },
      canBuy: true,
    })
  })

  it('raises a zero offer to a positive price for the priced mock', () => {
    expect(
      presentDiscoveryOffer(
        { price: 0, priceWithTaxes: 0, priceState: { available: true } },
        { spot: 0, spotWithTaxes: 0 },
        'priced'
      )
    ).toMatchObject({ spot: 10, spotWithTaxes: 10, canBuy: true })
  })

  it('ignores fsPriceMock in production', () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubGlobal('window', {
      localStorage: {
        getItem: () => 'unavailable',
      },
    })

    expect(presentDiscoveryOffer(offer, screen)).toEqual({
      spot: 8,
      spotWithTaxes: 9,
      priceState: offer.priceState,
      canBuy: true,
    })
  })

  it('ignores fsPriceMock when window is absent', () => {
    vi.stubEnv('NODE_ENV', 'development')

    expect(typeof window).toBe('undefined')
    expect(presentDiscoveryOffer(offer, screen)).toEqual({
      spot: 8,
      spotWithTaxes: 9,
      priceState: offer.priceState,
      canBuy: true,
    })
  })
})
