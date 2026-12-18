import type { NextApiRequest } from 'next'
import { describe, expect, it } from 'vitest'

import {
  isImpersonationRequest,
  isImpersonationToken,
  validateStateChangingRequest,
} from '../../src/utils/requestGuards'

const makeRequest = (
  headers: Record<string, string | string[] | undefined>
): NextApiRequest => ({ headers }) as unknown as NextApiRequest

const jsonHeaders = {
  host: 'store.example.com',
  origin: 'https://store.example.com',
  'content-type': 'application/json',
}

describe('isImpersonationToken', () => {
  it.each([
    [{ actorId: 'delegate-1' }],
    [{ actorIdentifier: 'delegate@store.com' }],
    [{ actType: 'buyer-delegate' }],
    [{ act: { sub: 'delegate-1' } }],
  ])('detects the actor claim in %j', (claims) => {
    expect(isImpersonationToken(claims)).toBe(true)
  })

  it('is false for a regular token or no token', () => {
    expect(isImpersonationToken({ userId: 'buyer-1' })).toBe(false)
    expect(isImpersonationToken(null)).toBe(false)
  })
})

describe('isImpersonationRequest', () => {
  const cookieFor = (claims: Record<string, unknown>) => {
    const payload = Buffer.from(JSON.stringify(claims)).toString('base64')
    return `VtexIdclientAutCookie_test-store=header.${payload}.signature`
  }

  it('reads the actor claim from the auth cookie', () => {
    const request = makeRequest({
      cookie: cookieFor({ userId: 'original-1', actorId: 'delegate-1' }),
    })

    expect(isImpersonationRequest(request, 'test-store')).toBe(true)
  })

  it('is false when the cookie has no actor claim', () => {
    const request = makeRequest({
      cookie: cookieFor({ userId: 'buyer-1' }),
    })

    expect(isImpersonationRequest(request, 'test-store')).toBe(false)
  })
})

describe('validateStateChangingRequest', () => {
  it('accepts a JSON request from the same origin', () => {
    expect(validateStateChangingRequest(makeRequest(jsonHeaders))).toBeNull()
  })

  it('accepts a JSON Content-Type with charset', () => {
    expect(
      validateStateChangingRequest(
        makeRequest({
          ...jsonHeaders,
          'content-type': 'application/json; charset=utf-8',
        })
      )
    ).toBeNull()
  })

  it('accepts the browser host in x-forwarded-host behind a preview ingress', () => {
    expect(
      validateStateChangingRequest(
        makeRequest({
          host: 'discovery.internal',
          'x-forwarded-host': 'preview.store.com',
          origin: 'https://preview.store.com',
          'content-type': 'application/json',
        })
      )
    ).toBeNull()
  })

  it('accepts a matching Referer when Origin is absent', () => {
    expect(
      validateStateChangingRequest(
        makeRequest({
          host: 'store.example.com',
          referer: 'https://store.example.com/pvt/account',
          'content-type': 'application/json',
        })
      )
    ).toBeNull()
  })

  it.each(['same-origin', 'none'])(
    'accepts Sec-Fetch-Site %s when Origin and Referer are absent',
    (fetchSite) => {
      expect(
        validateStateChangingRequest(
          makeRequest({
            host: 'store.example.com',
            'sec-fetch-site': fetchSite,
            'content-type': 'application/json',
          })
        )
      ).toBeNull()
    }
  )

  it.each([
    ['a missing content type', { ...jsonHeaders, 'content-type': undefined }],
    [
      'a form content type',
      { ...jsonHeaders, 'content-type': 'application/x-www-form-urlencoded' },
    ],
    [
      'a cross-site Origin',
      { ...jsonHeaders, origin: 'https://evil.example.com' },
    ],
    [
      'a cross-site Referer',
      {
        ...jsonHeaders,
        origin: undefined,
        referer: 'https://evil.example.com/',
      },
    ],
    ['a malformed Origin', { ...jsonHeaders, origin: 'null' }],
    ['a missing Origin', { ...jsonHeaders, origin: undefined }],
    [
      'a missing Origin with Sec-Fetch-Site cross-site',
      {
        ...jsonHeaders,
        origin: undefined,
        'sec-fetch-site': 'cross-site',
      },
    ],
  ])('rejects %s', (_, headers) => {
    expect(validateStateChangingRequest(makeRequest(headers))).not.toBeNull()
  })
})
