/**
 * @vitest-environment jsdom
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mockRead = vi.fn()
const mockReadInitial = vi.fn()

vi.mock('discovery.config', () => ({
  __esModule: true,
  default: {
    api: {
      storeId: 'store',
    },
    deliveryPromise: { enabled: true },
  },
}))

vi.mock('src/sdk/session', () => ({
  sessionStore: {
    read: (...args: unknown[]) => mockRead(...args),
    readInitial: (...args: unknown[]) => mockReadInitial(...args),
  },
}))

import {
  getClientCacheBustingValue,
  STORAGE_KEY_CACHE_BUST_LAST_VALUE,
  STORAGE_KEY_LOCATION_KEY,
  STORAGE_KEY_PERSON_ID,
  STORAGE_KEY_POSTAL_CODE,
} from '../../src/utils/cookieCacheBusting'

const setSession = ({
  personId = null,
  postalCode = null,
  locationKey,
}: {
  personId?: string | null
  postalCode?: string | null
  locationKey?: string | null
}) => {
  const session = {
    person: personId ? { id: personId } : null,
    postalCode,
    ...(locationKey !== undefined && { locationKey }),
  }
  mockRead.mockReturnValue(session)
  mockReadInitial.mockReturnValue(session)
}

const clearSession = () => {
  mockRead.mockReturnValue(null)
  mockReadInitial.mockReturnValue(null)
}

describe('cookieCacheBusting', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.restoreAllMocks()
    clearSession()
  })

  describe('returns null (shared public CDN cache)', () => {
    it('should clear storage and return null when neither person nor postalCode is set', () => {
      const removeItemSpy = vi.spyOn(Storage.prototype, 'removeItem')

      const result = getClientCacheBustingValue()

      expect(result).toBeNull()
      expect(removeItemSpy).toHaveBeenCalledWith(STORAGE_KEY_PERSON_ID)
      expect(removeItemSpy).toHaveBeenCalledWith(STORAGE_KEY_POSTAL_CODE)
      expect(removeItemSpy).toHaveBeenCalledWith(
        STORAGE_KEY_CACHE_BUST_LAST_VALUE
      )
    })
  })

  describe('auth state (person.id)', () => {
    it('should return a new timestamp value and persist when person logs in', () => {
      setSession({ personId: 'user-id-1' })

      const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(1700000000000)
      const setItemSpy = vi.spyOn(Storage.prototype, 'setItem')

      const result = getClientCacheBustingValue()

      expect(result).toBe('1700000000000::user-id-1')
      expect(nowSpy).toHaveBeenCalled()
      expect(setItemSpy).toHaveBeenCalledWith(
        STORAGE_KEY_PERSON_ID,
        'user-id-1'
      )
      expect(setItemSpy).toHaveBeenCalledWith(
        STORAGE_KEY_CACHE_BUST_LAST_VALUE,
        '1700000000000::user-id-1'
      )
    })

    it('should return last cached value when auth state is the same', () => {
      setSession({ personId: 'user-id-1' })
      sessionStorage.setItem(STORAGE_KEY_PERSON_ID, 'user-id-1')
      sessionStorage.setItem(
        STORAGE_KEY_CACHE_BUST_LAST_VALUE,
        '1700000000000::user-id-1'
      )

      const nowSpy = vi.spyOn(Date, 'now')
      const setItemSpy = vi.spyOn(Storage.prototype, 'setItem')

      const result = getClientCacheBustingValue()

      expect(result).toBe('1700000000000::user-id-1')
      expect(nowSpy).not.toHaveBeenCalled()
      expect(setItemSpy).not.toHaveBeenCalled()
    })

    it('should create and persist a new value when auth state is the same but last value is missing', () => {
      setSession({ personId: 'user-id-1' })
      sessionStorage.setItem(STORAGE_KEY_PERSON_ID, 'user-id-1')

      const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(1700000000123)
      const setItemSpy = vi.spyOn(Storage.prototype, 'setItem')

      const result = getClientCacheBustingValue()

      expect(result).toBe('1700000000123::user-id-1')
      expect(nowSpy).toHaveBeenCalled()
      expect(setItemSpy).toHaveBeenCalledWith(
        STORAGE_KEY_CACHE_BUST_LAST_VALUE,
        '1700000000123::user-id-1'
      )
      expect(setItemSpy).not.toHaveBeenCalledWith(
        STORAGE_KEY_PERSON_ID,
        'user-id-1'
      )
    })

    it('should detect user change and return a new timestamp', () => {
      setSession({ personId: 'user-id-2' })
      sessionStorage.setItem(STORAGE_KEY_PERSON_ID, 'user-id-1')
      sessionStorage.setItem(
        STORAGE_KEY_CACHE_BUST_LAST_VALUE,
        '1700000000000::user-id-1'
      )

      vi.spyOn(Date, 'now').mockReturnValue(1700000000456)

      const result = getClientCacheBustingValue()

      expect(result).toBe('1700000000456::user-id-2')
      expect(sessionStorage.getItem(STORAGE_KEY_PERSON_ID)).toBe('user-id-2')
      expect(sessionStorage.getItem(STORAGE_KEY_CACHE_BUST_LAST_VALUE)).toBe(
        '1700000000456::user-id-2'
      )
    })
  })

  describe('postalCode (delivery promise / regional facets)', () => {
    it('should return a value for anonymous users who have a postalCode set', () => {
      setSession({ postalCode: '24230220' })

      vi.spyOn(Date, 'now').mockReturnValue(1700000001000)

      const result = getClientCacheBustingValue()

      expect(result).toBe('1700000001000::24230220')
    })

    it('should return last cached value when postalCode is the same', () => {
      setSession({ postalCode: '24230220' })
      sessionStorage.setItem(STORAGE_KEY_POSTAL_CODE, '24230220')
      sessionStorage.setItem(
        STORAGE_KEY_CACHE_BUST_LAST_VALUE,
        '1700000001000::24230220'
      )

      const nowSpy = vi.spyOn(Date, 'now')

      const result = getClientCacheBustingValue()

      expect(result).toBe('1700000001000::24230220')
      expect(nowSpy).not.toHaveBeenCalled()
    })

    it('should return a new value when postalCode changes', () => {
      setSession({ postalCode: '24230220' })
      sessionStorage.setItem(STORAGE_KEY_POSTAL_CODE, '50030260')
      sessionStorage.setItem(
        STORAGE_KEY_CACHE_BUST_LAST_VALUE,
        '1700000001000::50030260'
      )

      vi.spyOn(Date, 'now').mockReturnValue(1700000002000)

      const result = getClientCacheBustingValue()

      expect(result).toBe('1700000002000::24230220')
      expect(sessionStorage.getItem(STORAGE_KEY_POSTAL_CODE)).toBe('24230220')
      expect(sessionStorage.getItem(STORAGE_KEY_CACHE_BUST_LAST_VALUE)).toBe(
        '1700000002000::24230220'
      )
    })

    it('should combine personId and postalCode for logged-in users', () => {
      setSession({ personId: 'user-id-1', postalCode: '24230220' })

      vi.spyOn(Date, 'now').mockReturnValue(1700000003000)

      const result = getClientCacheBustingValue()

      expect(result).toBe('1700000003000::user-id-1::24230220')
    })

    it('should generate a new value when postalCode changes for a logged-in user', () => {
      setSession({ personId: 'user-id-1', postalCode: '24230220' })
      sessionStorage.setItem(STORAGE_KEY_PERSON_ID, 'user-id-1')
      sessionStorage.setItem(STORAGE_KEY_POSTAL_CODE, '50030260')
      sessionStorage.setItem(
        STORAGE_KEY_CACHE_BUST_LAST_VALUE,
        '1700000003000::user-id-1::50030260'
      )

      vi.spyOn(Date, 'now').mockReturnValue(1700000004000)

      const result = getClientCacheBustingValue()

      expect(result).toBe('1700000004000::user-id-1::24230220')
    })
  })

  describe('location key (approximate session)', () => {
    afterEach(() => {
      vi.useRealTimers()
    })

    it('should use the key itself as the value, on the first and on a repeated call', () => {
      setSession({ locationKey: 'key-a' })
      const nowSpy = vi.spyOn(Date, 'now')

      expect(getClientCacheBustingValue()).toBe('key-a')
      expect(getClientCacheBustingValue()).toBe('key-a')
      expect(nowSpy).not.toHaveBeenCalled()
    })

    it('should give the same value to two browsers with the same key', () => {
      setSession({ locationKey: 'key-a' })
      const first = getClientCacheBustingValue()

      sessionStorage.clear()
      const second = getClientCacheBustingValue()

      expect(second).toBe(first)
    })

    it('should return the new key when the key changes', () => {
      setSession({ locationKey: 'key-a' })
      expect(getClientCacheBustingValue()).toBe('key-a')

      setSession({ locationKey: 'key-b' })
      expect(getClientCacheBustingValue()).toBe('key-b')
    })

    it('should combine timestamp, person and key, and rebuild when the key changes', () => {
      setSession({ personId: 'user-id-1', locationKey: 'key-a' })
      const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(1700000005000)

      expect(getClientCacheBustingValue()).toBe(
        '1700000005000::user-id-1::key-a'
      )
      expect(getClientCacheBustingValue()).toBe(
        '1700000005000::user-id-1::key-a'
      )

      nowSpy.mockReturnValue(1700000006000)
      setSession({ personId: 'user-id-1', locationKey: 'key-b' })

      expect(getClientCacheBustingValue()).toBe(
        '1700000006000::user-id-1::key-b'
      )
    })

    it('should get a fresh timestamp when the same person returns after key-only', () => {
      vi.useFakeTimers()
      vi.setSystemTime(1700000007000)
      setSession({ personId: 'user-id-1', locationKey: 'key-a' })
      const first = getClientCacheBustingValue()

      setSession({ locationKey: 'key-a' })
      expect(getClientCacheBustingValue()).toBe('key-a')
      expect(sessionStorage.getItem(STORAGE_KEY_PERSON_ID)).toBeNull()
      expect(sessionStorage.getItem(STORAGE_KEY_POSTAL_CODE)).toBeNull()
      expect(sessionStorage.getItem(STORAGE_KEY_LOCATION_KEY)).toBeNull()
      expect(
        sessionStorage.getItem(STORAGE_KEY_CACHE_BUST_LAST_VALUE)
      ).toBeNull()

      vi.setSystemTime(1700000008000)
      setSession({ personId: 'user-id-1', locationKey: 'key-a' })
      const last = getClientCacheBustingValue()

      expect(first).toBe('1700000007000::user-id-1::key-a')
      expect(last).toBe('1700000008000::user-id-1::key-a')
      expect(Number(last?.split('::')[0])).toBeGreaterThan(
        Number(first?.split('::')[0])
      )
    })

    it('should return the bare key after a postal code goes away', () => {
      vi.spyOn(Date, 'now').mockReturnValue(1700000009000)
      setSession({ postalCode: '24230220' })
      expect(getClientCacheBustingValue()).toBe('1700000009000::24230220')

      setSession({ locationKey: 'key-a' })
      expect(getClientCacheBustingValue()).toBe('key-a')
    })

    it('should ignore a stale key when the session has a postal code', () => {
      setSession({ postalCode: '24230220', locationKey: 'stale-key' })
      vi.spyOn(Date, 'now').mockReturnValue(1700000010000)

      expect(getClientCacheBustingValue()).toBe('1700000010000::24230220')
    })

    it('should return null for a session without the locationKey property', () => {
      setSession({})

      expect(getClientCacheBustingValue()).toBeNull()
    })
  })
})
