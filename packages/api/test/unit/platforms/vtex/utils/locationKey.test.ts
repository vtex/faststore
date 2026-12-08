import { describe, expect, it } from 'vitest'
import {
  isLocationOutsideCacheKey,
  locationKeyOf,
} from '../../../../../src/platforms/vtex/utils/locationKey'

const base = {
  'zip-code': '01310-000',
  country: 'BRA',
  coordinates: '-46.6555,-23.5614',
  deliveryZonesHash: 'abc',
  pickupPoint: 'store-1',
  pickupPointsHash: 'def',
}

describe('locationKeyOf', () => {
  it('returns null without a zip-code', () => {
    expect(locationKeyOf({ ...base, 'zip-code': undefined })).toBeNull()
    expect(locationKeyOf({})).toBeNull()
  })

  it('is stable for the same facets', () => {
    expect(locationKeyOf({ ...base })).toBe(locationKeyOf({ ...base }))
  })

  it.each(Object.keys(base))('changes when %s changes', (facet) => {
    const changed = { ...base, [facet]: 'other' }

    expect(locationKeyOf(changed)).not.toBe(locationKeyOf(base))
  })

  it('ignores facets that are not hashed', () => {
    expect(locationKeyOf({ ...base, productClusterIds: '1' })).toBe(
      locationKeyOf(base)
    )
  })

  it('treats coordinates within the same rounded cell as equal', () => {
    expect(locationKeyOf({ ...base, coordinates: '-46.6555,-23.5614' })).toBe(
      locationKeyOf({ ...base, coordinates: '-46.6561,-23.5609' })
    )
  })

  it('tells apart coordinates in different rounded cells', () => {
    expect(locationKeyOf({ ...base, coordinates: '-46.66,-23.56' })).not.toBe(
      locationKeyOf({ ...base, coordinates: '-46.67,-23.56' })
    )
  })

  it('keeps one key for a cell on the equator or the prime meridian', () => {
    expect(locationKeyOf({ ...base, coordinates: '-0.001,0' })).toBe(
      locationKeyOf({ ...base, coordinates: '0.001,0' })
    )
    expect(locationKeyOf({ ...base, coordinates: '0,-0.001' })).toBe(
      locationKeyOf({ ...base, coordinates: '0,0.001' })
    )
    expect(locationKeyOf({ ...base, coordinates: '-0.006,0' })).not.toBe(
      locationKeyOf({ ...base, coordinates: '0.006,0' })
    )
  })

  it('does not throw on coordinates that are not numbers', () => {
    expect(locationKeyOf({ ...base, coordinates: 'x' })).toMatch(/^[0-9a-z]+$/)
  })

  it('changes when a value moves to the neighbouring facet', () => {
    const a = { 'zip-code': '01310', country: 'BRA' }
    const b = { 'zip-code': '01310', pickupPoint: 'BRA' }

    expect(locationKeyOf(a)).not.toBe(locationKeyOf(b))
  })

  it('returns a base-36 string', () => {
    expect(locationKeyOf(base)).toMatch(/^[0-9a-z]+$/)
  })
})

describe('isLocationOutsideCacheKey', () => {
  const cookie = (facets: string) =>
    `vtex_segment=${Buffer.from(
      JSON.stringify({ channel: '1', facets })
    ).toString('base64')}`
  const located = cookie('zip-code=01310-000;country=BRA;')
  const key = locationKeyOf({ 'zip-code': '01310-000', country: 'BRA' })

  it('is false for a segment without location and no v', () => {
    expect(isLocationOutsideCacheKey(undefined, undefined)).toBe(false)
    expect(isLocationOutsideCacheKey('other=1', undefined)).toBe(false)
    expect(isLocationOutsideCacheKey(cookie('country=BRA;'), undefined)).toBe(
      false
    )
    expect(
      isLocationOutsideCacheKey(cookie('zip-code=;country=BRA;'), undefined)
    ).toBe(false)
    expect(isLocationOutsideCacheKey('vtex_segment=not-a-segment', '')).toBe(
      false
    )
  })

  it('is true for a located segment without v', () => {
    expect(isLocationOutsideCacheKey(located, undefined)).toBe(true)
    expect(isLocationOutsideCacheKey(located, '')).toBe(true)
  })

  it('is false when v is the key of the segment', () => {
    expect(isLocationOutsideCacheKey(located, key)).toBe(false)
  })

  it('is true when v is the key of another location', () => {
    const other = locationKeyOf({ 'zip-code': '20040-000', country: 'BRA' })

    expect(isLocationOutsideCacheKey(located, other)).toBe(true)
  })

  it('is true when v is a key and the segment has no location', () => {
    expect(isLocationOutsideCacheKey(undefined, key)).toBe(true)
    expect(isLocationOutsideCacheKey(cookie('country=BRA;'), key)).toBe(true)
  })

  it('is false for a v with a timestamp, which one browser alone uses', () => {
    expect(isLocationOutsideCacheKey(located, '1733580000000::01310-000')).toBe(
      false
    )
    expect(isLocationOutsideCacheKey(undefined, '1733580000000::person')).toBe(
      false
    )
  })
})
