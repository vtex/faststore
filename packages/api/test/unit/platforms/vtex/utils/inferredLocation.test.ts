import { describe, expect, it } from 'vitest'

import {
  inferPostalCode,
  matchHeaderToPostalCode,
} from '../../../../../src/platforms/vtex/utils/inferredLocation'

const headers = (postal?: unknown, country: unknown = 'BR') => ({
  'cloudfront-viewer-country': country,
  'cloudfront-viewer-postal-code': postal,
})
const withoutCountry = { 'cloudfront-viewer-postal-code': '01310' }

describe('inferPostalCode', () => {
  it('derives <prefix>-000 for a Brazilian viewer', () => {
    expect(inferPostalCode(headers('01310'), 'BRA')).toEqual({
      status: 'ok',
      postalCode: '01310-000',
    })
  })

  it.each(['0131', '01310-000', ' 01310 ', '   ', '01310, 01310', ['01310']])(
    'is malformed for %j',
    (value) => {
      expect(inferPostalCode(headers(value), 'BRA')).toEqual({
        status: 'headerMalformed',
      })
    }
  )

  it('is absent when the postal code header is missing or empty', () => {
    expect(
      inferPostalCode({ 'cloudfront-viewer-country': 'BR' }, 'BRA')
    ).toEqual({ status: 'headerAbsent' })
    expect(inferPostalCode(headers(''), 'BRA')).toEqual({
      status: 'headerAbsent',
    })
  })

  it.each(['US', 'br'])('has no rule for viewer country %j', (c) => {
    expect(inferPostalCode(headers('01310', c), 'BRA')).toEqual({
      status: 'noRule',
    })
  })

  it('is absent rather than noRule for a non-BR viewer without the postal code header', () => {
    expect(
      inferPostalCode({ 'cloudfront-viewer-country': 'US' }, 'BRA')
    ).toEqual({ status: 'headerAbsent' })
    expect(
      matchHeaderToPostalCode(
        { 'cloudfront-viewer-country': 'US' },
        'BRA',
        '01310100'
      )
    ).toBe('absent')
  })

  it('has no rule when the viewer country is missing', () => {
    expect(inferPostalCode(withoutCountry, 'BRA')).toEqual({
      status: 'noRule',
    })
  })

  it('has no rule for a session country without one', () => {
    expect(inferPostalCode(headers('01310'), 'USA')).toEqual({
      status: 'noRule',
    })
  })

  it.each(['constructor', 'toString'])(
    'has no rule for the inherited key %j',
    (country) => {
      expect(inferPostalCode(headers('01310'), country)).toEqual({
        status: 'noRule',
      })
      expect(inferPostalCode(withoutCountry, country)).toEqual({
        status: 'noRule',
      })
    }
  )

  it('handles undefined headers', () => {
    expect(inferPostalCode(undefined, 'USA')).toEqual({ status: 'noRule' })
    expect(inferPostalCode(undefined, 'BRA')).toEqual({
      status: 'headerAbsent',
    })
  })
})

describe('matchHeaderToPostalCode', () => {
  it('is equal when the first five digits match', () => {
    expect(matchHeaderToPostalCode(headers('01310'), 'BRA', '01310-100')).toBe(
      'equal'
    )
    expect(matchHeaderToPostalCode(headers('01310'), 'BRA', '01310100')).toBe(
      'equal'
    )
  })

  it('is different when they do not', () => {
    expect(matchHeaderToPostalCode(headers('01310'), 'BRA', '04538132')).toBe(
      'different'
    )
  })

  it('has no rule for an inherited key', () => {
    expect(
      matchHeaderToPostalCode(headers('01310'), 'toString', '01310-100')
    ).toBe('noRule')
  })

  it('is absent, malformed or noRule following the same checks', () => {
    expect(matchHeaderToPostalCode(headers(''), 'BRA', '01310100')).toBe(
      'absent'
    )
    expect(matchHeaderToPostalCode(undefined, 'BRA', '01310100')).toBe('absent')
    expect(matchHeaderToPostalCode(headers(' 01310 '), 'BRA', '01310100')).toBe(
      'malformed'
    )
    expect(
      matchHeaderToPostalCode(headers('01310', 'US'), 'BRA', '01310100')
    ).toBe('noRule')
    expect(matchHeaderToPostalCode(headers('01310'), 'USA', '01310100')).toBe(
      'noRule'
    )
  })
})
