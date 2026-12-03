/**
 * @vitest-environment jsdom
 */

import { beforeEach, describe, expect, it, vi } from 'vitest'

const mockRead = vi.fn()
const mockReadInitial = vi.fn()

vi.mock('discovery.config', () => ({
  __esModule: true,
  default: {
    api: {
      storeId: 'store',
    },
    deliveryPromise: { enabled: false },
  },
}))

vi.mock('src/sdk/session', () => ({
  sessionStore: {
    read: (...args: unknown[]) => mockRead(...args),
    readInitial: (...args: unknown[]) => mockReadInitial(...args),
  },
}))

import { getClientCacheBustingValue } from '../../src/utils/cookieCacheBusting'

describe('cookieCacheBusting with delivery promise off', () => {
  beforeEach(() => {
    sessionStorage.clear()
    const session = { person: null, postalCode: null, locationKey: 'key-a' }
    mockRead.mockReturnValue(session)
    mockReadInitial.mockReturnValue(session)
  })

  it('should not use the location key as an axis', () => {
    expect(getClientCacheBustingValue()).toBeNull()
  })
})
