import { afterEach, describe, expect, it, vi } from 'vitest'

import { ForbiddenError } from '../../../../../src/platforms/errors'
import {
  fetchAPI,
  redactHeaders,
} from '../../../../../src/platforms/vtex/clients/fetch'

const mockFetch = vi.hoisted(() => vi.fn())

vi.mock('isomorphic-unfetch', () => ({
  default: (...args: unknown[]) => mockFetch(...args),
}))

const SECRET_HEADERS = {
  'content-type': 'application/json',
  'X-VTEX-API-AppKey': 'app-key-secret',
  'X-VTEX-API-AppToken': 'app-token-secret',
  cookie: 'VtexIdclientAutCookie_store=cookie-secret',
  VtexIdclientAutCookie_store: 'aut-cookie-secret',
}

describe('redactHeaders', () => {
  it('replaces credential headers and keeps the others', () => {
    expect(redactHeaders(SECRET_HEADERS)).toEqual({
      'content-type': 'application/json',
      'X-VTEX-API-AppKey': '[redacted]',
      'X-VTEX-API-AppToken': '[redacted]',
      cookie: '[redacted]',
      VtexIdclientAutCookie_store: '[redacted]',
    })
  })

  it('redacts generic credential headers', () => {
    expect(
      redactHeaders({
        Authorization: 'Bearer secret',
        'Proxy-Authorization': 'Basic secret',
        'X-Api-Key': 'secret',
        'X-Auth-Token': 'secret',
        'X-Client-Secret': 'secret',
        'X-Forwarded-Host': 'www.example.com',
        accept: 'application/json',
      })
    ).toEqual({
      Authorization: '[redacted]',
      'Proxy-Authorization': '[redacted]',
      'X-Api-Key': '[redacted]',
      'X-Auth-Token': '[redacted]',
      'X-Client-Secret': '[redacted]',
      'X-Forwarded-Host': 'www.example.com',
      accept: 'application/json',
    })
  })

  it('reads headers from any object with forEach, such as fetch polyfills', () => {
    const polyfillHeaders = {
      forEach: (callback: (value: string, name: string) => void) => {
        callback('text/plain', 'content-type')
        callback('VtexIdclientAutCookie_store=secret', 'set-cookie')
      },
    }

    expect(redactHeaders(polyfillHeaders as unknown as Headers)).toEqual({
      'content-type': 'text/plain',
      'set-cookie': '[redacted]',
    })
  })

  it('returns undefined when there are no headers', () => {
    expect(redactHeaders(undefined)).toBeUndefined()
  })
})

describe('fetchAPI', () => {
  afterEach(() => {
    mockFetch.mockReset()
    vi.restoreAllMocks()
  })

  it('does not log credential headers when the request fails', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 403,
      text: async () => 'Forbidden',
    })

    await expect(
      fetchAPI('https://example.vtexcommercestable.com.br/api/test', {
        method: 'POST',
        headers: SECRET_HEADERS,
        body: '{"email":"jane@example.com"}',
      })
    ).rejects.toThrow(ForbiddenError)

    // The request itself still carries the credentials and the body.
    const [, init] = mockFetch.mock.calls[0]
    expect(init.headers['X-VTEX-API-AppKey']).toBe('app-key-secret')
    expect(init.body).toBe('{"email":"jane@example.com"}')

    expect(error).toHaveBeenCalledTimes(1)
    const logged = JSON.stringify(error.mock.calls[0])
    expect(logged).not.toContain('secret')
    expect(logged).not.toContain('jane@example.com')
    expect(error.mock.calls[0][1].headers['X-VTEX-API-AppKey']).toBe(
      '[redacted]'
    )
    expect(error.mock.calls[0][1].body).toBe('[redacted]')
  })

  it('logs only the URL when the request is a Request instance', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 403,
      text: async () => 'Forbidden',
    })
    const request = new Request(
      'https://example.vtexcommercestable.com.br/api/test',
      { headers: { Authorization: 'Bearer request-secret' } }
    )

    await expect(fetchAPI(request)).rejects.toThrow(ForbiddenError)

    expect(error.mock.calls[0][0]).toBe(
      'https://example.vtexcommercestable.com.br/api/test'
    )
    expect(JSON.stringify(error.mock.calls[0])).not.toContain('secret')
  })

  it('logs the given log URL in place of the request URL', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      text: async () => 'user user-42 failed',
    })

    await expect(
      fetchAPI(
        'https://example.vtexcommercestable.com.br/api/users/user-42/granted',
        { method: 'GET' },
        {
          logUrl:
            'https://example.vtexcommercestable.com.br/api/users/[redacted]/granted',
        }
      )
    ).rejects.toThrow()

    // The request still goes to the real URL.
    expect(mockFetch.mock.calls[0][0]).toBe(
      'https://example.vtexcommercestable.com.br/api/users/user-42/granted'
    )
    expect(error.mock.calls[0][0]).toBe(
      'https://example.vtexcommercestable.com.br/api/users/[redacted]/granted'
    )
    expect(JSON.stringify(error.mock.calls[0])).not.toContain('user-42')
  })

  it('does not log credential headers from the failed response', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 403,
      statusText: 'Forbidden',
      headers: new Headers({
        'content-type': 'text/plain',
        'set-cookie': 'VtexIdclientAutCookie_store=response-secret',
      }),
      text: async () => 'Forbidden',
    })

    await expect(
      fetchAPI('https://example.vtexcommercestable.com.br/api/test')
    ).rejects.toThrow(ForbiddenError)

    const [, , loggedResponse] = error.mock.calls[0]
    expect(loggedResponse).toEqual({
      status: 403,
      statusText: 'Forbidden',
      headers: {
        'content-type': 'text/plain',
        'set-cookie': '[redacted]',
      },
    })
    expect(JSON.stringify(error.mock.calls[0])).not.toContain('secret')
  })
})
