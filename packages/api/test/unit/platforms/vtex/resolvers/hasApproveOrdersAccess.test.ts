import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { OTELLogger } = vi.hoisted(() => ({ OTELLogger: vi.fn() }))

vi.mock(
  '../../../../../src/observability/telemetry',
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import('../../../../../src/observability/telemetry')
    >()),
    OTELLogger,
  })
)

import { UnauthorizedError } from '../../../../../src/platforms/errors'
import { Query } from '../../../../../src/platforms/vtex/resolvers/query'

const ACCOUNT = 'storeaccount'

/**
 * Minimal unsigned JWT carrying the claims the resolver reads. The resolver
 * only base64-decodes the payload, so the header/signature are placeholders.
 */
const makeJwt = (payload: Record<string, unknown>) =>
  `header.${Buffer.from(JSON.stringify(payload)).toString('base64')}.signature`

const makeContext = (
  jwtPayload: Record<string, unknown> | null,
  storageCookies: Array<[string, { value: string }]> = []
) => ({
  account: ACCOUNT,
  headers: {
    cookie: jwtPayload
      ? `VtexIdclientAutCookie_${ACCOUNT}=${makeJwt(jwtPayload)}`
      : '',
  },
  storage: { cookies: new Map(storageCookies) },
  clients: {
    commerce: {
      licenseManager: {
        isResourceGranted: vi.fn(),
      },
    },
  },
})

const resolve = (ctx: ReturnType<typeof makeContext>) =>
  Query.hasApproveOrdersAccess(null, undefined, ctx as any)

describe('hasApproveOrdersAccess', () => {
  let warn: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    OTELLogger.mockClear()
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    warn.mockRestore()
  })

  // The failure goes to OpenTelemetry and to stdout, with the same detail.
  const expectLogged = (detail: Record<string, unknown>) => {
    expect(OTELLogger).toHaveBeenCalledWith(
      'warn',
      '%s %o',
      expect.any(String),
      detail
    )
    expect(warn).toHaveBeenCalledWith(expect.any(String), detail)
  }

  it('asks License Manager for the ApproveOrders key and returns true when granted', async () => {
    const ctx = makeContext({ userId: 'user-1' })
    ctx.clients.commerce.licenseManager.isResourceGranted.mockResolvedValueOnce(
      true
    )

    const result = await resolve(ctx)

    expect(
      ctx.clients.commerce.licenseManager.isResourceGranted
    ).toHaveBeenCalledWith({
      userId: 'user-1',
      resourceKey: 'ApproveOrders',
      timeoutMs: 3000,
    })
    expect(result).toBe(true)
    expect(OTELLogger).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
  })

  it('returns false without logging when License Manager denies the key', async () => {
    const ctx = makeContext({ userId: 'user-1' })
    ctx.clients.commerce.licenseManager.isResourceGranted.mockResolvedValueOnce(
      false
    )

    const result = await resolve(ctx)

    expect(result).toBe(false)
    expect(OTELLogger).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
  })

  it('returns false without calling License Manager when there is no user', async () => {
    const ctx = makeContext(null)

    const result = await resolve(ctx)

    expect(
      ctx.clients.commerce.licenseManager.isResourceGranted
    ).not.toHaveBeenCalled()
    expect(result).toBe(false)
    expect(OTELLogger).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
  })

  it('looks up the user of the storage-updated auth token, the one the request authenticates as', async () => {
    const ctx = makeContext({ userId: 'original-user' }, [
      [
        `VtexIdclientAutCookie_${ACCOUNT}`,
        { value: makeJwt({ userId: 'refreshed-user' }) },
      ],
    ])
    ctx.clients.commerce.licenseManager.isResourceGranted.mockResolvedValueOnce(
      true
    )

    await resolve(ctx)

    expect(
      ctx.clients.commerce.licenseManager.isResourceGranted
    ).toHaveBeenCalledWith({
      userId: 'refreshed-user',
      resourceKey: 'ApproveOrders',
      timeoutMs: 3000,
    })
  })

  it('returns false without calling License Manager when the auth cookie is malformed', async () => {
    const ctx = makeContext(null)
    ctx.headers.cookie = `VtexIdclientAutCookie_${ACCOUNT}=not-a-jwt`

    const result = await resolve(ctx)

    expect(
      ctx.clients.commerce.licenseManager.isResourceGranted
    ).not.toHaveBeenCalled()
    expect(result).toBe(false)
    expect(OTELLogger).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
  })

  it('returns false and logs when the call hits its deadline', async () => {
    const ctx = makeContext({ userId: 'user-1' })
    ctx.clients.commerce.licenseManager.isResourceGranted.mockRejectedValueOnce(
      new DOMException(
        'The operation was aborted due to timeout',
        'TimeoutError'
      )
    )

    const result = await resolve(ctx)

    expect(result).toBe(false)
    expectLogged({
      kind: 'rejected',
    })
  })

  it('returns false and logs the kind and status when the call is rejected', async () => {
    const ctx = makeContext({ userId: 'user-1' })
    ctx.clients.commerce.licenseManager.isResourceGranted.mockRejectedValueOnce(
      new UnauthorizedError('license-manager unavailable')
    )

    const result = await resolve(ctx)

    expect(result).toBe(false)
    expect(OTELLogger).toHaveBeenCalledTimes(1)
    expect(warn).toHaveBeenCalledTimes(1)
    expectLogged({
      kind: 'rejected',
      status: 401,
    })
  })

  it('logs only the kind when a rejection carries no HTTP status', async () => {
    const ctx = makeContext({ userId: 'user-1' })
    ctx.clients.commerce.licenseManager.isResourceGranted.mockRejectedValueOnce(
      new Error('network down')
    )

    const result = await resolve(ctx)

    expect(result).toBe(false)
    expectLogged({
      kind: 'rejected',
    })
  })

  it('returns false and logs when the service answers with a non-boolean payload', async () => {
    const ctx = makeContext({ userId: 'user-1' })
    ctx.clients.commerce.licenseManager.isResourceGranted.mockResolvedValueOnce(
      { granted: true } as unknown as boolean
    )

    const result = await resolve(ctx)

    expect(result).toBe(false)
    expect(OTELLogger).toHaveBeenCalledTimes(1)
    expect(warn).toHaveBeenCalledTimes(1)
    expectLogged({
      kind: 'non_boolean',
    })
  })

  it('never logs the upstream message, token or user id of a rejection', async () => {
    const userId = 'secret-user-42'
    const token = makeJwt({ userId })
    const ctx = makeContext({ userId })
    ctx.clients.commerce.licenseManager.isResourceGranted.mockRejectedValueOnce(
      new UnauthorizedError(
        `invalid token ${token} for user ${userId}: VtexIdclientAutCookie_${ACCOUNT}=${token}`
      )
    )

    const result = await resolve(ctx)

    expect(result).toBe(false)
    expect(OTELLogger).toHaveBeenCalledTimes(1)
    expect(warn).toHaveBeenCalledTimes(1)

    const logged = JSON.stringify([OTELLogger.mock.calls, warn.mock.calls])

    expect(logged).not.toContain(token)
    expect(logged).not.toContain(userId)
    expect(logged).not.toContain('invalid token')
    expect(logged).not.toContain('VtexIdclientAutCookie')
  })
})
