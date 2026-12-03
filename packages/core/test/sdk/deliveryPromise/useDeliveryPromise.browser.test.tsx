/**
 * @vitest-environment jsdom
 */

import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

vi.mock('discovery.config', () => ({
  default: {},
  deliveryPromise: {
    enabled: true,
    mandatory: false,
    inferredLocation: { enabled: true },
  },
}))
vi.mock('src/sdk/session', () => ({
  useSession: () => ({ city: 'São Paulo', locationKey: 'k', postalCode: null }),
}))
vi.mock('@faststore/sdk', () => ({
  createStore: (initial: unknown) => ({
    read: () => initial,
    set: vi.fn(),
    subscribe: () => () => {},
  }),
  toggleFacets: vi.fn(),
  useSearch: () => ({
    state: { selectedFacets: [] },
    setState: vi.fn(),
  }),
}))
vi.mock('../../../src/sdk/deliveryPromise', () => ({
  initialPickupPointsSimulation: undefined,
  useDeliveryPromiseContext: () => ({
    pickupPoints: [],
    defaultPickupPoint: null,
    globalPickupPoint: null,
    pickupPointsSimulation: undefined,
    dispatchDeliveryPromiseAction: vi.fn(),
    shouldUpdatePickupPoints: false,
  }),
}))

import { useDeliveryPromise } from '../../../src/sdk/deliveryPromise/useDeliveryPromise'

describe('useDeliveryPromise with an approximate session', () => {
  it('hides delivery facets and badges and keeps the set location button', () => {
    const allFacets = [
      { key: 'shipping', label: 'Shipping', values: [] },
      { key: 'delivery-options', label: 'Options', values: [] },
      { key: 'brand', label: 'Brand', values: [] },
    ] as never
    const { result } = renderHook(() =>
      useDeliveryPromise({
        allFacets,
        deliveryPromiseBadges: [{ typeName: 'delivery' }] as never,
      })
    )

    expect(result.current.facets.map(({ key }) => key)).toEqual(['brand'])
    expect(result.current.shouldDisplayDeliveryPromiseBadges).toBe(false)
    expect(result.current.shouldDisplayDeliveryButton).toBe(true)
  })
})
