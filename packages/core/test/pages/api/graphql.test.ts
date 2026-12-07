import {
  BadRequestError,
  FastStoreError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '@faststore/api'
import { GraphQLError } from 'graphql'
import type { NextApiRequest, NextApiResponse } from 'next'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import discoveryConfig from '../../../discovery.config'
import handler from '../../../src/pages/api/graphql'
import { execute } from '../../../src/server'
import { shouldForceRefreshTokenForValidateSession } from '../../../src/utils/validateSessionRefreshToken'

vi.mock('../../../src/server', () => ({
  execute: vi.fn(),
}))

vi.mock('../../../src/utils/validateSessionRefreshToken', () => ({
  shouldForceRefreshTokenForValidateSession: vi.fn(),
}))

const mockedExecute = vi.mocked(execute)
const mockedShouldForceRefreshToken = vi.mocked(
  shouldForceRefreshTokenForValidateSession
)

const createResponse = ({ headersSent = false } = {}) => {
  const res = {
    status: vi.fn().mockReturnThis(),
    setHeader: vi.fn().mockReturnThis(),
    send: vi.fn().mockReturnThis(),
    end: vi.fn().mockReturnThis(),
    headersSent,
  }

  return res as unknown as NextApiResponse & typeof res
}

const createRequest = (
  operationName = 'ClientShippingSimulationQuery',
  method = 'GET'
) =>
  ({
    method,
    url: '/api/graphql',
    headers: { host: 'localhost:3000' },
    query: {
      operationName,
      operationHash: 'hash',
      variables: '{}',
    },
  }) as unknown as NextApiRequest

const mockExecuteWithErrors = (errors: unknown[]) => {
  mockedExecute.mockResolvedValue({
    data: null,
    errors,
    extensions: { cookies: new Map(), cacheControl: undefined },
  } as never)
}

// Reproduces what `useMaskedErrors` produces: a GraphQLError whose
// `originalError` is the FastStoreError thrown by a resolver/`fetchAPI`.
const maskedError = (original: FastStoreError) =>
  new GraphQLError(original.message, { originalError: original })

describe('/api/graphql error status propagation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('propagates the upstream 400 from a wrapped BadRequestError instead of 500', async () => {
    mockExecuteWithErrors([
      maskedError(new BadRequestError('O campo CEP (88) é inválido')),
    ])

    const res = createResponse()
    await handler(createRequest(), res)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.end).not.toHaveBeenCalled()
  })

  it.each([
    ['UnauthorizedError', () => new UnauthorizedError('nope'), 401],
    ['ForbiddenError', () => new ForbiddenError('nope'), 403],
    ['NotFoundError', () => new NotFoundError('nope'), 404],
  ])('propagates %s status', async (_name, makeError, expectedStatus) => {
    mockExecuteWithErrors([maskedError(makeError())])

    const res = createResponse()
    await handler(createRequest(), res)

    expect(res.status).toHaveBeenCalledWith(expectedStatus)
  })

  it('propagates an unmapped upstream status (UnknownError 429)', async () => {
    mockExecuteWithErrors([
      maskedError(
        new FastStoreError({ status: 429, type: 'UnknownError' }, 'slow down')
      ),
    ])

    const res = createResponse()
    await handler(createRequest(), res)

    expect(res.status).toHaveBeenCalledWith(429)
  })

  it('recovers status when the error itself is a FastStoreError (not wrapped)', async () => {
    mockExecuteWithErrors([new BadRequestError('bad input')])

    const res = createResponse()
    await handler(createRequest(), res)

    expect(res.status).toHaveBeenCalledWith(400)
  })

  it('falls back to a body-less 500 for non-FastStore errors', async () => {
    mockExecuteWithErrors([new GraphQLError('Sorry, something went wrong.')])

    const res = createResponse()
    await handler(createRequest(), res)

    expect(res.status).toHaveBeenCalledWith(500)
    expect(res.end).toHaveBeenCalled()
    expect(res.send).not.toHaveBeenCalled()
    expect(res.setHeader).toHaveBeenCalledWith('cache-control', 'no-store')
  })

  it('exposes type, status and message in the body outside production', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    mockExecuteWithErrors([maskedError(new BadRequestError('invalid CEP'))])

    const res = createResponse()
    await handler(createRequest(), res)

    const body = JSON.parse(
      (res.send as ReturnType<typeof vi.fn>).mock.calls[0][0]
    )
    expect(body.errors[0]).toEqual({
      extensions: { type: 'BadRequestError', status: 400 },
      message: 'invalid CEP',
    })
  })

  it('omits the free-text message from the body in production', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    mockExecuteWithErrors([maskedError(new BadRequestError('invalid CEP'))])

    const res = createResponse()
    await handler(createRequest(), res)

    const body = JSON.parse(
      (res.send as ReturnType<typeof vi.fn>).mock.calls[0][0]
    )
    expect(body.errors[0]).toEqual({
      extensions: { type: 'BadRequestError', status: 400 },
    })
    expect(body.errors[0].message).toBeUndefined()
  })

  it('uses the first recoverable FastStoreError when several errors exist', async () => {
    mockExecuteWithErrors([
      new GraphQLError('plain error'),
      maskedError(new NotFoundError('missing')),
      maskedError(new BadRequestError('bad')),
    ])

    const res = createResponse()
    await handler(createRequest(), res)

    expect(res.status).toHaveBeenCalledWith(404)
  })

  it('sets cache-control: no-store on error responses so a bare 404/410 is not cached by intermediaries', async () => {
    mockExecuteWithErrors([maskedError(new NotFoundError('missing'))])

    const res = createResponse()
    await handler(createRequest(), res)

    expect(res.setHeader).toHaveBeenCalledWith('cache-control', 'no-store')
  })
})

describe('/api/graphql request handling', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it.each(['PUT', 'DELETE', 'PATCH', 'OPTIONS'])(
    'rejects %s with 405 without reaching the GraphQL layer',
    async (method) => {
      const res = createResponse()
      await handler(createRequest(undefined, method), res)

      expect(res.status).toHaveBeenCalledWith(405)
      expect(mockedExecute).not.toHaveBeenCalled()
    }
  )

  it.each([
    ['BadRequestError', () => new BadRequestError('malformed'), 400],
    ['UnauthorizedError', () => new UnauthorizedError('expired'), 401],
    ['an unexpected failure', () => new Error('socket hang up'), 500],
  ])(
    'maps %s thrown by execute to its status',
    async (_name, makeError, status) => {
      mockedExecute.mockRejectedValue(makeError())

      const res = createResponse()
      await handler(createRequest(), res)

      expect(res.status).toHaveBeenCalledWith(status)
      expect(res.end).toHaveBeenCalled()
      expect(res.setHeader).toHaveBeenCalledWith('cache-control', 'no-store')
    }
  )

  it('skips the cache-control header when headers were already sent', async () => {
    mockedExecute.mockRejectedValue(new Error('boom after flush'))

    const res = createResponse({ headersSent: true })
    await handler(createRequest(), res)

    expect(res.setHeader).not.toHaveBeenCalledWith(
      'cache-control',
      expect.anything()
    )
    expect(res.status).toHaveBeenCalledWith(500)
    expect(res.end).toHaveBeenCalled()
  })
})

describe('/api/graphql ValidateSession refresh-token bypass', () => {
  const originalRefreshToken = discoveryConfig.experimental.refreshToken

  const createValidateSessionRequest = (
    host: string,
    extraHeaders: Record<string, string> = {}
  ) =>
    ({
      method: 'GET',
      url: '/api/graphql',
      headers: { host, ...extraHeaders },
      query: {
        operationName: 'ValidateSession',
        operationHash: 'hash',
        variables: JSON.stringify({ session: {} }),
      },
    }) as unknown as NextApiRequest

  beforeEach(() => {
    vi.clearAllMocks()
    discoveryConfig.experimental.refreshToken = true
    mockedShouldForceRefreshToken.mockReturnValue(true)
    mockedExecute.mockResolvedValue({
      data: { validateSession: null },
      errors: undefined,
      extensions: { cookies: new Map(), cacheControl: undefined },
    } as never)
  })

  afterEach(() => {
    discoveryConfig.experimental.refreshToken = originalRefreshToken
  })

  it.each([
    'localhost:3000',
    '127.0.0.1:3000',
    'brandless-abc123.preview.vtex.app',
  ])('does not force a 401 on %s', async (host) => {
    const res = createResponse()
    await handler(createValidateSessionRequest(host), res)

    expect(mockedShouldForceRefreshToken).not.toHaveBeenCalled()
    expect(res.status).not.toHaveBeenCalledWith(401)
    expect(mockedExecute).toHaveBeenCalled()
  })

  it('does not force a 401 on a preview behind the ingress', async () => {
    const res = createResponse()
    await handler(
      createValidateSessionRequest('faststore-internal:3000', {
        'x-forwarded-host': 'brandless-abc123.preview.vtex.app',
      }),
      res
    )

    expect(mockedShouldForceRefreshToken).not.toHaveBeenCalled()
    expect(res.status).not.toHaveBeenCalledWith(401)
    expect(mockedExecute).toHaveBeenCalled()
  })

  it.each(['brandless.vtex.app', 'brandless.fast.store'])(
    'forces a 401 on the production host %s',
    async (host) => {
      const res = createResponse()
      await handler(createValidateSessionRequest(host), res)

      expect(res.status).toHaveBeenCalledWith(401)
      expect(mockedExecute).not.toHaveBeenCalled()
    }
  )
})

describe('/api/graphql success cache-control', () => {
  const originalGraphqlCacheControl =
    discoveryConfig.experimental.graphqlCacheControl

  const mockExecuteWithCacheControl = (cacheControl?: unknown) => {
    mockedExecute.mockResolvedValue({
      data: {},
      errors: undefined,
      extensions: { cookies: new Map(), cacheControl },
    } as never)
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    discoveryConfig.experimental.graphqlCacheControl =
      originalGraphqlCacheControl
  })

  it('uses the cache-control collected while executing the operation', async () => {
    mockExecuteWithCacheControl({ scope: 'public', sMaxAge: 120 })

    const res = createResponse()
    await handler(createRequest(), res)

    expect(res.setHeader).toHaveBeenCalledWith(
      'cache-control',
      'public, s-maxage=120, stale-while-revalidate=0'
    )
  })

  it('makes collected cache-control private when there is an auth cookie', async () => {
    mockExecuteWithCacheControl({ scope: 'public', sMaxAge: 120 })

    const req = createRequest()
    req.headers.cookie = 'VtexIdclientAutCookie_store=jwt'
    const res = createResponse()
    await handler(req, res)

    expect(res.setHeader).toHaveBeenCalledWith(
      'cache-control',
      'private, s-maxage=120, stale-while-revalidate=0'
    )
  })

  it('falls back to the default max-age for GET queries without collected cache-control', async () => {
    discoveryConfig.experimental.graphqlCacheControl = {
      maxAge: 0,
      staleWhileRevalidate: 0,
    }
    mockExecuteWithCacheControl()

    const res = createResponse()
    await handler(createRequest(), res)

    expect(res.setHeader).toHaveBeenCalledWith(
      'cache-control',
      'public, s-maxage=300, stale-while-revalidate=3600'
    )
  })

  it('uses the configured max-age and stale-while-revalidate for GET queries', async () => {
    discoveryConfig.experimental.graphqlCacheControl = {
      maxAge: 60,
      staleWhileRevalidate: 30,
    }
    mockExecuteWithCacheControl()

    const req = createRequest()
    req.headers.cookie = 'VtexIdclientAutCookie_store=jwt'
    const res = createResponse()
    await handler(req, res)

    expect(res.setHeader).toHaveBeenCalledWith(
      'cache-control',
      'private, s-maxage=60, stale-while-revalidate=30'
    )
  })

  it('does not cache operations that are not GET queries', async () => {
    mockExecuteWithCacheControl()

    const res = createResponse()
    await handler(createRequest('SubscribeToNewsletter'), res)

    expect(res.setHeader).toHaveBeenCalledWith(
      'cache-control',
      'no-cache, no-store'
    )
  })
})

describe('/api/graphql cache-control for a located segment without v', () => {
  const originalDeliveryPromiseEnabled = discoveryConfig.deliveryPromise.enabled

  const segmentCookie = (facets: string) =>
    `vtex_segment=${Buffer.from(
      JSON.stringify({ channel: '1', facets })
    ).toString('base64')}`

  const mockExecuteWithCacheControl = (cacheControl?: unknown) => {
    mockedExecute.mockResolvedValue({
      data: {},
      errors: undefined,
      extensions: { cookies: new Map(), cacheControl },
    } as never)
  }

  const cacheControlHeader = (res: ReturnType<typeof createResponse>) =>
    res.setHeader.mock.calls.find(([name]) => name === 'cache-control')?.[1]

  beforeEach(() => {
    vi.clearAllMocks()
    discoveryConfig.deliveryPromise.enabled = true
    mockExecuteWithCacheControl()
  })

  afterEach(() => {
    discoveryConfig.deliveryPromise.enabled = originalDeliveryPromiseEnabled
  })

  it('answers private when the segment has a zip-code and the URL has no v', async () => {
    const req = createRequest()
    req.headers.cookie = segmentCookie('zip-code=01001-000;country=BRA;')
    const res = createResponse()
    await handler(req, res)

    expect(cacheControlHeader(res)).toMatch(/^private, s-maxage=/)
  })

  it('makes the collected cache-control private in the same case', async () => {
    mockExecuteWithCacheControl({ scope: 'public', sMaxAge: 120 })

    const req = createRequest()
    req.headers.cookie = segmentCookie('zip-code=01001-000;country=BRA;')
    const res = createResponse()
    await handler(req, res)

    expect(cacheControlHeader(res)).toBe(
      'private, s-maxage=120, stale-while-revalidate=0'
    )
  })

  it('stays public when the URL carries v', async () => {
    const req = createRequest()
    req.query.v = 'k1'
    req.headers.cookie = segmentCookie('zip-code=01001-000;country=BRA;')
    const res = createResponse()
    await handler(req, res)

    expect(cacheControlHeader(res)).toMatch(/^public, s-maxage=/)
  })

  it('treats an empty v as no v', async () => {
    const req = createRequest()
    req.query.v = ''
    req.headers.cookie = segmentCookie('zip-code=01001-000;country=BRA;')
    const res = createResponse()
    await handler(req, res)

    expect(cacheControlHeader(res)).toMatch(/^private, s-maxage=/)
  })

  it('leaves POST requests alone, which the CDN does not cache', async () => {
    mockExecuteWithCacheControl({ scope: 'public', sMaxAge: 120 })

    const req = {
      ...createRequest(),
      method: 'POST',
      body: {
        operationName: 'ClientShippingSimulationQuery',
        operationHash: 'hash',
        variables: {},
      },
      headers: {
        host: 'localhost:3000',
        cookie: segmentCookie('zip-code=01001-000;country=BRA;'),
      },
    } as unknown as NextApiRequest
    const res = createResponse()
    await handler(req, res)

    expect(cacheControlHeader(res)).toBe(
      'public, s-maxage=120, stale-while-revalidate=0'
    )
  })

  it.each([
    ['has no zip-code', segmentCookie('country=BRA;')],
    ['has an empty zip-code', segmentCookie('zip-code=;country=BRA;')],
    ['does not decode', 'vtex_segment=not-a-segment'],
    ['is missing', 'other=1'],
  ])('stays public when the segment %s', async (_case, cookie) => {
    const req = createRequest()
    req.headers.cookie = cookie
    const res = createResponse()
    await handler(req, res)

    expect(cacheControlHeader(res)).toMatch(/^public, s-maxage=/)
  })

  it('stays public on a store without Delivery Promise', async () => {
    discoveryConfig.deliveryPromise.enabled = false

    const req = createRequest()
    req.headers.cookie = segmentCookie('zip-code=01001-000;country=BRA;')
    const res = createResponse()
    await handler(req, res)

    expect(cacheControlHeader(res)).toMatch(/^public, s-maxage=/)
  })
})
