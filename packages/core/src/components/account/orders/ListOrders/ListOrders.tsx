import { useEffect, useRef, useState, type MutableRefObject } from 'react'

import type { ServerListOrdersQueryQuery } from '@generated/graphql'
import { useRouter } from 'next/router'

import {
  Button,
  EmptyState,
  LinkButton,
  Loader,
  SearchInputField,
  Icon as UIIcon,
  useUI,
  type SearchInputFieldRef,
} from '@faststore/ui'
import Tabs from 'src/components/account/components/Tabs'
import type { TabsItem } from 'src/components/account/components/Tabs'
import FilterSlider from 'src/components/account/orders/ListOrders/FilterSlider'
import { useDebounce } from 'src/sdk/account/useDebounce'
import type { AssignedOrdersEvents } from 'src/sdk/analytics/types'
import {
  useMyAccountFilter,
  type MyAccountFilter_FacetsFragment,
  type SelectedFacet,
} from 'src/sdk/search/useMyAccountFilter'
import { useLink } from 'src/sdk/ui/useLink'
import useScreenResize from 'src/sdk/ui/useScreenResize'
import { FastStoreOrderStatus } from 'src/utils/userOrderStatus'
import AccountHeader from '../../components/Header'
import {
  type ListOrdersSectionLabels,
  getStatusFacetLabels,
  resolveListOrdersLabels,
} from './listOrdersLabels'
import ListOrdersTable, { Pagination } from './ListOrdersTable/ListOrdersTable'
import { sendAssignedOrdersEvent } from './sendAssignedOrdersEvent'
import SelectedFiltersTags from './SelectedTags/SelectedTags'
import styles from './styles.module.scss'

const ORDERS_PATH = '/pvt/account/orders'

const ALL_ORDERS_TAB_ID = 'fs-list-orders-tab-all'
const ASSIGNED_TO_ME_TAB_ID = 'fs-list-orders-tab-assigned-to-me'
const PANEL_ID = 'fs-list-orders-panel'

type OrdersView = 'all' | 'assignedToMe'

export type ListOrdersProps = {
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
    pendingMyApproval?: boolean
  }
  labels?: ListOrdersSectionLabels
  /** The user may switch to *Assigned to me*: shows the view tabs. */
  canViewAssignedToMe?: boolean
  /** Unfiltered count of orders waiting on the user; `null` when unavailable. */
  pendingApprovalsCount?: number | null
  /** *Assigned to me* was rendered and its list failed to load. */
  approvalListError?: boolean
  /** The signed-in user's org unit; `null` when unknown. */
  userUnitId?: string | null
}

function getSelectedFacets({
  filters,
}: {
  filters: ListOrdersProps['filters']
}): SelectedFacet[] {
  return Object.keys(filters).reduce((acc, filter) => {
    // FilterSlider does not deal with these filters
    if (filter === 'page' || filter === 'text' || filter === 'clientEmail') {
      return acc
    }

    const value = filters[filter as keyof typeof filters] as string | string[]

    if (filter === 'status' && value.length > 0) {
      const status = Array.isArray(value) ? value : [value]
      acc.push(
        ...status.map((statusValue) => ({
          key: 'status',
          value: statusValue.toLowerCase(),
        }))
      )
    } else if (filter === 'dateInitial' && value) {
      acc.push({
        key: 'dateInitial',
        value: String(value),
      })
    } else if (filter === 'dateFinal' && value) {
      acc.push({
        key: 'dateFinal',
        value: String(value),
      })
    }

    return acc
  }, [] as SelectedFacet[])
}

function getAllFacets({
  filters,
  labels,
}: {
  filters: ListOrdersProps['filters']
  labels: ReturnType<typeof resolveListOrdersLabels>
}): MyAccountFilter_FacetsFragment[] {
  const statusFacetLabels = getStatusFacetLabels(labels)

  return [
    {
      __typename: 'StoreFacetBoolean',
      key: 'status',
      label: labels.statusFilterLabel,
      values: FastStoreOrderStatus.map((status, index) => ({
        label: statusFacetLabels[index] ?? status,
        quantity: 0,
        selected: false,
        value: status.toLowerCase(),
      })),
    },
    {
      __typename: 'StoreFacetRange',
      key: 'dateRange',
      label: labels.orderDateFilterLabel,
      from: filters.dateInitial,
      to: filters.dateFinal,
    },
  ]
}

/**
 * A search, status, date or client filter narrows the list. It tells the
 * approval empty state apart from a filtered no-results.
 */
function hasListFilters(filters: ListOrdersProps['filters']): boolean {
  return (
    filters.status.length > 0 ||
    Boolean(filters.dateInitial) ||
    Boolean(filters.dateFinal) ||
    Boolean(filters.text) ||
    Boolean(filters.clientEmail)
  )
}

/**
 * URL of a view: keeps the search, status and date filters, goes back to the
 * first page, and sets `pendingMyApproval` only for *Assigned to me*.
 */
function getViewHref(
  ordersHref: string,
  filters: ListOrdersProps['filters'],
  view: OrdersView
): string {
  const params = new URLSearchParams()

  if (filters.text) params.set('text', filters.text)
  filters.status.forEach((value) => params.append('status', value))
  if (filters.dateInitial) params.set('dateInitial', filters.dateInitial)
  if (filters.dateFinal) params.set('dateFinal', filters.dateFinal)
  if (filters.clientEmail) params.set('clientEmail', filters.clientEmail)
  if (view === 'assignedToMe') params.set('pendingMyApproval', 'true')

  const query = params.toString()

  return query ? `${ordersHref}?${query}` : ordersHref
}

function countOrgUnits(list: ListOrdersProps['listOrders']['list']): number {
  const ids = new Set<string>()

  list?.forEach((order) => {
    if (order?.orgUnit?.id) ids.add(order.orgUnit.id)
  })

  return ids.size
}

function hasActiveFilters(filters: ListOrdersProps['filters']): boolean {
  return (
    filters.status.length > 0 ||
    Boolean(filters.dateInitial) ||
    Boolean(filters.dateFinal) ||
    Boolean(filters.text)
  )
}

export default function ListOrders({
  listOrders,
  total,
  perPage,
  filters,
  labels: labelsProp,
  canViewAssignedToMe = false,
  pendingApprovalsCount = null,
  approvalListError = false,
  userUnitId = null,
}: Readonly<ListOrdersProps>) {
  const labels = resolveListOrdersLabels(labelsProp)
  const router = useRouter()
  const { resolveLink } = useLink()
  const ordersHref = resolveLink(ORDERS_PATH) ?? ORDERS_PATH
  const { isDesktop } = useScreenResize()
  const searchInputRef = useRef(null) as MutableRefObject<SearchInputFieldRef>

  // Set the initial value of the search input field based on server values
  useEffect(() => {
    if (!searchInputRef.current?.inputRef) return

    if (filters?.text && searchInputRef.current?.inputRef) {
      searchInputRef.current.inputRef.value = filters.text
    } else {
      searchInputRef.current.inputRef.value = ''
    }
  }, [filters?.text])

  // Set once a view tab starts its navigation. A search still waiting on the
  // debounce would otherwise navigate after it and drop the tab change; the
  // tab URL carries the typed search instead.
  const isSwitchingViewRef = useRef(false)

  // Debounce the search input value to avoid too many requests
  const handleSearchChange = useDebounce(
    (value: string) => {
      if (isSwitchingViewRef.current) return

      if (!value && !router.query.text) {
        return
      }

      const searchInputValueChanged =
        value.trim().toLowerCase() !==
        router.query.text?.toString().trim().toLowerCase()

      if (searchInputValueChanged) {
        const params = new URLSearchParams(window.location.search)
        params.delete('text')
        params.delete('page')

        if (value) {
          params.set('text', value)
        }

        window.location.href = `${ordersHref}?${params.toString()}`
      }
    },
    300,
    String(router.query.text)
  )

  const selectedFacets: SelectedFacet[] = getSelectedFacets({ filters })
  const allFacets = getAllFacets({ filters, labels })

  const filter = useMyAccountFilter({
    allFacets,
    selectedFacets,
  })

  const { openFilter, filter: displayFilter } = useUI()

  const isEmpty = listOrders.list.length === 0

  // `filters.pendingMyApproval` is the view the server rendered.
  const currentView: OrdersView =
    canViewAssignedToMe && filters.pendingMyApproval ? 'assignedToMe' : 'all'
  const isAssignedToMe = currentView === 'assignedToMe'
  // An empty *Assigned to me* that is not its own empty state (a page past
  // the end, a client filter) is a no-results, never "no orders yet".
  const hasFilters = hasActiveFilters(filters) || isAssignedToMe
  const showApprovalError = isAssignedToMe && approvalListError
  const showApprovalEmpty =
    isAssignedToMe &&
    !approvalListError &&
    isEmpty &&
    total === 0 &&
    !hasListFilters(filters)

  // The view the user picked while its page loads.
  const [loadingView, setLoadingView] = useState<OrdersView | null>(null)

  // A page restored from the back/forward cache keeps its last state, so
  // clear a loading view left from before the navigation.
  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return

      isSwitchingViewRef.current = false
      setLoadingView(null)
    }

    window.addEventListener('pageshow', handlePageShow)

    return () => window.removeEventListener('pageshow', handlePageShow)
  }, [])

  const handleViewSelect = (id: string) => {
    const view: OrdersView =
      id === ASSIGNED_TO_ME_TAB_ID ? 'assignedToMe' : 'all'

    if (view === (loadingView ?? currentView)) return

    // The search box may hold text that its debounced navigation has not
    // sent yet, so the tab URL takes the box's value over `filters.text`.
    const typedText = searchInputRef.current?.inputRef?.value
    const text = typedText === undefined ? filters.text : typedText.trim()

    isSwitchingViewRef.current = true
    setLoadingView(view)
    window.location.href = getViewHref(ordersHref, { ...filters, text }, view)
  }

  // One event per rendered state of *Assigned to me*.
  const listOrgUnitCount = countOrgUnits(listOrders.list)
  const sentEventRef = useRef<string | null>(null)

  useEffect(() => {
    if (!isAssignedToMe) return

    let event: AssignedOrdersEvents

    if (showApprovalError) {
      event = { name: 'assigned_orders_error', params: {} }
    } else if (showApprovalEmpty) {
      event = { name: 'assigned_orders_empty', params: {} }
    } else {
      // Also a filtered no-results, with no org unit on the page, so every
      // successful open of the view is counted.
      event = {
        name: 'assigned_orders_view',
        params: {
          pending_count: pendingApprovalsCount ?? total,
          org_unit_count: listOrgUnitCount,
        },
      }
    }

    const key = JSON.stringify(event)

    if (sentEventRef.current === key) return

    sentEventRef.current = key
    void sendAssignedOrdersEvent(event)
  }, [
    isAssignedToMe,
    showApprovalError,
    showApprovalEmpty,
    pendingApprovalsCount,
    total,
    listOrgUnitCount,
  ])

  const viewTabs: TabsItem[] = [
    { id: ALL_ORDERS_TAB_ID, label: labels.allOrdersLabel, panelId: PANEL_ID },
    {
      id: ASSIGNED_TO_ME_TAB_ID,
      label: labels.assignedToMeLabel,
      // Unfiltered count from the server, so filtering the list never changes
      // it. Tabs shows no badge for 0; `null` (unknown) shows none either.
      badge: pendingApprovalsCount ?? undefined,
      panelId: PANEL_ID,
    },
  ]
  const selectedTabId =
    (loadingView ?? currentView) === 'assignedToMe'
      ? ASSIGNED_TO_ME_TAB_ID
      : ALL_ORDERS_TAB_ID

  const renderList = () => {
    if (loadingView) {
      return (
        <div data-fs-list-orders-loading>
          <Loader aria-hidden="true" />
        </div>
      )
    }

    if (showApprovalError) {
      return (
        <EmptyState
          titleIcon={
            <UIIcon name="Warning" width={56} height={56} weight="thin" />
          }
          title={labels.assignedToMeErrorMessage}
          bkgColor="light"
        >
          <Button
            data-fs-list-orders-retry-button
            variant="secondary"
            onClick={() => window.location.reload()}
          >
            {labels.retryLabel}
          </Button>
        </EmptyState>
      )
    }

    if (showApprovalEmpty) {
      return (
        <EmptyState
          titleIcon={
            <UIIcon name="Confetti" width={56} height={56} weight="thin" />
          }
          title={labels.assignedToMeEmptyTitle}
          bkgColor="light"
        >
          <LinkButton
            data-fs-list-orders-empty-state-link
            href={getViewHref(ordersHref, filters, 'all')}
            variant="secondary"
          >
            {labels.allOrdersLabel}
          </LinkButton>
        </EmptyState>
      )
    }

    if (isEmpty) {
      return (
        <EmptyState
          titleIcon={
            <UIIcon
              name={hasFilters ? 'MagnifyingGlass' : 'Bag2'}
              width={56}
              height={56}
              weight="thin"
            />
          }
          title={hasFilters ? labels.noResultsLabel : labels.noOrdersLabel}
          bkgColor="light"
        >
          {!hasFilters && (
            <LinkButton
              data-fs-list-orders-empty-state-link
              href="/"
              variant="secondary"
            >
              {labels.startShoppingLabel}
            </LinkButton>
          )}
        </EmptyState>
      )
    }

    return (
      <ListOrdersTable
        listOrders={listOrders}
        total={total}
        perPage={perPage}
        filters={filters}
        labels={labels}
        isAssignedToMe={isAssignedToMe}
        userUnitId={userUnitId}
      />
    )
  }

  return (
    <div className={styles.page}>
      <AccountHeader pageTitle={labels.pageTitle} />
      {canViewAssignedToMe && (
        <div data-fs-list-orders-tabs>
          <Tabs
            items={viewTabs}
            selectedId={selectedTabId}
            onSelect={handleViewSelect}
            activation="manual"
          />
        </div>
      )}
      <div
        data-fs-list-orders-panel
        role={canViewAssignedToMe ? 'tabpanel' : undefined}
        id={canViewAssignedToMe ? PANEL_ID : undefined}
        aria-labelledby={canViewAssignedToMe ? selectedTabId : undefined}
        aria-busy={loadingView ? true : undefined}
      >
        <div data-fs-list-orders-controls>
          <div data-fs-list-orders-search-filters>
            <SearchInputField
              ref={searchInputRef}
              data-fs-search-input-field-list-orders
              placeholder={labels.searchPlaceholder}
              onBlur={(_) => {
                handleSearchChange(searchInputRef.current.inputRef.value)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleSearchChange(searchInputRef.current.inputRef.value)
                }
              }}
              onSubmit={(_) => {
                handleSearchChange(searchInputRef.current.inputRef.value)
              }}
            />
            <Button
              data-fs-list-orders-search-filters-button
              size="small"
              variant="tertiary"
              icon={
                <UIIcon
                  name="FadersHorizontal"
                  width={24}
                  height={24}
                  aria-label="Open Filters"
                />
              }
              iconPosition="left"
              onClick={() => {
                filter.dispatch({
                  type: 'selectFacets',
                  payload: getSelectedFacets({ filters }),
                })
                openFilter()
              }}
            >
              {labels.filtersLabel}
            </Button>
          </div>
          {isDesktop && !showApprovalError && (
            <Pagination
              page={filters.page}
              total={total}
              perPage={perPage}
              labels={labels}
            />
          )}
        </div>

        <SelectedFiltersTags
          labels={labels}
          filters={{
            status: filters.status,
            dateInitial: filters.dateInitial,
            dateFinal: filters.dateFinal,
          }}
          onClearAll={() => {
            // Clears the filters, not the view.
            window.location.href = isAssignedToMe
              ? `${ordersHref}?pendingMyApproval=true`
              : ordersHref
          }}
          onRemoveFilter={(key, value) => {
            const { page, clientEmail, pendingMyApproval, ...updatedFilters } =
              { ...filters }

            if (key === 'status' && Array.isArray(updatedFilters[key])) {
              updatedFilters[key] = updatedFilters[key].filter(
                (v) => v.toLowerCase() !== value.toString().toLowerCase()
              )
            } else if (key === 'dateInitial' || key === 'dateFinal') {
              delete updatedFilters.dateInitial
              delete updatedFilters.dateFinal
            } else {
              delete updatedFilters[key]
            }

            // Remove filters with no values
            const filteredQuery = Object.fromEntries(
              Object.entries(updatedFilters).filter(([, v]) =>
                Array.isArray(v) ? v.length > 0 : Boolean(v)
              )
            )

            const params = new URLSearchParams(
              filteredQuery as Record<string, string>
            )

            // Keeps the rendered view, which is not a filter.
            if (isAssignedToMe) params.set('pendingMyApproval', 'true')

            window.location.href = `${ordersHref}?${params.toString()}`
          }}
        />

        {displayFilter && (
          <FilterSlider
            {...filter}
            title={labels.filtersLabel}
            clearButtonLabel={labels.clearAllLabel}
            applyButtonLabel={labels.viewResultsLabel}
            fromLabel={labels.fromLabel}
            toLabel={labels.toLabel}
            invalidDateRangeLabel={labels.invalidDateRangeLabel}
            searchInputRef={searchInputRef}
            pendingMyApproval={isAssignedToMe}
            testId="my-account-filter-slider"
          />
        )}

        {renderList()}
        {!isDesktop && !loadingView && !showApprovalError && (
          <Pagination
            page={filters.page}
            total={total}
            perPage={perPage}
            labels={labels}
          />
        )}
      </div>
    </div>
  )
}
