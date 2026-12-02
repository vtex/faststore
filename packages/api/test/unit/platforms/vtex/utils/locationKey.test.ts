import { describe, expect, it } from 'vitest'
import { locationKeyOf } from '../../../../../src/platforms/vtex/utils/locationKey'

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
