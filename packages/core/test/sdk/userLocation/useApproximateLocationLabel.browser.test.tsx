/**
 * @vitest-environment jsdom
 */

import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mockUseSession = vi.hoisted(() => vi.fn())
const mockGetGlobalSettings = vi.hoisted(() => vi.fn())

vi.mock('discovery.config', () => ({
  default: {},
  deliveryPromise: { enabled: true, inferredLocation: { enabled: true } },
}))
vi.mock('src/sdk/session', () => ({ useSession: mockUseSession }))
vi.mock('src/utils/globalSettings', () => ({
  getGlobalSettings: mockGetGlobalSettings,
}))

import { useApproximateLocationLabel } from '../../../src/sdk/userLocation/useApproximateLocationLabel'

describe('useApproximateLocationLabel (flag on)', () => {
  beforeEach(() => {
    mockGetGlobalSettings.mockReturnValue({})
    mockUseSession.mockReturnValue({
      city: 'são paulo',
      locationKey: 'k',
      postalCode: null,
    })
  })

  it('returns null while the CMS has no text, so the store keeps its translated label', () => {
    const { result } = renderHook(() => useApproximateLocationLabel())

    expect(result.current).toBeNull()
  })

  it('uses the CMS text with the city in title case and replaces every %s', () => {
    mockGetGlobalSettings.mockReturnValue({
      regionalization: { approximateLocationLabel: 'Próximo a %s (%s)' },
    })
    const { result } = renderHook(() => useApproximateLocationLabel())

    expect(result.current).toBe('Próximo a São Paulo (São Paulo)')
  })

  it.each(['', '   '])(
    'returns null when the CMS text is %j',
    (approximateLocationLabel) => {
      mockGetGlobalSettings.mockReturnValue({
        regionalization: { approximateLocationLabel },
      })
      const { result } = renderHook(() => useApproximateLocationLabel())

      expect(result.current).toBeNull()
    }
  )

  it.each([
    ['no key', { city: 'x', locationKey: null, postalCode: null }],
    ['no city', { city: null, locationKey: 'k', postalCode: null }],
    ['a postal code', { city: 'x', locationKey: 'k', postalCode: '01310' }],
  ])('returns null with %s', (_, session) => {
    mockGetGlobalSettings.mockReturnValue({
      regionalization: { approximateLocationLabel: 'Próximo a %s' },
    })
    mockUseSession.mockReturnValue(session)
    const { result } = renderHook(() => useApproximateLocationLabel())

    expect(result.current).toBeNull()
  })
})
