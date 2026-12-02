/**
 * @vitest-environment jsdom
 */

import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

vi.mock('discovery.config', () => ({
  default: {},
  deliveryPromise: { enabled: true, inferredLocation: { enabled: false } },
}))
vi.mock('src/sdk/session', () => ({
  useSession: () => ({ city: 'são paulo', locationKey: 'k', postalCode: null }),
}))
vi.mock('src/utils/globalSettings', () => ({ getGlobalSettings: () => ({}) }))

import { useApproximateLocationLabel } from '../../../src/sdk/userLocation/useApproximateLocationLabel'

describe('useApproximateLocationLabel (flag off)', () => {
  it('returns null for an approximate session', () => {
    const { result } = renderHook(() => useApproximateLocationLabel())

    expect(result.current).toBeNull()
  })
})
