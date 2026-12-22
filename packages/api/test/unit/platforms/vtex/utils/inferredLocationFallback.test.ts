import { describe, expect, it } from 'vitest'

import { fallbackForInferredPostalCode } from '../../../../../src/platforms/vtex/utils/inferredLocationFallback'

describe('fallbackForInferredPostalCode', () => {
  it('returns the fallback CEP for a prefix whose -000 is not recognized', () => {
    expect(fallbackForInferredPostalCode('29010-000')).toBe('29010-001')
  })

  it('returns null when the prefix has no fallback entry', () => {
    expect(fallbackForInferredPostalCode('01310-000')).toBeNull()
    expect(fallbackForInferredPostalCode('99999-000')).toBeNull()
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
