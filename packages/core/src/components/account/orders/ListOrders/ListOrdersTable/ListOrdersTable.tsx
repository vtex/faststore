import { Icon, IconButton } from '@faststore/ui'

import { useRouter } from 'next/router'
import { useEffect, useRef, useState } from 'react'

import StatusBadge from 'src/components/account/components/StatusBadge'
import { useFormatPrice } from 'src/components/account/utils/useFormatPrice'
import { useLink } from 'src/sdk/ui/useLink'
import useScreenResize from 'src/sdk/ui/useScreenResize'
import { ExpandButton } from './ExpandButton/ExpandButton'

import type { ServerListOrdersQueryQuery } from '@generated/graphql'
import type { ListOrdersSectionLabels } from '../listOrdersLabels'
import {
  pickOrderStatusCmsLabels,
  resolveListOrdersLabels,
} from '../listOrdersLabels'
import {
  sendAssignedOrdersEvent,
  settleWithin,
} from '../sendAssignedOrdersEvent'

const MAX_ITEM_FIELDS = 5
/** Longest wait for the select event before the order opens anyway. */
const SELECT_EVENT_MAX_WAIT_MS = 300
/** How long a repeat activation of the row that just opened is ignored. */
export const REPEAT_OPEN_GUARD_MS = 1000
const MAX_ORDER_FIELDS = 5

function formatOrderDate(date: string, locale: string) {
  return new Date(date).toLocaleDateString(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
}

type ListOrdersTableProps = {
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
  /** The rows are the *Assigned to me* view: selecting one is tracked. */
  isAssignedToMe?: boolean
  /** The signed-in user's org unit; `null` when unknown. */
  userUnitId?: string | null
}

/**
 * Whether the order belongs to an org unit other than the user's. Unknown on
 * either side counts as the same unit, so the event never overstates it.
 */
function isOtherOrgUnit(
  orderUnitId: string | null | undefined,
  userUnitId: string | null | undefined
): boolean {
  return Boolean(orderUnitId && userUnitId && orderUnitId !== userUnitId)
}

export function Pagination({
  page,
  total,
  perPage,
  labels: labelsProp,
}: {
  page: number
  total: number
  perPage: number
  labels?: ListOrdersSectionLabels
}) {
  const labels = resolveListOrdersLabels(labelsProp)
  const { resolveLink } = useLink()
  const ordersHref = resolveLink('/pvt/account/orders') ?? '/pvt/account/orders'
  const totalPages = Math.ceil(total / perPage)
  const firstIndexLabel = page === 1 ? 1 : (page - 1) * perPage + 1
  const lastIndexLabel =
    total > firstIndexLabel + perPage - 1
      ? firstIndexLabel + perPage - 1
      : total

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams(window.location.search)
    if (newPage === 1 || newPage === 0) {
      params.delete('page')
    } else {
      params.set('page', String(newPage))
    }
    window.location.href = `${ordersHref}${params.toString() ? `?${params}` : ''}`
  }

  return (
    <div data-fs-list-orders-table-pagination>
      <p>{`${firstIndexLabel} — ${lastIndexLabel} ${labels.paginationOfLabel} ${total}`}</p>
      <IconButton
        size="small"
        variant="tertiary"
        disabled={page === 1}
        onClick={() => handlePageChange(page - 1)}
        icon={<Icon name="CaretLeft" />}
        aria-label={labels.previousPageLabel}
      />
      <IconButton
        size="small"
        variant="tertiary"
        disabled={page === totalPages}
        onClick={() => handlePageChange(page + 1)}
        icon={<Icon name="CaretRight" />}
        aria-label={labels.nextPageLabel}
      />
    </div>
  )
}

export default function ListOrdersTable({
  listOrders,
  total,
  perPage,
  filters,
  labels: labelsProp,
  isAssignedToMe = false,
  userUnitId = null,
}: Readonly<
  ListOrdersTableProps & {
    labels?: ListOrdersSectionLabels
  }
>) {
  const labels = resolveListOrdersLabels(labelsProp)
  const statusLabels = pickOrderStatusCmsLabels(labels)
  const { isDesktop } = useScreenResize()
  const { locale } = useRouter()
  const formatPrice = useFormatPrice()

  // The order being opened. A double click or a repeated Enter on that row
  // sends the select event once; another row replaces it, so the last row
  // picked is the one that opens. Cleared shortly after the navigation
  // starts, so a cancelled navigation (Esc, Stop) leaves every row working.
  const openingOrderIdRef = useRef<string | null>(null)
  // Stops watching for other actions while the select event is on its way.
  const stopWatchingRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    // A page restored from the back-forward cache keeps the ref: clear it so
    // the rows open again at once.
    const resetOpening = () => {
      openingOrderIdRef.current = null
    }

    window.addEventListener('pageshow', resetOpening)

    return () => {
      window.removeEventListener('pageshow', resetOpening)
      // Unmounted (e.g. a tab switch shows the loader): drop a pending open.
      stopWatchingRef.current?.()
      openingOrderIdRef.current = null
    }
  }, [])

  const [expandedRows, setExpandedRows] = useState<
    Record<string, { item: boolean; order: boolean }>
  >({})

  const handleToggle = (orderId: string, type: 'item' | 'order') => {
    setExpandedRows((prev) => ({
      ...prev,
      [orderId]: {
        ...prev[orderId],
        [type]: !prev[orderId]?.[type],
      },
    }))
  }

  return (
    <>
      <table data-fs-list-orders-table>
        <tbody data-fs-list-orders-table-body>
          {listOrders.list.map((item) => {
            const orderLevel =
              item?.customFields?.find(({ type }) => type === 'order')?.value ||
              []
            const itemLevel =
              item?.customFields?.find(({ type }) => type === 'item')?.value ||
              []

            const hasOrderOrItemCustomFields =
              (orderLevel && orderLevel.length > 0) ||
              (itemLevel && itemLevel.length > 0)

            const isItemFieldsExpanded =
              expandedRows[item.orderId]?.item || false
            const isOrderFieldsExpanded =
              expandedRows[item.orderId]?.order || false

            const {
              displayed: displayedItemLevel,
              shouldShowButton: shouldShowViewMoreButtonToItemsFields,
            } = getLevel({
              level: itemLevel,
              isExpanded: isItemFieldsExpanded,
              max: MAX_ITEM_FIELDS,
            })

            const {
              displayed: displayedOrderLevel,
              shouldShowButton: shouldShowViewMoreButtonToOrderFields,
            } = getLevel({
              level: orderLevel,
              isExpanded: isOrderFieldsExpanded,
              max: MAX_ORDER_FIELDS,
            })

            const orderUrl = `/pvt/account/orders/${item.orderId}`
            const shippingEstimatedDate = item.ShippingEstimatedDate
              ? formatOrderDate(item.ShippingEstimatedDate, locale)
              : '-'
            const creationDate = item.creationDate
              ? formatOrderDate(item.creationDate, locale)
              : '-'
            const totalPrice = formatPrice(item.totalValue, item.currencyCode)
            const deliveryBy = item.ShippingEstimatedDate
              ? `${labels.deliveryByLabel} ${formatOrderDate(
                  item.ShippingEstimatedDate,
                  locale
                )}`
              : '-'

            // Shown only when the listing names the org unit: the id alone
            // means nothing to the user.
            const orgUnitName = item.orgUnit?.name
            const orgUnitLine = orgUnitName
              ? `${labels.orgUnitLabel}: ${orgUnitName}`
              : null

            const additionalInfoIdOrder = `additional-info-${item.orderId}-order`
            const additionalInfoIdItem = `additional-info-${item.orderId}-item`

            const openOrder = (row: HTMLElement) => {
              if (!isAssignedToMe) {
                window.location.href = orderUrl
                return
              }

              if (openingOrderIdRef.current === item.orderId) return
              stopWatchingRef.current?.()
              openingOrderIdRef.current = item.orderId

              // A click or key press outside this row while the event is on
              // its way (a tab, a page, a filter, another row) starts another
              // navigation. That one wins, as when rows navigated at once.
              const cancelOnOtherAction = (event: Event) => {
                if (
                  event.target instanceof Node &&
                  row.contains(event.target)
                ) {
                  return
                }

                if (openingOrderIdRef.current === item.orderId) {
                  openingOrderIdRef.current = null
                }
                stopWatching()
              }
              const stopWatching = () => {
                document.removeEventListener('click', cancelOnOtherAction, true)
                document.removeEventListener(
                  'keydown',
                  cancelOnOtherAction,
                  true
                )
                if (stopWatchingRef.current === stopWatching) {
                  stopWatchingRef.current = null
                }
              }

              // Added during this click or key press, so they only see the
              // ones that come after it.
              document.addEventListener('click', cancelOnOtherAction, true)
              document.addEventListener('keydown', cancelOnOtherAction, true)
              stopWatchingRef.current = stopWatching

              // The event goes out before the page starts to unload. The send
              // never rejects and the wait is capped, so the order always
              // opens, even when the analytics chunk stalls.
              const sent = sendAssignedOrdersEvent({
                name: 'assigned_orders_select_order',
                params: {
                  order_id: item.orderId,
                  is_other_org_unit: isOtherOrgUnit(
                    item.orgUnit?.id,
                    userUnitId
                  ),
                },
              })

              void settleWithin(sent, SELECT_EVENT_MAX_WAIT_MS).then(() => {
                stopWatching()

                // Something else was picked meanwhile: that one wins.
                if (openingOrderIdRef.current !== item.orderId) return

                window.location.href = orderUrl
                setTimeout(() => {
                  if (openingOrderIdRef.current === item.orderId) {
                    openingOrderIdRef.current = null
                  }
                }, REPEAT_OPEN_GUARD_MS)
              })
            }

            const handleRowClick = (e: React.MouseEvent<HTMLElement>) => {
              openOrder(e.currentTarget)
            }

            const handleRowKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                openOrder(e.currentTarget)
              }
            }

            return (
              <tr
                data-fs-list-orders-table-row
                key={item.orderId}
                onClick={handleRowClick}
                onKeyDown={handleRowKeyDown}
                tabIndex={0}
                aria-label={`View order ${item.orderId} details`}
              >
                <td data-fs-list-orders-table-cell>
                  <div data-fs-list-orders-table-product-info-main>
                    <p
                      data-fs-list-orders-table-product-info-order-id
                      title={`ID: ${item.orderId || '-'}`}
                    >
                      {item.orderId || '-'}
                    </p>
                    <p
                      data-fs-list-orders-table-product-info-order-total
                      title={`Total: ${totalPrice}`}
                    >
                      Total: {totalPrice}
                    </p>
                    {/* Mobile has no order-fields column, so the org unit
                        sits under the total there. */}
                    {!isDesktop && orgUnitLine && (
                      <p
                        data-fs-list-orders-table-product-info-org-unit
                        title={orgUnitLine}
                      >
                        {orgUnitLine}
                      </p>
                    )}
                  </div>
                </td>

                {isDesktop && (
                  <>
                    <td data-fs-list-orders-table-cell>
                      <div data-fs-list-orders-table-product-info>
                        <p data-fs-list-orders-table-product-info-label>
                          {labels.placedOnLabel}
                        </p>
                        <p
                          data-fs-list-orders-table-product-info-value
                          title={creationDate}
                        >
                          {creationDate}
                        </p>
                      </div>
                      {hasOrderOrItemCustomFields && (
                        <div data-fs-list-orders-table-product-info>
                          <p data-fs-list-orders-table-product-info-label>
                            {labels.deliveryByLabel}
                          </p>
                          <p
                            data-fs-list-orders-table-product-info-value
                            title={shippingEstimatedDate}
                          >
                            {shippingEstimatedDate}
                          </p>
                        </div>
                      )}
                    </td>
                    <td data-fs-list-orders-table-cell>
                      {orgUnitLine && (
                        <p
                          data-fs-list-orders-table-product-info-org-unit
                          title={orgUnitLine}
                        >
                          {orgUnitLine}
                        </p>
                      )}
                      {hasOrderOrItemCustomFields && (
                        <>
                          {displayedOrderLevel.length > 0 && (
                            <p
                              data-fs-list-orders-table-product-info-label
                              id={additionalInfoIdOrder}
                            >
                              Order fields
                            </p>
                          )}
                          {displayedOrderLevel.map(
                            (field: string, idx: number) => (
                              <p
                                key={field + idx}
                                data-fs-list-orders-table-product-info-order
                                title={field}
                                aria-owns={additionalInfoIdOrder}
                              >
                                {field}
                              </p>
                            )
                          )}
                          {shouldShowViewMoreButtonToOrderFields && (
                            <ExpandButton
                              ariaControls={additionalInfoIdOrder}
                              isExpanded={isOrderFieldsExpanded}
                              count={orderLevel.length - MAX_ORDER_FIELDS}
                              viewAllLabel={labels.viewAllLabel}
                              viewLessLabel={labels.viewLessLabel}
                              onToggle={() =>
                                handleToggle(item.orderId, 'order')
                              }
                            />
                          )}
                        </>
                      )}
                    </td>
                    <td data-fs-list-orders-table-cell>
                      {hasOrderOrItemCustomFields && (
                        <>
                          {displayedItemLevel.length > 0 && (
                            <p
                              data-fs-list-orders-table-product-info-label
                              id={additionalInfoIdItem}
                            >
                              Item fields
                            </p>
                          )}
                          {displayedItemLevel.map(
                            (field: string, idx: number) => (
                              <p
                                key={field + idx}
                                data-fs-list-orders-table-product-info-item
                                title={field}
                                aria-owns={additionalInfoIdItem}
                              >
                                {field}
                              </p>
                            )
                          )}
                          {shouldShowViewMoreButtonToItemsFields && (
                            <ExpandButton
                              ariaControls={additionalInfoIdItem}
                              isExpanded={isItemFieldsExpanded}
                              count={itemLevel.length - MAX_ITEM_FIELDS}
                              viewAllLabel={labels.viewAllLabel}
                              viewLessLabel={labels.viewLessLabel}
                              onToggle={() =>
                                handleToggle(item.orderId, 'item')
                              }
                            />
                          )}
                        </>
                      )}
                    </td>
                  </>
                )}

                <td data-fs-list-orders-table-cell>
                  <StatusBadge
                    status={item.status}
                    statusFallback={item.statusDescription}
                    statusLabels={statusLabels}
                  />
                  {!isDesktop && <p>{deliveryBy}</p>}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {isDesktop && (
        <Pagination
          page={filters.page}
          total={total}
          perPage={perPage}
          labels={labels}
        />
      )}
    </>
  )
}

function getLevel({
  level,
  isExpanded,
  max,
}: {
  level: string[]
  isExpanded?: boolean
  max: number
}) {
  const shouldShowButton = level.length > max
  const displayed = isExpanded ? level : level.slice(0, max)

  return { displayed, shouldShowButton }
}
