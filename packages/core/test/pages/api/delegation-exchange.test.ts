import type { NextApiRequest, NextApiResponse } from 'next'
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type Mock,
} from 'vitest'

const mockConfig = vi.hoisted(() => ({
  default: {
    api: { storeId: 'test-store' },
    experimental: { refreshToken: true } as Record<string, unknown>,
  },
}))

vi.mock('discovery.config', () => ({ __esModule: true, ...mockConfig }))

import handler from '../../../src/pages/api/fs/delegation-exchange'

const ORDER_FORM_COOKIES =
  'checkout.vtex.com=__ofid=abc123; CheckoutOrderFormOwnership=owner-1'
const AUTH_COOKIE = 'VtexIdclientAutCookie_test-store=delegate-token'

function createReqRes(overrides: Partial<NextApiRequest> = {}) {
  const res = {
    status: vi.fn().mockImplementation(function (this: unknown) {
      return this
    }),
    json: vi.fn(),
    end: vi.fn(),
    setHeader: vi.fn(),
  } as unknown as NextApiResponse & {
    status: Mock
    json: Mock
    end: Mock
    setHeader: Mock
  }

  const req = {
    method: 'POST',
    body: { originalUserId: 'user-1', delegationId: 'delegation-1' },
    query: {},
    ...overrides,
    headers: {
      host: 'store.example.com',
      origin: 'https://store.example.com',
      'content-type': 'application/json',
      cookie: `${AUTH_COOKIE}; ${ORDER_FORM_COOKIES}`,
      ...overrides.headers,
    },
  } as unknown as NextApiRequest

  return { req, res }
}

const okResponse = (body: unknown) =>
  ({ ok: true, status: 200, json: async () => body }) as Response

describe('/api/fs/delegation-exchange', () => {
  const fetchMock = vi.fn()

  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('rejects methods other than POST', async () => {
    const { req, res } = createReqRes({ method: 'GET' })
    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(405)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects a non-JSON Content-Type', async () => {
    const { req, res } = createReqRes({
      headers: {
        host: 'store.example.com',
        origin: 'https://store.example.com',
        'content-type': 'application/x-www-form-urlencoded',
      },
    })
    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(403)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each([
    ['cross-origin', { origin: 'https://evil.example.com' }],
    ['missing origin', { origin: undefined }],
  ])('rejects a request with %s', async (_, headers) => {
    const { req, res } = createReqRes({ headers })
    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(403)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects when the session is already impersonating', async () => {
    const payload = Buffer.from(
      JSON.stringify({
        userId: 'original-1',
        unitId: 'unit-1',
        actorId: 'delegate-1',
      })
    ).toString('base64')
    const { req, res } = createReqRes({
      headers: {
        cookie: `VtexIdclientAutCookie_test-store=header.${payload}.signature`,
      },
    })
    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(409)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each([
    [{ delegationId: 'd' }],
    [{ originalUserId: 'u' }],
    [{ originalUserId: 1, delegationId: 'd' }],
    [undefined],
  ])('rejects an invalid body %j', async (body) => {
    const { req, res } = createReqRes({ body })
    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('relays the token exchange with the buyer cookie', async () => {
    fetchMock.mockResolvedValue(
      okResponse({ accessToken: 'obo', tokenType: 'Bearer', expiresIn: 604800 })
    )
    const { req, res } = createReqRes()
    await handler(req, res)

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe(
      'https://test-store.myvtex.com/api/authenticator/v1/storefront/token/delegation/exchange?an=test-store'
    )
    expect(init.redirect).toBe('error')
    expect(init.headers.cookie).toContain(AUTH_COOKIE)
    expect(JSON.parse(init.body)).toEqual({
      grant_type: 'urn:ietf:params:oauth:grant-type:token-exchange',
      originalUserId: 'user-1',
      delegationId: 'delegation-1',
    })
  })

  it('installs the impersonated cookie and expires the orderForm together', async () => {
    fetchMock.mockResolvedValue(
      okResponse({ accessToken: 'obo', tokenType: 'Bearer', expiresIn: 604800 })
    )
    const { req, res } = createReqRes()
    await handler(req, res)

    const cookies = res.setHeader.mock.calls[0][1] as string[]
    expect(
      cookies.some((c) => c.startsWith('VtexIdclientAutCookie_test-store=obo;'))
    ).toBe(true)
    expect(cookies.some((c) => c.includes('Max-Age=604800'))).toBe(true)
    expect(cookies.some((c) => c.startsWith('checkout.vtex.com=;'))).toBe(true)
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith({ success: true })
  })

  it('relays an upstream vid_rt re-scoped to the storefront host', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ accessToken: 'obo', expiresIn: 604800 }),
      headers: {
        getSetCookie: () => [
          'vid_rt=rt-1; domain=test-store.myvtex.com; path=/api/authenticator/v1/refreshtoken/webstore; secure; httponly',
        ],
      },
    } as unknown as Response)
    const { req, res } = createReqRes()
    await handler(req, res)

    const cookies = res.setHeader.mock.calls[0][1] as string[]
    expect(cookies.filter((cookie) => cookie.startsWith('vid_rt='))).toEqual([
      expect.stringMatching(/; Domain=store\.example\.com$/),
    ])
  })

  it('expires the stored vid_rt when Identity does not rotate it', async () => {
    fetchMock.mockResolvedValue(
      okResponse({ accessToken: 'obo', expiresIn: 604800 })
    )
    const { req, res } = createReqRes()
    await handler(req, res)

    const cookies = res.setHeader.mock.calls[0][1] as string[]
    const expired = cookies.filter((cookie) => cookie.startsWith('vid_rt=;'))

    expect(
      expired.some((cookie) =>
        cookie.includes('path=/api/authenticator/v1/refreshtoken/webstore')
      )
    ).toBe(true)
  })

  it.each([401, 403, 404, 500])(
    'relays upstream %i without cookies',
    async (status) => {
      fetchMock.mockResolvedValue({ ok: false, status } as Response)
      const { req, res } = createReqRes()
      await handler(req, res)

      expect(res.status).toHaveBeenCalledWith(status)
      expect(res.setHeader).not.toHaveBeenCalled()
    }
  )

  it('fails closed when no access token is returned', async () => {
    fetchMock.mockResolvedValue(okResponse({ tokenType: 'Bearer' }))
    const { req, res } = createReqRes()
    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(502)
    expect(res.setHeader).not.toHaveBeenCalled()
  })

  it('maps a timeout to 504', async () => {
    const error = new Error('timeout')
    error.name = 'TimeoutError'
    fetchMock.mockRejectedValue(error)
    const { req, res } = createReqRes()
    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(504)
    expect(res.setHeader).not.toHaveBeenCalled()
  })
})
