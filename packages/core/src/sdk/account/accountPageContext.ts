import type {
  ServerListCardsQueryQuery,
  ServerListOrdersQueryQuery,
  ServerListQuotesQueryQuery,
  ServerOrderDetailsQueryQuery,
  ServerProfileQueryQuery,
} from '@generated/graphql'
import { useContext } from 'react'
import type { PageGlobalContext } from 'src/sdk/overrides/PageProvider'
import { PageContext, usePage } from 'src/sdk/overrides/PageProvider'
import type { OrderStatusCmsLabels } from 'src/utils/userOrderStatus'
import type { AccountNavigationLabels } from './getMyAccountRoutes'

export type AccountProfilePageData = {
  profile: ServerProfileQueryQuery['accountProfile']
}

export type AccountOrdersListPageData = {
  listOrders: ServerListOrdersQueryQuery['listUserOrders']
  total: number
  perPage: number
  filters: {
    page: number
    status: string[]
    dateInitial: string
    dateFinal: string
    text: string
    clientEmail: string
    // The view actually rendered: true only for *Assigned to me*, false
    // whenever `canViewAssignedToMe` is false, whatever the URL said.
    pendingMyApproval?: boolean
  }
  // B2B buyer holding the `ApproveOrders` permission.
  canViewAssignedToMe: boolean
  // Unfiltered count of orders waiting on the user. `null` when the user is
  // not entitled or the count could not be loaded.
  pendingApprovalsCount: number | null
  // *Assigned to me* was rendered and its list failed with a non-auth error.
  approvalListError: boolean
  // The signed-in user's org unit, from the session token.
  userUnitId: string | null
}

export type AccountQuotesPageData = {
  listQuotes: ServerListQuotesQueryQuery['listUserQuotes']
  total: number
  perPage: number
  filters: {
    page: number
    status: string[]
    createdAtFrom: string
    createdAtTo: string
    expiresAtFrom: string
    expiresAtTo: string
    label: string
  }
}

export type AccountCardsPageData = {
  // Each list comes from its own query (listPersonalCreditCards and
  // listCreditCards), one saved-cards route per tab. No dedup.
  personalCards: NonNullable<ServerListCardsQueryQuery['personalCards']>['list']
  sharedCards: NonNullable<ServerListCardsQueryQuery['sharedCards']>['list']
  hasOrgAssociation: boolean
  // Gates the Personal tab (spec my-account-cards-gating-plan) — independent
  // of route access, which is never gated.
  canViewPersonalCards: boolean
  // Whole-page failure (not attributable to one tab, or both tabs failed).
  hasError: boolean
  // One tab's query failed while the other loaded.
  personalHasError?: boolean
  sharedHasError?: boolean
}

export type AccountOrderDetailsPageData = {
  order: ServerOrderDetailsQueryQuery['userOrder']
  orderStatusLabels?: OrderStatusCmsLabels
}

export type AccountSecurityPageData = {
  userEmail: string
}

export type AccountUserDetailsPageData = {
  userDetails: {
    username: string
    name: string
    email: string
    phone: string
    role: string[]
    orgUnit: string
  }
}

export type AccountPageData =
  | AccountProfilePageData
  | AccountOrdersListPageData
  | AccountOrderDetailsPageData
  | AccountSecurityPageData
  | AccountUserDetailsPageData
  | AccountCardsPageData
  | AccountQuotesPageData
  | Record<string, never>

export interface AccountPageContext extends PageGlobalContext {
  accountPageData: AccountPageData
  navigationLabels?: AccountNavigationLabels
}

/**
 * Same data as `usePage<AccountPageContext>().navigationLabels`, but safe to
 * call from components (e.g. the B2B organization drawer) that render both
 * inside and outside a My Account `PageProvider` tree — returns `undefined`
 * instead of throwing when there is no provider, so callers fall back to
 * their hardcoded default label.
 */
export function useAccountNavigationLabels() {
  const context = useContext(PageContext)?.context

  return context && 'navigationLabels' in context
    ? context.navigationLabels
    : undefined
}

export function useAccountPageData<
  T extends AccountPageData = AccountPageData,
>(): T {
  const ctx = usePage<AccountPageContext>()
  return ctx.accountPageData as T
}
