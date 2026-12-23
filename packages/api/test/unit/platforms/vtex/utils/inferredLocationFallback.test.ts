import { describe, expect, it } from 'vitest'

import { fallbackForInferredPostalCode } from '../../../../../src/platforms/vtex/utils/inferredLocationFallback'

describe('fallbackForInferredPostalCode', () => {
  it('returns the fallback CEP for a prefix whose -000 is not recognized', () => {
    expect(fallbackForInferredPostalCode('29010-000')).toBe('29010-001')
  })

  it('returns null when the prefix has no fallback entry and is a recognized prefix', () => {
    expect(fallbackForInferredPostalCode('01310-000')).toBeNull()
  })

  it.each([
    ['01000-000', '01001-000'],
    ['20000-000', '20010-000'],
    ['30000-000', '30100-939'],
    ['50000-000', '50010-000'],
    ['60000-000', '60010-000'],
    ['70040-000', '71693-703'],
    ['80000-000', '80002-900'],
    ['90000-000', '90002-900'],
  ])(
    'maps %s to the nearest valid prefix in the same state (%s)',
    (inferred, expected) => {
      expect(fallbackForInferredPostalCode(inferred)).toBe(expected)
    }
  )

  it('returns null when the prefix is outside the Brazilian ranges', () => {
    expect(fallbackForInferredPostalCode('00000-000')).toBeNull()
  })

  it.each(['', '29010', '29010000', '29010-001', '29010-100', 'toString'])(
    'returns null for malformed %j',
    (value) => {
      expect(fallbackForInferredPostalCode(value)).toBeNull()
    }
  )

  it('returns the same fallback on repeated lookups', () => {
    expect(fallbackForInferredPostalCode('29010-000')).toBe('29010-001')
    expect(fallbackForInferredPostalCode('29010-000')).toBe('29010-001')
  })
})
