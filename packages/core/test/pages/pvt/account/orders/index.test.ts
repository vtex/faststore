import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mockExecute = vi.hoisted(() => vi.fn())
const mockOTELLogger = vi.hoisted(() => vi.fn())
const mockGetIsB2BBuyer = vi.hoisted(() => vi.fn(() => true))
const mockGetB2BSessionClaims = vi.hoisted(() =>
  vi.fn(() => ({
    hasOrgAssociation: true,
    hasCustomerId: true,
    unitId: 'unit-1',
  }))
)
const mockLocalizeRedirectDestination = vi.hoisted(() =>
  vi.fn((destination: string) => destination)
)
const mockGetMyAccountRedirect = vi.hoisted(() =>
  vi.fn(() => ({ isFaststoreMyAccountEnabled: true, redirect: undefined }))
)

vi.mock('src/server', () => ({ execute: mockExecute }))
vi.mock('@faststore/diagnostics', () => ({ logger: () => mockOTELLogger }))
vi.mock('src/server/cms/global', () => ({
  injectGlobalSections: vi.fn(() => ({ sections: [], settings: {} })),
}))
vi.mock('src/server/cms/myAccountDefaultSections', () => ({
  extractAccountNavigationData: vi.fn(() => ({
    pageSections: [],
    navigationData: {},
  })),
}))
vi.mock('src/server/cms/fetchMyAccountPageContent', () => ({
  fetchMyAccountPageContent: vi.fn(async () => ({ sections: [] })),
}))
vi.mock('src/components/cms/GlobalSections', () => ({
  getGlobalSectionsData: vi.fn(() => [
    Promise.resolve(null),
    Promise.resolve(null),
    Promise.resolve(null),
  ]),
}))
vi.mock('src/sdk/account/getIsB2BBuyer', () => ({
  getIsB2BBuyer: mockGetIsB2BBuyer,
}))
vi.mock('src/sdk/account/getB2BSessionClaims', () => ({
  getB2BSessionClaims: mockGetB2BSessionClaims,
}))
vi.mock('src/utils/myAccountRedirect', () => ({
  getMyAccountRedirect: mockGetMyAccountRedirect,
}))
vi.mock('src/utils/localization/localizeRedirectDestination', () => ({
  localizeRedirectDestination: mockLocalizeRedirectDestination,
}))
vi.mock('src/utils/userOrderStatus', () => ({
  groupOrderStatusByLabel: () => ({ Invoiced: ['invoiced'] }),
}))

import { getServerSideProps } from 'src/pages/pvt/account/orders/index'

const ACCESS = 'ServerApproveOrdersAccessQuery'
const COUNT = 'ServerPendingApprovalsCountQuery'
const LIST = 'ServerListOrdersQuery'

// Values that must never reach a log line.
const SECRET_COOKIE = 'VtexIdclientAutCookie_store=secret-jwt-token'
const UPSTREAM_MESSAGE =
  'OMS said: user 5f19-user-id with token secret-jwt-token failed'

type Result = { data?: unknown; errors?: unknown[] }
type Handler = Result | Promise<Result> | (() => Result | Promise<Result>)

const ORDER = {
  orderId: 'order-1',
  orgUnit: { id: 'unit-2', name: null },
}

function listResult({
  list = [ORDER],
  total = 1,
  pages = 1,
  currentPage = 1,
}: {
  list?: unknown[]
  total?: number
  pages?: number
  currentPage?: number
} = {}): Result {
  return {
    data: {
      listUserOrders: {
        list,
        paging: { total, pages, currentPage, perPage: 25 },
      },
      accountProfile: { name: 'Jane Buyer' },
    },
  }
}

const accessResult = (granted: boolean): Result => ({
  data: { hasApproveOrdersAccess: granted },
})

const countResult = (total: number): Result => ({
  data: { listUserOrders: { paging: { total } } },
})

const operationName = (options: any): string =>
  options.operation.__meta__.operationName

const callsTo = (name: string) =>
  mockExecute.mock.calls.filter(([options]) => operationName(options) === name)

const calledOperations = () =>
  mockExecute.mock.calls.map(([options]) => operationName(options))

/** Routes each `execute` call to the handler of its operation. */
function mockOperations(handlers: Partial<Record<string, Handler>>) {
  mockExecute.mockImplementation(async (options: any) => {
    const name = operationName(options)
    const handler = handlers[name]

    if (handler === undefined) {
      throw new Error(`Unexpected operation ${name}`)
    }

    return typeof handler === 'function' ? handler() : handler
  })
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((res) => {
    resolve = res
  })

  return { promise, resolve }
}

function makeContext(query: Record<string, string | string[]> = {}) {
  return {
    req: { headers: { cookie: SECRET_COOKIE } },
    query,
    previewData: undefined,
    locale: undefined,
  } as any
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

function allLogOutput(...spies: Array<{ mock: { calls: unknown[][] } }>) {
  return JSON.stringify(spies.flatMap((spy) => spy.mock.calls))
}

let consoleWarn: ReturnType<typeof vi.spyOn>
let consoleError: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  mockExecute.mockReset()
  mockOTELLogger.mockReset()
  mockGetIsB2BBuyer.mockReturnValue(true)
  consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Orders page getServerSideProps', () => {
  describe('View state', () => {
    it('not entitled, no flag: All orders, no count', async () => {
      mockOperations({ [ACCESS]: accessResult(false), [LIST]: listResult() })

      const result: any = await getServerSideProps(
        makeContext({ status: 'Invoiced' })
      )
      const data = result.props.accountPageData

      expect(data.canViewAssignedToMe).toBe(false)
      expect(data.pendingApprovalsCount).toBeNull()
      expect(data.approvalListError).toBe(false)
      expect(data.filters.pendingMyApproval).toBe(false)
      expect(callsTo(COUNT)).toHaveLength(0)
      expect(callsTo(LIST)[0][0].variables).toMatchObject({
        status: ['invoiced'],
        pendingMyApproval: false,
      })
    })

    it('entitled, no flag: All orders with the filters, plus a separate unfiltered count', async () => {
      mockOperations({
        [ACCESS]: accessResult(true),
        [COUNT]: countResult(7),
        [LIST]: listResult({ total: 40 }),
      })

      const result: any = await getServerSideProps(
        makeContext({ status: 'Invoiced', text: 'chair' })
      )
      const data = result.props.accountPageData

      expect(data.canViewAssignedToMe).toBe(true)
      expect(data.pendingApprovalsCount).toBe(7)
      expect(data.filters.pendingMyApproval).toBe(false)
      expect(data.total).toBe(40)
      expect(callsTo(LIST)[0][0].variables).toMatchObject({
        status: ['invoiced'],
        text: 'chair',
        pendingMyApproval: false,
      })
    })

    it('not entitled, flag: All orders with the filters and the flag dropped, no count', async () => {
      mockOperations({ [ACCESS]: accessResult(false), [LIST]: listResult() })

      const result: any = await getServerSideProps(
        makeContext({ pendingMyApproval: 'true', text: 'chair' })
      )
      const data = result.props.accountPageData

      expect(data.canViewAssignedToMe).toBe(false)
      expect(data.pendingApprovalsCount).toBeNull()
      expect(data.filters.pendingMyApproval).toBe(false)
      expect(callsTo(COUNT)).toHaveLength(0)
      expect(callsTo(LIST)[0][0].variables).toMatchObject({
        text: 'chair',
        pendingMyApproval: false,
      })
    })

    it('entitled, flag, no filter: Assigned to me, and the count is the list total', async () => {
      mockOperations({
        [ACCESS]: accessResult(true),
        [LIST]: listResult({ total: 3 }),
      })

      const result: any = await getServerSideProps(
        makeContext({ pendingMyApproval: 'true' })
      )
      const data = result.props.accountPageData

      expect(data.canViewAssignedToMe).toBe(true)
      expect(data.pendingApprovalsCount).toBe(3)
      expect(data.filters.pendingMyApproval).toBe(true)
      expect(data.listOrders.list).toEqual([ORDER])
      expect(callsTo(COUNT)).toHaveLength(0)
      expect(callsTo(LIST)[0][0].variables).toMatchObject({
        pendingMyApproval: true,
      })
    })

    it('entitled, flag, filter active: Assigned to me with the filters, plus a separate unfiltered count', async () => {
      mockOperations({
        [ACCESS]: accessResult(true),
        [COUNT]: countResult(9),
        [LIST]: listResult({ total: 2 }),
      })

      const result: any = await getServerSideProps(
        makeContext({
          pendingMyApproval: 'true',
          status: 'Invoiced',
          dateInitial: '2026-01-01',
          dateFinal: '2026-12-31',
          text: 'chair',
        })
      )
      const data = result.props.accountPageData

      expect(data.canViewAssignedToMe).toBe(true)
      expect(data.pendingApprovalsCount).toBe(9)
      expect(data.total).toBe(2)
      expect(data.filters.pendingMyApproval).toBe(true)
      expect(callsTo(LIST)[0][0].variables).toMatchObject({
        status: ['invoiced'],
        dateInitial: '2026-01-01',
        dateFinal: '2026-12-31',
        text: 'chair',
        pendingMyApproval: true,
      })
    })

    it('not a B2B buyer: drops the flag and never checks the permission', async () => {
      mockGetIsB2BBuyer.mockReturnValue(false)
      mockOperations({ [LIST]: listResult() })

      const result: any = await getServerSideProps(
        makeContext({ pendingMyApproval: 'true' })
      )
      const data = result.props.accountPageData

      expect(calledOperations()).toEqual([LIST])
      expect(callsTo(LIST)[0][0].variables.pendingMyApproval).toBe(false)
      expect(data.canViewAssignedToMe).toBe(false)
      expect(data.pendingApprovalsCount).toBeNull()
      expect(data.filters.pendingMyApproval).toBe(false)
    })

    it('treats a failed permission check as not entitled', async () => {
      mockOperations({
        [ACCESS]: { data: null, errors: [{ extensions: { status: 500 } }] },
        [LIST]: listResult(),
      })

      const result: any = await getServerSideProps(
        makeContext({ pendingMyApproval: 'true' })
      )

      expect(callsTo(LIST)[0][0].variables.pendingMyApproval).toBe(false)
      expect(result.props.accountPageData.canViewAssignedToMe).toBe(false)
      expect(result.props.accountPageData.filters.pendingMyApproval).toBe(false)
    })

    it('logs a permission check that fails before the resolver runs', async () => {
      mockOperations({
        [ACCESS]: {
          data: null,
          errors: [{ message: UPSTREAM_MESSAGE, extensions: { status: 401 } }],
        },
        [LIST]: listResult(),
      })

      const result: any = await getServerSideProps(
        makeContext({ pendingMyApproval: 'true' })
      )

      const detail = {
        operation: 'hasApproveOrdersAccess',
        kind: 'graphql_error',
        status: 401,
      }
      expect(result.props.accountPageData.canViewAssignedToMe).toBe(false)
      expect(consoleWarn).toHaveBeenCalledWith(expect.any(String), detail)
      expect(mockOTELLogger).toHaveBeenCalledWith(
        'warn',
        expect.any(String),
        expect.any(String),
        detail
      )
      expect(allLogOutput(consoleWarn, mockOTELLogger)).not.toContain(
        UPSTREAM_MESSAGE
      )
    })

    it('fails closed and logs when the permission check throws', async () => {
      mockOperations({
        [ACCESS]: () => {
          throw new Error(UPSTREAM_MESSAGE)
        },
        [LIST]: listResult(),
      })

      const result: any = await getServerSideProps(makeContext())

      expect(result.redirect).toBeUndefined()
      expect(result.props.accountPageData.canViewAssignedToMe).toBe(false)
      expect(consoleWarn).toHaveBeenCalledWith(expect.any(String), {
        operation: 'hasApproveOrdersAccess',
        kind: 'exception',
      })
      expect(allLogOutput(consoleWarn, mockOTELLogger)).not.toContain(
        UPSTREAM_MESSAGE
      )
    })

    it('exposes the user org unit from the session token', async () => {
      mockOperations({ [ACCESS]: accessResult(false), [LIST]: listResult() })

      const result: any = await getServerSideProps(makeContext())

      expect(result.props.accountPageData.userUnitId).toBe('unit-1')
    })
  })

  describe('call order', () => {
    it('with the flag, waits for the permission before loading the list', async () => {
      const access = deferred<Result>()
      mockOperations({
        [ACCESS]: () => access.promise,
        [LIST]: listResult(),
      })

      const pending = getServerSideProps(
        makeContext({ pendingMyApproval: 'true' })
      )
      await flush()

      expect(calledOperations()).toEqual([ACCESS])

      access.resolve(accessResult(true))
      await pending

      expect(calledOperations()).toEqual([ACCESS, LIST])
    })

    it('with the flag and a filter, runs the count alongside the list after the permission', async () => {
      mockOperations({
        [ACCESS]: accessResult(true),
        [COUNT]: countResult(1),
        [LIST]: listResult(),
      })

      await getServerSideProps(
        makeContext({ pendingMyApproval: 'true', text: 'chair' })
      )

      const operations = calledOperations()
      expect(operations[0]).toBe(ACCESS)
      expect(operations.slice(1).sort()).toEqual([COUNT, LIST].sort())
    })

    it('without the flag, starts the list without waiting for the permission, then counts when granted', async () => {
      const access = deferred<Result>()
      mockOperations({
        [ACCESS]: () => access.promise,
        [COUNT]: countResult(4),
        [LIST]: listResult(),
      })

      const pending = getServerSideProps(makeContext())
      await flush()

      expect(calledOperations().sort()).toEqual([ACCESS, LIST].sort())

      access.resolve(accessResult(true))
      const result: any = await pending

      expect(calledOperations()).toHaveLength(3)
      expect(calledOperations()[2]).toBe(COUNT)
      expect(result.props.accountPageData.pendingApprovalsCount).toBe(4)
    })

    it('never sends the search, status or date filters with the count', async () => {
      mockOperations({
        [ACCESS]: accessResult(true),
        [COUNT]: countResult(1),
        [LIST]: listResult(),
      })

      await getServerSideProps(
        makeContext({
          pendingMyApproval: 'true',
          status: 'Invoiced',
          dateInitial: '2026-01-01',
          dateFinal: '2026-12-31',
          text: 'chair',
        })
      )

      const [countCall] = callsTo(COUNT)
      expect(countCall[0].variables).toEqual({})
    })
  })

  describe('count failure', () => {
    it('logs the failure kind and status to console.warn and the diagnostics logger, then sets the count to null', async () => {
      mockOperations({
        [ACCESS]: accessResult(true),
        [COUNT]: {
          data: null,
          errors: [{ message: UPSTREAM_MESSAGE, extensions: { status: 503 } }],
        },
        [LIST]: listResult(),
      })

      const result: any = await getServerSideProps(makeContext())
      const data = result.props.accountPageData

      expect(data.canViewAssignedToMe).toBe(true)
      expect(data.pendingApprovalsCount).toBeNull()
      expect(result.redirect).toBeUndefined()

      const detail = {
        operation: 'pendingApprovalsCount',
        kind: 'graphql_error',
        status: 503,
      }
      expect(consoleWarn).toHaveBeenCalledWith(expect.any(String), detail)
      expect(mockOTELLogger).toHaveBeenCalledWith(
        'warn',
        expect.any(String),
        expect.any(String),
        detail
      )

      const logged = allLogOutput(consoleWarn, consoleError, mockOTELLogger)
      expect(logged).not.toContain('secret-jwt-token')
      expect(logged).not.toContain('5f19-user-id')
      expect(logged).not.toContain(UPSTREAM_MESSAGE)
    })

    it('treats a thrown count query as unavailable without failing the page', async () => {
      mockOperations({
        [ACCESS]: accessResult(true),
        [COUNT]: () => {
          throw new Error(UPSTREAM_MESSAGE)
        },
        [LIST]: listResult(),
      })

      const result: any = await getServerSideProps(makeContext())

      expect(result.props.accountPageData.pendingApprovalsCount).toBeNull()
      expect(consoleWarn).toHaveBeenCalledWith(expect.any(String), {
        operation: 'pendingApprovalsCount',
        kind: 'exception',
      })
      expect(allLogOutput(consoleWarn, mockOTELLogger)).not.toContain(
        UPSTREAM_MESSAGE
      )
    })
  })

  describe('count time limit', () => {
    const PENDING_COUNT_TIMEOUT_MS = 3000
    const never = () => new Promise<Result>(() => {})

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    async function settle<T>(promise: Promise<T>) {
      let settled = false
      promise.then(() => {
        settled = true
      })

      await vi.advanceTimersByTimeAsync(PENDING_COUNT_TIMEOUT_MS - 1)
      const settledBeforeLimit = settled
      await vi.advanceTimersByTimeAsync(1)

      return { settledBeforeLimit, result: await promise }
    }

    function expectTimeoutLogged() {
      const detail = { operation: 'pendingApprovalsCount', kind: 'timeout' }

      expect(consoleWarn).toHaveBeenCalledWith(expect.any(String), detail)
      expect(mockOTELLogger).toHaveBeenCalledWith(
        'warn',
        expect.any(String),
        expect.any(String),
        detail
      )
      expect(
        allLogOutput(consoleWarn, consoleError, mockOTELLogger)
      ).not.toContain('secret-jwt-token')
    }

    it('on All orders, renders the list with a null count when the count never answers', async () => {
      mockOperations({
        [ACCESS]: accessResult(true),
        [COUNT]: never,
        [LIST]: listResult(),
      })

      const { settledBeforeLimit, result } = await settle<any>(
        getServerSideProps(makeContext())
      )
      const data = result.props.accountPageData

      expect(settledBeforeLimit).toBe(false)
      expect(result.redirect).toBeUndefined()
      expect(data.listOrders.list).toEqual([ORDER])
      expect(data.canViewAssignedToMe).toBe(true)
      expect(data.pendingApprovalsCount).toBeNull()
      expectTimeoutLogged()
    })

    it('on a filtered Assigned to me, renders the list with a null count when the count never answers', async () => {
      mockOperations({
        [ACCESS]: accessResult(true),
        [COUNT]: never,
        [LIST]: listResult({ total: 2 }),
      })

      const { settledBeforeLimit, result } = await settle<any>(
        getServerSideProps(
          makeContext({ pendingMyApproval: 'true', text: 'chair' })
        )
      )
      const data = result.props.accountPageData

      expect(settledBeforeLimit).toBe(false)
      expect(data.listOrders.list).toEqual([ORDER])
      expect(data.filters.pendingMyApproval).toBe(true)
      expect(data.approvalListError).toBe(false)
      expect(data.pendingApprovalsCount).toBeNull()
      expectTimeoutLogged()
    })

    it('clears the timer when the count answers in time', async () => {
      mockOperations({
        [ACCESS]: accessResult(true),
        [COUNT]: countResult(6),
        [LIST]: listResult(),
      })

      const result: any = await getServerSideProps(makeContext())

      expect(result.props.accountPageData.pendingApprovalsCount).toBe(6)
      expect(vi.getTimerCount()).toBe(0)
      expect(consoleWarn).not.toHaveBeenCalled()
    })
  })

  describe('status-less errors', () => {
    const MALFORMED = `request failed {"status": 500, "body": "${UPSTREAM_MESSAGE}"`
    const MALFORMED_TAIL = `request failed {broken ${UPSTREAM_MESSAGE}}`

    it.each([MALFORMED, MALFORMED_TAIL])(
      'keeps the message of a status-less count error out of every log (%#)',
      async (message) => {
        mockOperations({
          [ACCESS]: accessResult(true),
          [COUNT]: { data: null, errors: [{ message }] },
          [LIST]: listResult(),
        })

        const result: any = await getServerSideProps(makeContext())

        expect(result.props.accountPageData.pendingApprovalsCount).toBeNull()
        expect(consoleWarn).toHaveBeenCalledWith(expect.any(String), {
          operation: 'pendingApprovalsCount',
          kind: 'graphql_error',
        })
        expect(
          allLogOutput(consoleWarn, consoleError, mockOTELLogger)
        ).not.toContain('secret-jwt-token')
      }
    )

    it('keeps the message of a status-less list error out of every log', async () => {
      mockOperations({
        [ACCESS]: accessResult(true),
        [LIST]: {
          data: null,
          errors: [{ message: `oms failed {broken ${UPSTREAM_MESSAGE}}` }],
        },
      })

      const result: any = await getServerSideProps(
        makeContext({ pendingMyApproval: 'true' })
      )

      expect(result.props.accountPageData.approvalListError).toBe(true)
      expect(consoleError).toHaveBeenCalledWith(expect.any(String), {
        operation: 'listUserOrders',
        kind: 'graphql_error',
      })
      expect(
        allLogOutput(consoleWarn, consoleError, mockOTELLogger)
      ).not.toContain('secret-jwt-token')
    })

    it('reads a numeric status from a JSON object at the end of the message', async () => {
      mockOperations({
        [ACCESS]: accessResult(true),
        [COUNT]: {
          data: null,
          errors: [{ message: 'count failed {"status": 504}' }],
        },
        [LIST]: listResult(),
      })

      await getServerSideProps(makeContext())

      expect(consoleWarn).toHaveBeenCalledWith(expect.any(String), {
        operation: 'pendingApprovalsCount',
        kind: 'graphql_error',
        status: 504,
      })
    })

    it('ignores a non-numeric status from the message', async () => {
      mockOperations({
        [ACCESS]: accessResult(true),
        [COUNT]: {
          data: null,
          errors: [
            { message: `count failed {"status": "${UPSTREAM_MESSAGE}"}` },
          ],
        },
        [LIST]: listResult(),
      })

      await getServerSideProps(makeContext())

      expect(consoleWarn).toHaveBeenCalledWith(expect.any(String), {
        operation: 'pendingApprovalsCount',
        kind: 'graphql_error',
      })
      expect(
        allLogOutput(consoleWarn, consoleError, mockOTELLogger)
      ).not.toContain('secret-jwt-token')
    })
  })

  describe('list errors', () => {
    it('on Assigned to me, logs a non-auth error and sets approvalListError with an empty list', async () => {
      mockOperations({
        [ACCESS]: accessResult(true),
        [LIST]: {
          data: { listUserOrders: null, accountProfile: { name: 'Jane' } },
          errors: [{ message: UPSTREAM_MESSAGE, extensions: { status: 502 } }],
        },
      })

      const result: any = await getServerSideProps(
        makeContext({ pendingMyApproval: 'true' })
      )
      const data = result.props.accountPageData

      expect(result.redirect).toBeUndefined()
      expect(data.approvalListError).toBe(true)
      expect(data.listOrders.list).toEqual([])
      expect(data.canViewAssignedToMe).toBe(true)
      expect(data.pendingApprovalsCount).toBeNull()
      expect(data.filters.pendingMyApproval).toBe(true)

      const detail = {
        operation: 'listUserOrders',
        kind: 'graphql_error',
        status: 502,
      }
      expect(consoleError).toHaveBeenCalledWith(expect.any(String), detail)
      expect(mockOTELLogger).toHaveBeenCalledWith(
        'error',
        expect.any(String),
        expect.any(String),
        detail
      )

      const logged = allLogOutput(consoleWarn, consoleError, mockOTELLogger)
      expect(logged).not.toContain('secret-jwt-token')
      expect(logged).not.toContain('5f19-user-id')
      expect(logged).not.toContain(UPSTREAM_MESSAGE)
    })

    it('on Assigned to me with a filter, keeps the separate count when the list fails', async () => {
      mockOperations({
        [ACCESS]: accessResult(true),
        [COUNT]: countResult(5),
        [LIST]: { data: null, errors: [{ extensions: { status: 500 } }] },
      })

      const result: any = await getServerSideProps(
        makeContext({ pendingMyApproval: 'true', text: 'chair' })
      )

      expect(result.props.accountPageData.approvalListError).toBe(true)
      expect(result.props.accountPageData.pendingApprovalsCount).toBe(5)
    })

    it.each([401, 403])(
      'on Assigned to me, keeps the 403 redirect for a %s',
      async (status) => {
        mockOperations({
          [ACCESS]: accessResult(true),
          [LIST]: { data: null, errors: [{ extensions: { status } }] },
        })

        const result: any = await getServerSideProps(
          makeContext({ pendingMyApproval: 'true' })
        )

        expect(result.redirect.destination).toBe(
          `/pvt/account/403?from=${encodeURIComponent('/pvt/account/orders')}`
        )
      }
    )

    it('on All orders, keeps the 404 redirect for a non-auth error', async () => {
      mockOperations({
        [ACCESS]: accessResult(true),
        [COUNT]: countResult(1),
        [LIST]: { data: null, errors: [{ extensions: { status: 502 } }] },
      })

      const result: any = await getServerSideProps(makeContext())

      expect(result.redirect.destination).toBe('/pvt/account/404')
    })

    it('on All orders, keeps the 403 redirect for an auth error', async () => {
      mockOperations({
        [ACCESS]: accessResult(false),
        [LIST]: { data: null, errors: [{ extensions: { status: 401 } }] },
      })

      const result: any = await getServerSideProps(makeContext())

      expect(result.redirect.destination).toContain('/pvt/account/403')
    })
  })

  describe('past-the-end page', () => {
    it('on Assigned to me, redirects to the last page with the same filters', async () => {
      mockOperations({
        [ACCESS]: accessResult(true),
        [COUNT]: countResult(30),
        [LIST]: listResult({ list: [], total: 30, pages: 2, currentPage: 3 }),
      })

      const result: any = await getServerSideProps(
        makeContext({
          pendingMyApproval: 'true',
          page: '3',
          status: ['Invoiced'],
          text: 'chair',
          dateInitial: '2026-01-01',
          dateFinal: '2026-12-31',
        })
      )

      expect(result.redirect.permanent).toBe(false)

      const url = new URL(result.redirect.destination, 'https://store.test')
      expect(url.pathname).toBe('/pvt/account/orders')
      expect(url.searchParams.get('page')).toBe('2')
      expect(url.searchParams.get('pendingMyApproval')).toBe('true')
      expect(url.searchParams.getAll('status')).toEqual(['Invoiced'])
      expect(url.searchParams.get('text')).toBe('chair')
      expect(url.searchParams.get('dateInitial')).toBe('2026-01-01')
      expect(url.searchParams.get('dateFinal')).toBe('2026-12-31')
    })

    it('keeps the locale in the past-the-end redirect', async () => {
      mockLocalizeRedirectDestination.mockImplementationOnce(
        (destination: string) => `/it-IT${destination}`
      )
      mockOperations({
        [ACCESS]: accessResult(true),
        [LIST]: listResult({ list: [], total: 30, pages: 2, currentPage: 3 }),
      })

      const context = makeContext({ pendingMyApproval: 'true', page: '3' })
      const result: any = await getServerSideProps(context)

      expect(mockLocalizeRedirectDestination).toHaveBeenCalledWith(
        expect.stringMatching(/^\/pvt\/account\/orders\?/),
        context
      )
      expect(result.redirect.destination).toMatch(
        /^\/it-IT\/pvt\/account\/orders\?.*page=2/
      )
    })

    it('does not redirect when nothing is pending (approval empty state)', async () => {
      mockOperations({
        [ACCESS]: accessResult(true),
        [LIST]: listResult({ list: [], total: 0, pages: 0, currentPage: 2 }),
      })

      const result: any = await getServerSideProps(
        makeContext({ pendingMyApproval: 'true', page: '2' })
      )

      expect(result.redirect).toBeUndefined()
      expect(result.props.accountPageData.pendingApprovalsCount).toBe(0)
    })

    it('does not redirect on All orders', async () => {
      mockOperations({
        [ACCESS]: accessResult(false),
        [LIST]: listResult({ list: [], total: 30, pages: 2, currentPage: 3 }),
      })

      const result: any = await getServerSideProps(makeContext({ page: '3' }))

      expect(result.redirect).toBeUndefined()
    })
  })
})
