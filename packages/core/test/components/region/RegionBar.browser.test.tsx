/**
 * @vitest-environment jsdom
 */

import { render } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mockUseSession = vi.hoisted(() => vi.fn())
const mockLabel = vi.hoisted(() => vi.fn())
const uiRegionBar = vi.hoisted(() => vi.fn())

vi.mock('discovery.config', () => ({
  default: {},
  deliveryPromise: { enabled: false, mandatory: false },
}))
vi.mock('@faststore/ui', () => ({
  regionSliderTypes: {},
  useUI: () => ({ openPopover: vi.fn(), openRegionSlider: vi.fn() }),
}))
vi.mock('src/sdk/session', () => ({
  useSession: mockUseSession,
  sessionStore: { readInitial: () => ({}) },
}))
vi.mock('src/sdk/deliveryPromise', () => ({
  useDeliveryPromise: () => ({ globalPickupPoint: null }),
}))
vi.mock('src/sdk/userLocation', () => ({
  useCheckRegionState: () => ({ openModal: vi.fn() }),
}))
vi.mock('src/sdk/userLocation/useApproximateLocationLabel', () => ({
  useApproximateLocationLabel: mockLabel,
}))
vi.mock('src/utils/globalSettings', () => ({ getGlobalSettings: () => ({}) }))
vi.mock('src/sdk/overrides/OverrideContext', () => ({
  useOverrideComponents: () => ({
    RegionBar: {
      Component: (props: unknown) => {
        uiRegionBar(props)
        return null
      },
      props: { label: 'Default label', editLabel: 'Edit' },
    },
    LocationIcon: { Component: () => null, props: { name: 'MapPin' } },
    ButtonIcon: { Component: () => null, props: {} },
    FilterButtonIcon: { Component: () => null, props: {} },
  }),
}))

import RegionBar from '../../../src/components/region/RegionBar/RegionBar'

const icon = { icon: 'MapPin', alt: 'pin' }

describe('RegionBar', () => {
  beforeEach(() => {
    uiRegionBar.mockClear()
    mockUseSession.mockReturnValue({ city: 'sao paulo', postalCode: null })
  })

  it('passes the approximate label, winning over the section label', () => {
    mockLabel.mockReturnValue('Near Sao Paulo')
    render(<RegionBar icon={icon} label="Section label" />)

    expect(uiRegionBar.mock.calls[0][0].label).toBe('Near Sao Paulo')
  })

  it('keeps the section label without an approximate label', () => {
    mockLabel.mockReturnValue(null)
    render(<RegionBar icon={icon} label="Section label" />)

    expect(uiRegionBar.mock.calls[0][0].label).toBe('Section label')
  })
})
