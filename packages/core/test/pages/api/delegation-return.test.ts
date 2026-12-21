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

import handler from '../../../src/pages/api/fs/delegation-return'

const ORDER_FORM_COOKIES =
  'checkout.vtex.com=__ofid=abc123; CheckoutOrderFormOwnership=owner-1'
const AUTH_COOKIE = 'VtexIdclientAutCookie_test-store=impersonated-token'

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
    body: undefined,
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

describe('/api/fs/delegation-return', () => {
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

  it('rejects a cross-origin request', async () => {
    const { req, res } = createReqRes({
      headers: { origin: 'https://evil.example.com' },
    })
    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(403)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('relays to Identity with the cookie and no redirect following', async () => {
    fetchMock.mockResolvedValue(
      okResponse({ accessToken: 'delegate-token', expiresIn: 3600 })
    )
    const { req, res } = createReqRes()
    await handler(req, res)

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe(
      'https://test-store.myvtex.com/api/authenticator/v1/storefront/token/delegation/return?an=test-store'
    )
    expect(init.method).toBe('POST')
    expect(init.redirect).toBe('error')
    expect(init.body).toBeUndefined()
    expect(init.headers['Content-Type']).toBe('application/json')
    expect(init.headers.cookie).toContain(AUTH_COOKIE)
  })

  it('swaps the auth cookie and expires the orderForm in one batch', async () => {
    fetchMock.mockResolvedValue(
      okResponse({ accessToken: 'delegate-token', expiresIn: 3600 })
    )
    const { req, res } = createReqRes()
    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.json).toHaveBeenCalledWith({ success: true })

    const cookies = res.setHeader.mock.calls[0][1] as string[]
    expect(res.setHeader.mock.calls[0][0]).toBe('Set-Cookie')
    expect(
      cookies.some((c) =>
        c.startsWith('VtexIdclientAutCookie_test-store=delegate-token')
      )
    ).toBe(true)
    expect(cookies.some((c) => c.startsWith('checkout.vtex.com=;'))).toBe(true)
  })

  it('relays an upstream vid_rt re-scoped to the storefront host', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ accessToken: 'delegate-token', expiresIn: 3600 }),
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
      okResponse({ accessToken: 'delegate-token', expiresIn: 3600 })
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

  it('fails closed when no access token comes back', async () => {
    fetchMock.mockResolvedValue(okResponse({ expiresIn: 3600 }))
    const { req, res } = createReqRes()
    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(502)
    expect(res.setHeader).not.toHaveBeenCalled()
  })

  it('answers 504 on timeout and 502 on other network errors', async () => {
    const timeout = Object.assign(new Error('t'), { name: 'TimeoutError' })
    fetchMock.mockRejectedValueOnce(timeout)
    const first = createReqRes()
    await handler(first.req, first.res)
    expect(first.res.status).toHaveBeenCalledWith(504)

    fetchMock.mockRejectedValueOnce(new Error('boom'))
    const second = createReqRes()
    await handler(second.req, second.res)
    expect(second.res.status).toHaveBeenCalledWith(502)
    expect(second.res.setHeader).not.toHaveBeenCalled()
  })

  it('does not log credentials on failure', async () => {
    fetchMock.mockRejectedValue(new Error(`leak ${AUTH_COOKIE}`))
    const { req, res } = createReqRes()
    await handler(req, res)

    const logged = JSON.stringify((console.error as Mock).mock.calls)
    expect(logged).not.toContain('impersonated-token')
  })
})
