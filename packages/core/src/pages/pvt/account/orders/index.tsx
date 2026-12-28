import type { Locator, Section } from '@vtex/client-cms'
import type { GetServerSideProps, GetServerSidePropsContext } from 'next'
import { NextSeo } from 'next-seo'
import type { ComponentType } from 'react'
import { Layout } from 'src/components/account'
import RenderSections, {
  RenderSectionsBase,
} from 'src/components/cms/RenderSections'
import ACCOUNT_COMPONENTS from 'src/components/cms/account/Components'
import { default as GLOBAL_COMPONENTS } from 'src/components/cms/global/Components'
import CUSTOM_COMPONENTS from 'src/customizations/src/components'

import { getGlobalSectionsData } from 'src/components/cms/GlobalSections'

import { logger } from '@faststore/diagnostics'
import { gql } from '@generated/gql'
import type {
  ServerApproveOrdersAccessQueryQuery,
  ServerApproveOrdersAccessQueryQueryVariables,
  ServerListOrdersQueryQuery,
  ServerListOrdersQueryQueryVariables,
  ServerPendingApprovalsCountQueryQuery,
  ServerPendingApprovalsCountQueryQueryVariables,
} from '@generated/graphql'
import { default as AfterSection } from 'src/customizations/src/myAccount/extensions/orders/after'
import { default as BeforeSection } from 'src/customizations/src/myAccount/extensions/orders/before'
import type { MyAccountProps } from 'src/experimental/myAccountServerSideProps'
import type { AccountOrdersListPageData } from 'src/sdk/account/accountPageContext'
import { getB2BSessionClaims } from 'src/sdk/account/getB2BSessionClaims'
import type { AccountNavigationLabels } from 'src/sdk/account/getMyAccountRoutes'
import { getIsB2BBuyer } from 'src/sdk/account/getIsB2BBuyer'
import { execute } from 'src/server'
import { injectGlobalSections } from 'src/server/cms/global'
import { extractAccountNavigationData } from 'src/server/cms/myAccountDefaultSections'
import { fetchMyAccountPageContent } from 'src/server/cms/fetchMyAccountPageContent'
import { localizeRedirectDestination } from 'src/utils/localization/localizeRedirectDestination'
import { withLocaleValidationSSR } from 'src/utils/localization/withLocaleValidation'
import { getMyAccountRedirect } from 'src/utils/myAccountRedirect'
import { groupOrderStatusByLabel } from 'src/utils/userOrderStatus'

import storeConfig from 'discovery.config'
import PageProvider from 'src/sdk/overrides/PageProvider'

const OTELLogger = logger('@faststore/core')

const ORDERS_PATH = '/pvt/account/orders'

// Page size of the order list. Not configurable yet.
const ORDERS_PER_PAGE = 25

// The badge is advisory: the page never waits longer than this for the count.
const PENDING_COUNT_TIMEOUT_MS = 3000

const COMPONENTS: Record<string, ComponentType<any>> = {
  ...GLOBAL_COMPONENTS,
  ...CUSTOM_COMPONENTS,
}

type ListOrdersPageProps = {
  pageSections: Section[]
  navigationLabels: AccountNavigationLabels
  accountPageData: AccountOrdersListPageData
} & MyAccountProps

export default function ListOrdersPage({
  globalSections: globalSectionsProp,
  pageSections,
  navigationLabels,
  accountPageData,
  accountName,
  isB2BBuyer,
}: ListOrdersPageProps) {
  const { sections: globalSections, settings: globalSettings } =
    globalSectionsProp ?? {}

  return (
    <PageProvider
      context={{
        globalSettings,
        accountPageData,
        navigationLabels,
      }}
    >
      <RenderSections globalSections={globalSections} components={COMPONENTS}>
        <NextSeo noindex nofollow />

        <Layout
          isB2BBuyer={isB2BBuyer}
          accountName={accountName}
          navigationLabels={navigationLabels}
        >
          <BeforeSection />
          <RenderSectionsBase
            skipLazyLoading
            sections={pageSections}
            components={ACCOUNT_COMPONENTS}
          />
          <AfterSection />
        </Layout>
      </RenderSections>
    </PageProvider>
  )
}

const query = gql(`
  query ServerListOrdersQuery ($page: Int,$perPage: Int, $status: [String], $dateInitial: String, $dateFinal: String, $text: String, $clientEmail: String, $pendingMyApproval: Boolean) {
    listUserOrders (page: $page, perPage: $perPage, status: $status, dateInitial: $dateInitial, dateFinal: $dateFinal, text: $text, clientEmail: $clientEmail, pendingMyApproval: $pendingMyApproval) {
      list {
        orderId
        creationDate
        clientName
        items {
          seller
          quantity
          description
          ean
          refId
          id
          productId
          sellingPrice
          price
        }
        totalValue
        status
        statusDescription
        ShippingEstimatedDate
        currencyCode
        customFields {
          type
          value
        }
        orgUnit {
          id
          name
        }
      }
      paging {
        total
        pages
        currentPage
        perPage
      }
    }
    accountProfile {
      name
    }
  }
`)

const approveOrdersAccessQuery = gql(`
  query ServerApproveOrdersAccessQuery {
    hasApproveOrdersAccess
  }
`)

const pendingApprovalsCountQuery = gql(`
  query ServerPendingApprovalsCountQuery {
    listUserOrders(pendingMyApproval: true, perPage: 1) {
      paging {
        total
      }
    }
  }
`)

type RequestHeaders = Record<string, unknown>

type OrdersPageFailure = {
  operation:
    | 'hasApproveOrdersAccess'
    | 'pendingApprovalsCount'
    | 'listUserOrders'
  kind: 'graphql_error' | 'exception' | 'missing_total' | 'timeout'
  status?: number
}

/**
 * The HTTP status of a GraphQL or thrown error, read without side effects:
 * a numeric `extensions.status`, or a numeric `status` in a JSON object at the
 * end of the message (directly or in its `message`). Unlike
 * `extractStatusFromError`, it never logs the message, so it is safe to use
 * before the sanitized failure logs.
 */
function getErrorStatus(error: unknown): number | undefined {
  const { extensions, message } = (error ?? {}) as {
    extensions?: { status?: unknown }
    message?: unknown
  }

  if (typeof extensions?.status === 'number') {
    return extensions.status
  }

  const json = typeof message === 'string' ? trailingJsonObject(message) : null
  const parsed = json ? parseJsonQuietly(json) : undefined

  if (typeof parsed?.status === 'number') {
    return parsed.status
  }

  const inner =
    typeof parsed?.message === 'string'
      ? parseJsonQuietly(parsed.message)
      : undefined

  return typeof inner?.status === 'number' ? inner.status : undefined
}

/**
 * The text from the first `{` of the message's last line to its end, when that
 * line ends with `}`. Plain string search keeps it linear on long messages.
 */
function trailingJsonObject(message: string): string | null {
  const lastLine = message.slice(message.lastIndexOf('\n') + 1)
  const start = lastLine.indexOf('{')

  return start !== -1 && lastLine.endsWith('}') ? lastLine.slice(start) : null
}

function parseJsonQuietly(
  text: string
): { status?: unknown; message?: unknown } | undefined {
  try {
    const value = JSON.parse(text)
    return typeof value === 'object' && value !== null ? value : undefined
  } catch {
    return undefined
  }
}

/**
 * Logs a failure of the *Assigned to me* flow. Only the operation, the failure
 * kind and the HTTP status are logged: never the upstream message, which can
 * echo response text, nor any cookie, token or user id.
 */
function logOrdersPageFailure(
  severity: 'warn' | 'error',
  { operation, kind, status }: OrdersPageFailure
) {
  const message = `[orders page] ${operation} failed.`
  const detail =
    status === undefined ? { operation, kind } : { operation, kind, status }

  // Also to stdout: OpenTelemetry logs are dropped while telemetry is off.
  if (severity === 'error') {
    console.error(message, detail)
  } else {
    console.warn(message, detail)
  }
  OTELLogger(severity, '%s %o', message, detail)
}

/**
 * Whether the user holds `ApproveOrders`. Fails closed. The resolver logs its
 * own License Manager failures; errors raised before it runs (such as `@auth`)
 * and throws from `execute` are logged here.
 */
async function fetchCanApproveOrders(headers: RequestHeaders) {
  try {
    const result = await execute<
      ServerApproveOrdersAccessQueryQueryVariables,
      ServerApproveOrdersAccessQueryQuery
    >({ variables: {}, operation: approveOrdersAccessQuery }, { headers })

    if (result.errors?.length) {
      logOrdersPageFailure('warn', {
        operation: 'hasApproveOrdersAccess',
        kind: 'graphql_error',
        status: getErrorStatus(result.errors[0]),
      })

      return false
    }

    return result.data?.hasApproveOrdersAccess === true
  } catch (error) {
    logOrdersPageFailure('warn', {
      operation: 'hasApproveOrdersAccess',
      kind: 'exception',
      status: getErrorStatus(error),
    })

    return false
  }
}

const COUNT_TIMED_OUT = Symbol('pendingApprovalsCountTimedOut')

/**
 * Unfiltered count of the orders waiting on the user. It never carries the
 * search, status or date filters. `null` when the count is unavailable,
 * including when it takes longer than `PENDING_COUNT_TIMEOUT_MS`.
 */
async function fetchPendingApprovalsCount(
  headers: RequestHeaders
): Promise<number | null> {
  let timer: ReturnType<typeof setTimeout> | undefined

  try {
    const timeout = new Promise<typeof COUNT_TIMED_OUT>((resolve) => {
      timer = setTimeout(
        () => resolve(COUNT_TIMED_OUT),
        PENDING_COUNT_TIMEOUT_MS
      )
    })

    const result = await Promise.race([
      execute<
        ServerPendingApprovalsCountQueryQueryVariables,
        ServerPendingApprovalsCountQueryQuery
      >({ variables: {}, operation: pendingApprovalsCountQuery }, { headers }),
      timeout,
    ])

    if (result === COUNT_TIMED_OUT) {
      logOrdersPageFailure('warn', {
        operation: 'pendingApprovalsCount',
        kind: 'timeout',
      })

      return null
    }

    if (result.errors?.length) {
      logOrdersPageFailure('warn', {
        operation: 'pendingApprovalsCount',
        kind: 'graphql_error',
        status: getErrorStatus(result.errors[0]),
      })

      return null
    }

    const total = result.data?.listUserOrders?.paging?.total

    if (typeof total !== 'number') {
      logOrdersPageFailure('warn', {
        operation: 'pendingApprovalsCount',
        kind: 'missing_total',
      })

      return null
    }

    return total
  } catch (error) {
    logOrdersPageFailure('warn', {
      operation: 'pendingApprovalsCount',
      kind: 'exception',
      status: getErrorStatus(error),
    })

    return null
  } finally {
    clearTimeout(timer)
  }
}

type ApprovalsState = {
  canViewAssignedToMe: boolean
  pendingApprovalsCount: number | null
}

const NOT_ENTITLED: ApprovalsState = {
  canViewAssignedToMe: false,
  pendingApprovalsCount: null,
}

/**
 * Entitlement and pending count, run alongside the list query.
 * - Not a B2B buyer: nothing to fetch.
 * - *All orders*: the permission check, then the count when granted.
 * - *Assigned to me* (permission already checked): the count only when a
 *   filter is active; with no filter the count is the list's own total.
 */
async function resolveApprovals({
  headers,
  isB2BBuyer,
  requestsAssignedToMe,
  isAssignedToMe,
  hasListFilter,
}: {
  headers: RequestHeaders
  isB2BBuyer: boolean
  requestsAssignedToMe: boolean
  isAssignedToMe: boolean
  hasListFilter: boolean
}): Promise<ApprovalsState> {
  if (!isB2BBuyer) {
    return NOT_ENTITLED
  }

  if (requestsAssignedToMe) {
    if (!isAssignedToMe) {
      return NOT_ENTITLED
    }

    return {
      canViewAssignedToMe: true,
      pendingApprovalsCount: hasListFilter
        ? await fetchPendingApprovalsCount(headers)
        : null,
    }
  }

  if (!(await fetchCanApproveOrders(headers))) {
    return NOT_ENTITLED
  }

  return {
    canViewAssignedToMe: true,
    pendingApprovalsCount: await fetchPendingApprovalsCount(headers),
  }
}

function buildOrdersUrl(filters: {
  page: number
  status: (string | undefined)[]
  dateInitial: string
  dateFinal: string
  text: string
  clientEmail: string
  pendingMyApproval: boolean
}) {
  const params = new URLSearchParams()

  filters.status.forEach((value) => params.append('status', value))
  if (filters.dateInitial) params.set('dateInitial', filters.dateInitial)
  if (filters.dateFinal) params.set('dateFinal', filters.dateFinal)
  if (filters.text) params.set('text', filters.text)
  if (filters.clientEmail) params.set('clientEmail', filters.clientEmail)
  if (filters.pendingMyApproval) params.set('pendingMyApproval', 'true')
  params.set('page', String(filters.page))

  return `${ORDERS_PATH}?${params.toString()}`
}

type OrdersFilters = ReturnType<typeof parseOrdersFilters>

function parseOrdersFilters(query: GetServerSidePropsContext['query']) {
  const page = Number(query.page as string | undefined) || 1
  const perPage = ORDERS_PER_PAGE
  const status = (
    Array.isArray(query.status) ? query.status : [query.status]
  ).filter(Boolean)
  const dateInitial = (query.dateInitial as string | undefined) || ''
  const dateFinal = (query.dateFinal as string | undefined) || ''
  const text = (query.text as string | undefined) || ''
  const clientEmail = (query.clientEmail as string | undefined) || ''

  const groupedStatus = groupOrderStatusByLabel()
  const allStatuses = status
    .flatMap((item) => {
      const statusGroup = Object.entries(groupedStatus).find(
        ([key]) => key.toLowerCase() === item.toLowerCase()
      )
      return statusGroup ? statusGroup[1] : []
    })
    .filter(Boolean)

  // A search, status or date filter narrows the list, so its total is not the
  // pending count.
  const hasListFilter =
    allStatuses.length > 0 ||
    Boolean(dateInitial) ||
    Boolean(dateFinal) ||
    Boolean(text) ||
    Boolean(clientEmail)

  return {
    page,
    perPage,
    status,
    allStatuses,
    dateInitial,
    dateFinal,
    text,
    clientEmail,
    hasListFilter,
  }
}

/**
 * The last valid page when `page` is past the end of a non-empty list, or
 * `null` when the page is fine.
 */
function getLastPageIfPastTheEnd(
  listUserOrders: ServerListOrdersQueryQuery['listUserOrders'] | undefined,
  { page, perPage }: OrdersFilters
): number | null {
  const total = listUserOrders?.paging?.total ?? 0
  const isEmpty = (listUserOrders?.list?.length ?? 0) === 0

  if (!isEmpty || total <= 0 || page <= 1) {
    return null
  }

  const lastPage = listUserOrders?.paging?.pages || Math.ceil(total / perPage)

  return lastPage >= 1 && lastPage < page ? lastPage : null
}

/**
 * What the list query's result means for the page. 401/403 and every error on
 * *All orders* redirect, as before. Any other error on *Assigned to me* is
 * logged and rendered as the view's error state.
 */
function resolveListOutcome({
  listOrders,
  isAssignedToMe,
  page,
  perPage,
}: {
  listOrders: { data: ServerListOrdersQueryQuery; errors?: unknown[] }
  isAssignedToMe: boolean
  page: number
  perPage: number
}):
  | { redirectTo: string }
  | {
      listUserOrders: ServerListOrdersQueryQuery['listUserOrders'] | undefined
      approvalListError: boolean
    } {
  if (!listOrders.errors) {
    return {
      listUserOrders: listOrders.data?.listUserOrders,
      approvalListError: false,
    }
  }

  const statusCode = getErrorStatus(listOrders.errors[0])
  const isAuthError = statusCode === 403 || statusCode === 401

  if (isAuthError || !isAssignedToMe) {
    console.error(...listOrders.errors)

    return {
      redirectTo: isAuthError
        ? `/pvt/account/403?from=${encodeURIComponent(ORDERS_PATH)}`
        : '/pvt/account/404',
    }
  }

  // The view shows its own error state instead of redirecting, so the
  // failure is logged here.
  logOrdersPageFailure('error', {
    operation: 'listUserOrders',
    kind: 'graphql_error',
    status: statusCode,
  })

  return {
    listUserOrders: {
      list: [],
      paging: { total: 0, pages: 0, currentPage: page, perPage },
    },
    approvalListError: true,
  }
}

const getServerSidePropsBase: GetServerSideProps<
  ListOrdersPageProps,
  Record<string, string>,
  Locator
> = async (context) => {
  const isB2BBuyer = getIsB2BBuyer({
    headers: context.req.headers as Record<string, string>,
    account: storeConfig.api.storeId,
  })

  const { unitId: userUnitId } = getB2BSessionClaims({
    headers: context.req.headers as Record<string, string>,
    account: storeConfig.api.storeId,
  })

  const contentContext = {
    previewData: context.previewData,
    locale: context.locale,
  }

  const { isFaststoreMyAccountEnabled, redirect } = getMyAccountRedirect({
    query: context.query,
  })

  if (!isFaststoreMyAccountEnabled) {
    return { redirect }
  }

  const [
    globalSectionsPromise,
    globalSectionsHeaderPromise,
    globalSectionsFooterPromise,
  ] = getGlobalSectionsData(contentContext)

  // These are awaited in the Promise.all below, after the permission check.
  // Attaching a handler now keeps a CMS failure during that check from being
  // reported as an unhandled rejection.
  for (const promise of [
    globalSectionsPromise,
    globalSectionsHeaderPromise,
    globalSectionsFooterPromise,
  ]) {
    promise.catch(() => {})
  }

  const filters = parseOrdersFilters(context.query)
  const {
    page,
    perPage,
    status,
    allStatuses,
    dateInitial,
    dateFinal,
    text,
    clientEmail,
    hasListFilter,
  } = filters
  // Only a B2B buyer can ask for *Assigned to me*. For everyone else the flag
  // is dropped before any call.
  const requestsAssignedToMe =
    isB2BBuyer && context.query.pendingMyApproval === 'true'

  const headers = { ...context.req.headers }

  // With the flag, the permission is checked before the list so the flag never
  // reaches OMS for a user who is not entitled.
  const canApproveOrders = requestsAssignedToMe
    ? await fetchCanApproveOrders(headers)
    : false
  const isAssignedToMe = requestsAssignedToMe && canApproveOrders

  const approvalsPromise = resolveApprovals({
    headers,
    isB2BBuyer,
    requestsAssignedToMe,
    isAssignedToMe,
    hasListFilter,
  })

  const [
    pageContent,
    listOrders,
    approvals,
    globalSections,
    globalSectionsHeader,
    globalSectionsFooter,
  ] = await Promise.all([
    fetchMyAccountPageContent('myAccountOrders', contentContext, ORDERS_PATH),
    execute<ServerListOrdersQueryQueryVariables, ServerListOrdersQueryQuery>(
      {
        variables: {
          page,
          perPage,
          status: allStatuses,
          dateInitial,
          dateFinal,
          text,
          clientEmail,
          pendingMyApproval: isAssignedToMe,
        },
        operation: query,
      },
      { headers }
    ),
    approvalsPromise,
    globalSectionsPromise,
    globalSectionsHeaderPromise,
    globalSectionsFooterPromise,
  ])

  const listOutcome = resolveListOutcome({
    listOrders,
    isAssignedToMe,
    page,
    perPage,
  })

  if ('redirectTo' in listOutcome) {
    return {
      redirect: {
        destination: listOutcome.redirectTo,
        permanent: false,
      },
    }
  }

  const { listUserOrders, approvalListError } = listOutcome
  const paging = listUserOrders?.paging

  const lastPage =
    isAssignedToMe && !approvalListError
      ? getLastPageIfPastTheEnd(listUserOrders, filters)
      : null

  // A page past the end of *Assigned to me* (e.g. after approving the last
  // order of the last page) goes to the last page with the same filters.
  if (lastPage !== null) {
    return {
      redirect: {
        destination: localizeRedirectDestination(
          buildOrdersUrl({
            ...filters,
            page: lastPage,
            pendingMyApproval: true,
          }),
          context
        ),
        permanent: false,
      },
    }
  }

  // On *Assigned to me* with no filter, the list's total is the count.
  const pendingApprovalsCount =
    isAssignedToMe && !hasListFilter && !approvalListError
      ? (paging?.total ?? null)
      : approvals.pendingApprovalsCount

  const { pageSections, navigationData } = extractAccountNavigationData(
    pageContent.sections
  )

  const globalSectionsResult = injectGlobalSections({
    globalSections,
    globalSectionsHeader,
    globalSectionsFooter,
  })

  return {
    props: {
      globalSections: globalSectionsResult,
      accountName: listOrders.data?.accountProfile?.name ?? '',
      navigationLabels: navigationData as AccountNavigationLabels,
      accountPageData: {
        listOrders: listUserOrders,
        total: paging?.total ?? 0,
        perPage: paging?.perPage ?? perPage,
        filters: {
          page: paging?.currentPage ?? page,
          status,
          dateInitial,
          dateFinal,
          text,
          clientEmail,
          pendingMyApproval: isAssignedToMe,
        },
        canViewAssignedToMe: approvals.canViewAssignedToMe,
        pendingApprovalsCount,
        approvalListError,
        userUnitId,
      },
      pageSections,
      isB2BBuyer,
    },
  }
}

export const getServerSideProps = withLocaleValidationSSR(
  getServerSidePropsBase
)
