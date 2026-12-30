import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { name, version } from '../../../package.json'
import { ResolverTrace } from '../../../src/observability/telemetry'
import { FastStoreError } from '../../../src/platforms/errors'
import { fetchAPI } from '../../../src/platforms/vtex/clients/fetch'

const mockFetch = vi.hoisted(() => vi.fn())

vi.mock('isomorphic-unfetch', () => ({
  default: (...args: unknown[]) => mockFetch(...args),
}))

const otel = vi.hoisted(() => {
  const span = {
    end: vi.fn(),
    setStatus: vi.fn(),
    recordException: vi.fn(),
  }
  const startSpan = vi.fn(() => span)

  return {
    span,
    startSpan,
    log: vi.fn(),
    getTracer: vi.fn(() => ({ startSpan })),
    setSpan: vi.fn((context: unknown, activeSpan: unknown) => ({
      context,
      activeSpan,
    })),
    active: vi.fn(() => 'root-context'),
    with: vi.fn((_context: unknown, fn: () => unknown) => fn()),
  }
})

vi.mock('@faststore/diagnostics', () => ({
  logger: () => otel.log,
  OTELAPI: {
    SpanKind: { INTERNAL: 'INTERNAL' },
    SpanStatusCode: { ERROR: 'ERROR' },
    trace: {
      getTracer: otel.getTracer,
      setSpan: otel.setSpan,
    },
    context: {
      active: otel.active,
      with: otel.with,
    },
  },
}))

const makeContext = (OTEL_ENABLED: boolean) => ({
  OTEL_ENABLED,
  account: 'faststoretest',
  discoveryConfig: {},
})

const resolverInfo = {
  parentType: { name: 'StoreProduct' },
  fieldName: 'offers',
}

let consoleError: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  vi.clearAllMocks()
  consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  consoleError.mockRestore()
})

describe('ResolverTrace when telemetry is disabled', () => {
  it('calls the resolver directly, forwarding every argument', () => {
    const resolver = vi.fn(() => 'result')
    const context = makeContext(false)

    const traced = ResolverTrace(resolver, 'Query(product)')

    expect(traced('source', { id: '1' }, context, resolverInfo)).toBe('result')
    expect(resolver).toHaveBeenCalledWith(
      'source',
      { id: '1' },
      context,
      resolverInfo
    )
    expect(otel.startSpan).not.toHaveBeenCalled()
  })

  it('calls the resolver directly when there is no graphql context', () => {
    const resolver = vi.fn(() => 'result')

    const traced = ResolverTrace(resolver, 'Query(product)')

    expect(traced('source', {}, undefined as never, resolverInfo)).toBe(
      'result'
    )
    expect(otel.startSpan).not.toHaveBeenCalled()
  })
})

describe('ResolverTrace when telemetry is enabled', () => {
  it('opens a span carrying the resolver and package metadata', () => {
    const traced = ResolverTrace(() => 'result', 'Query(product)')

    traced('source', {}, makeContext(true), resolverInfo)

    expect(otel.startSpan).toHaveBeenCalledWith('Query(product)', {
      kind: 'INTERNAL',
      attributes: {
        timestamp: expect.any(Number),
        '@faststore_version': version,
        '@faststore_package_name': name,
        '@faststore_account_name': 'faststoretest',
        '@faststore_environment': process.env.NODE_ENV,
        '@faststore_resolver_parent_type': 'StoreProduct',
        '@faststore_resolver_field_name': 'offers',
      },
    })
  })

  it('falls back to a placeholder name when the resolver is unnamed', () => {
    const traced = ResolverTrace(() => 'result')

    traced('source', {}, makeContext(true), undefined)

    expect(otel.startSpan).toHaveBeenCalledWith(
      'Unknown Graphql Resolver',
      expect.objectContaining({
        attributes: expect.objectContaining({
          '@faststore_resolver_parent_type': undefined,
          '@faststore_resolver_field_name': undefined,
        }),
      })
    )
  })

  it('runs a synchronous resolver inside the span context and ends the span', () => {
    const resolver = vi.fn(() => 'result')

    const traced = ResolverTrace(resolver, 'Query(product)')

    expect(traced('source', {}, makeContext(true), resolverInfo)).toBe('result')
    expect(otel.setSpan).toHaveBeenCalledWith('root-context', otel.span)
    expect(otel.with).toHaveBeenCalledWith(
      { context: 'root-context', activeSpan: otel.span },
      expect.any(Function)
    )
    expect(otel.span.end).toHaveBeenCalledTimes(1)
  })

  it('keeps the span open until an async resolver settles', async () => {
    const traced = ResolverTrace(
      () => Promise.resolve('result'),
      'Query(product)'
    )

    const pending = traced('source', {}, makeContext(true), resolverInfo)
    expect(otel.span.end).not.toHaveBeenCalled()

    await expect(pending).resolves.toBe('result')
    expect(otel.span.end).toHaveBeenCalledTimes(1)
    expect(otel.span.setStatus).not.toHaveBeenCalled()
  })

  it('records and rethrows a rejected async resolver', async () => {
    const error = new Error('upstream is down')
    const traced = ResolverTrace(() => Promise.reject(error), 'Query(product)')

    await expect(
      traced('source', {}, makeContext(true), resolverInfo)
    ).rejects.toThrow(error)

    const summary = { name: 'Error', stack: expect.any(String) }

    expect(otel.span.setStatus).toHaveBeenCalledWith({ code: 'ERROR' })
    expect(otel.span.recordException).toHaveBeenCalledWith({
      name: 'Error',
      message: 'Error',
      stack: expect.any(String),
    })
    expect(otel.span.end).toHaveBeenCalledTimes(1)
    expect(consoleError).toHaveBeenCalledWith(
      'Error at resolver: Query(product): \n %o',
      summary
    )
    expect(otel.log).toHaveBeenCalledWith(
      'error',
      'Error at resolver: %s\n%o',
      'Query(product)',
      summary
    )
  })

  it('records and rethrows a synchronous resolver failure', () => {
    const error = new Error('boom')
    const traced = ResolverTrace(() => {
      throw error
    }, 'Query(product)')

    expect(() => traced('source', {}, makeContext(true), resolverInfo)).toThrow(
      error
    )

    expect(otel.span.setStatus).toHaveBeenCalledWith({ code: 'ERROR' })
    expect(otel.span.recordException).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Error' })
    )
    expect(otel.span.end).toHaveBeenCalledTimes(1)
  })
})

describe('ResolverTrace error redaction', () => {
  const SECRET = 'customer@example.com token=secret-jwt'
  const UPSTREAM_BODY = `{"error":{"message":"order of ${SECRET} failed"}}`

  const everythingRecorded = () =>
    JSON.stringify([
      consoleError.mock.calls,
      otel.log.mock.calls,
      otel.span.recordException.mock.calls,
      otel.span.setStatus.mock.calls,
    ])

  it('keeps an upstream body out of the logs and the span, and rethrows the original error', async () => {
    const error = new FastStoreError(
      { status: 502, type: 'UnknownError' },
      UPSTREAM_BODY
    )
    const traced = ResolverTrace(
      () => Promise.reject(error),
      'Query(listUserOrders)'
    )

    await expect(
      traced('source', {}, makeContext(true), resolverInfo)
    ).rejects.toBe(error)

    expect(error.message).toBe(UPSTREAM_BODY)
    expect(everythingRecorded()).not.toContain('secret-jwt')
    expect(everythingRecorded()).not.toContain('customer@example.com')

    const summary = {
      name: 'FastStoreError',
      type: 'UnknownError',
      status: 502,
      stack: expect.stringMatching(/^\s+at /),
    }
    expect(consoleError).toHaveBeenCalledWith(
      'Error at resolver: Query(listUserOrders): \n %o',
      summary
    )
    expect(otel.log).toHaveBeenCalledWith(
      'error',
      'Error at resolver: %s\n%o',
      'Query(listUserOrders)',
      summary
    )
    expect(otel.span.recordException).toHaveBeenCalledWith({
      name: 'FastStoreError',
      message: 'FastStoreError (502)',
      stack: expect.stringMatching(/^\s+at /),
    })
  })

  it('redacts the body of a real upstream 5xx going through fetchAPI', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 503,
      statusText: 'Service Unavailable',
      headers: new Headers({ 'content-type': 'application/json' }),
      text: async () => UPSTREAM_BODY,
    })
    const traced = ResolverTrace(
      () =>
        fetchAPI('https://store.vtexcommercestable.com.br/api/oms/user/orders'),
      'Query(listUserOrders)'
    )

    await expect(
      traced('source', {}, makeContext(true), resolverInfo)
    ).rejects.toMatchObject({ extensions: { status: 503 } })

    expect(everythingRecorded()).not.toContain('secret-jwt')
    expect(everythingRecorded()).not.toContain('customer@example.com')
    expect(otel.span.recordException).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'FastStoreError (503)' })
    )
  })

  it('keeps the code of an unreachable upstream but not its message', async () => {
    // node-fetch rejects with a `FetchError` that has a system `code` and no
    // `extensions`, and its message carries the request URL.
    const fetchError = Object.assign(
      new Error(
        `request to https://store.vtexcommercestable.com.br/api/oms/user/orders?clientEmail=${SECRET} failed, reason: connect ECONNREFUSED`
      ),
      { name: 'FetchError', code: 'ECONNREFUSED' }
    )
    mockFetch.mockRejectedValueOnce(fetchError)
    const traced = ResolverTrace(
      () =>
        fetchAPI('https://store.vtexcommercestable.com.br/api/oms/user/orders'),
      'Query(listUserOrders)'
    )

    await expect(
      traced('source', {}, makeContext(true), resolverInfo)
    ).rejects.toBe(fetchError)

    expect(everythingRecorded()).not.toContain('secret-jwt')
    expect(everythingRecorded()).not.toContain('customer@example.com')
    expect(consoleError).toHaveBeenCalledWith(
      'Error at resolver: Query(listUserOrders): \n %o',
      expect.objectContaining({ name: 'FetchError', code: 'ECONNREFUSED' })
    )
    expect(otel.span.recordException).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'FetchError',
        message: 'FetchError (ECONNREFUSED)',
        code: 'ECONNREFUSED',
      })
    )
  })

  it('keeps the code that native fetch puts on the error cause', async () => {
    // Node's native fetch rejects with `TypeError: fetch failed` and keeps the
    // system code on `cause`.
    const fetchError = Object.assign(new TypeError('fetch failed'), {
      cause: {
        code: 'ECONNREFUSED',
        message: `connect ECONNREFUSED for ${SECRET}`,
      },
    })
    mockFetch.mockRejectedValueOnce(fetchError)
    const traced = ResolverTrace(
      () =>
        fetchAPI('https://store.vtexcommercestable.com.br/api/oms/user/orders'),
      'Query(listUserOrders)'
    )

    await expect(
      traced('source', {}, makeContext(true), resolverInfo)
    ).rejects.toBe(fetchError)

    expect(everythingRecorded()).not.toContain('secret-jwt')
    expect(otel.span.recordException).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'TypeError',
        message: 'TypeError (ECONNREFUSED)',
        code: 'ECONNREFUSED',
      })
    )
  })

  it('drops a code that is not a system error code', async () => {
    const error = Object.assign(new Error('boom'), {
      code: `bad ${SECRET}`,
    })
    const traced = ResolverTrace(() => Promise.reject(error), 'Query(product)')

    await expect(
      traced('source', {}, makeContext(true), resolverInfo)
    ).rejects.toBe(error)

    expect(everythingRecorded()).not.toContain('secret-jwt')
    expect(otel.span.recordException).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Error', code: undefined })
    )
  })

  it('keeps a multi-line message out of the stack', async () => {
    const error = new Error(`first line\n${SECRET}\n    at fake (body.js:1:1)`)
    const traced = ResolverTrace(() => Promise.reject(error), 'Query(product)')

    await expect(
      traced('source', {}, makeContext(true), resolverInfo)
    ).rejects.toBe(error)

    expect(everythingRecorded()).not.toContain('secret-jwt')
    expect(everythingRecorded()).not.toContain('body.js')
  })

  it('records only the type of a thrown non-error value', () => {
    const traced = ResolverTrace(() => {
      throw UPSTREAM_BODY
    }, 'Query(product)')

    expect(() =>
      traced('source', {}, makeContext(true), resolverInfo)
    ).toThrow()

    expect(everythingRecorded()).not.toContain('secret-jwt')
    expect(consoleError).toHaveBeenCalledWith(
      'Error at resolver: Query(product): \n %o',
      { name: 'string' }
    )
  })
})
