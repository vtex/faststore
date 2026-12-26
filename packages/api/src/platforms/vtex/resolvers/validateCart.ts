import deepEquals from 'fast-deep-equal'

import { parse } from 'cookie'
import {
  channelWhenSessionDivergesFromOrderForm,
  shouldTrustOrderFormSalesChannel,
} from '../utils/cartSalesChannel'
import {
  isLocalizationEnabled,
  rejectedSalesChannelOf,
  salesChannelSourceOf,
} from '../utils/sessionChannel'
import { mutateChannelContext, mutateLocaleContext } from '../utils/contex'
import { md5 } from '../utils/md5'
import { enhanceSkuFromOrderFormItem } from '../utils/enhanceSku'
import {
  followPriceAffectingParams,
  stampPriceAffectingParams,
} from '../utils/priceAffectingParams'
import { isNotFoundError } from '../../errors'
import {
  attachmentToPropertyValue,
  getPropertyId,
  getServiceKey,
  lineToPropertyValue,
  serviceToPropertyValue,
  VALUE_REFERENCES,
} from '../utils/propertyValue'

import type { GraphqlContext } from '..'
import type {
  IStoreOffer,
  IStoreOrder,
  IStorePropertyValue,
  IStoreSession,
  Maybe,
  MutationValidateCartArgs,
} from '../../../__generated__/schema'
import type {
  OrderForm,
  OrderFormInputItem,
  OrderFormItem,
} from '../clients/commerce/types/OrderForm'
import type { SelectedAddress } from '../clients/commerce/types/ShippingData'
import { createNewAddress } from '../utils/createNewAddress'
import { getAddressOrderForm } from '../utils/getAddressOrderForm'
import { shouldUpdateShippingData } from '../utils/shouldUpdateShippingData'
import { withGeoCoordinates } from '../utils/withGeoCoordinates'
import { parseJwt } from '../utils/cookies'
import type { SessionJwt } from '../clients/commerce/types/Session'

type Indexed<T> = T & { index?: number }

const isAttachment = (value: IStorePropertyValue) =>
  value.valueReference === VALUE_REFERENCES.attachment

const isService = (value: IStorePropertyValue) =>
  value.valueReference === VALUE_REFERENCES.service

const isLine = (value: IStorePropertyValue) =>
  value.valueReference === VALUE_REFERENCES.line

/** Checkout line (`uniqueId`) the offer mirrors; only with `preserveCartLines`. */
const getLineId = (item: IStoreOffer) => {
  const line = item.itemOffered.additionalProperty?.find(isLine)

  return typeof line?.value === 'string' ? line.value : undefined
}

/** Sorted keys of the services applied to a line; independent of their order. */
const getServiceKeys = (item: IStoreOffer) =>
  (item.itemOffered.additionalProperty ?? [])
    .filter(isService)
    .map(getServiceKey)
    .sort((a, b) => a.localeCompare(b))

/**
 * Identity segment for services. Checkout treats a unit with a service as a
 * different line from one without, so FastStore must too: otherwise the delta
 * merges them and either replicates or drops the service. Empty when the line
 * has no services, so ids of unserviced lines are unchanged.
 */
const getServiceSegment = (item: IStoreOffer) => {
  const keys = getServiceKeys(item)

  return keys.length > 0 ? `services:${keys.join('-')}` : undefined
}

/** Identity of a line without its Checkout line: what units of a SKU share. */
const getBaseId = (item: IStoreOffer) =>
  [
    item.itemOffered.sku,
    item.seller.identifier,
    item.price < 0.01 ? 'Gift' : undefined,
    item.itemOffered.additionalProperty
      ?.filter(isAttachment)
      .map(getPropertyId)
      .join('-'),
    getServiceSegment(item),
  ]
    .filter(Boolean)
    .join('::')

/**
 * The Checkout line segment is present only with `preserveCartLines`, so ids
 * of every other store are unchanged.
 */
const getId = (item: IStoreOffer) => {
  const lineId = getLineId(item)

  return lineId ? `${getBaseId(item)}::line:${lineId}` : getBaseId(item)
}

const orderFormItemToOffer = (
  item: OrderFormItem,
  index?: number
): Indexed<IStoreOffer> => ({
  listPrice: item.listPrice / 100,
  price: item.sellingPrice / 100,
  quantity: item.quantity,
  seller: { identifier: item.seller },
  itemOffered: {
    sku: item.id,
    image: [],
    name: item.name,
    additionalProperty: [
      ...item.attachments.map(attachmentToPropertyValue),
      ...(item.bundleItems ?? []).map(serviceToPropertyValue),
    ],
  },
  index,
})

const withLine = <T extends IStoreOffer>(offer: T, lineId: string): T => ({
  ...offer,
  itemOffered: {
    ...offer.itemOffered,
    additionalProperty: [
      ...(offer.itemOffered.additionalProperty ?? []).filter(
        (value) => !isLine(value)
      ),
      lineToPropertyValue(lineId),
    ],
  },
})

/**
 * A browser cart saved while `preserveCartLines` was on still carries `LINE`
 * properties after the flag is turned off. They must not split its ids.
 */
const withoutLine = <T extends IStoreOffer>(offer: T): T =>
  offer.itemOffered.additionalProperty?.some(isLine)
    ? {
        ...offer,
        itemOffered: {
          ...offer.itemOffered,
          additionalProperty: offer.itemOffered.additionalProperty.filter(
            (value) => !isLine(value)
          ),
        },
      }
    : offer

const orderFormItemToLineOffer = (
  item: OrderFormItem,
  index?: number
): Indexed<IStoreOffer> =>
  withLine(orderFormItemToOffer(item, index), item.uniqueId)

const offerToOrderItemInput = (
  offer: Indexed<IStoreOffer>
): OrderFormInputItem => ({
  quantity: offer.quantity,
  seller: offer.seller.identifier,
  id: offer.itemOffered.sku,
  index: offer.index,
  attachments: (
    offer.itemOffered.additionalProperty?.filter(isAttachment) ?? []
  ).map((attachment) => ({
    name: attachment.name,
    content: attachment.value,
  })),
  ...(offer.priceToken ? { priceToken: offer.priceToken } : {}),
})

const groupById = <T extends IStoreOffer>(offers: T[]): Map<string, T[]> =>
  offers.reduce((acc, item) => {
    const id = getId(item)

    if (!acc.has(id)) {
      acc.set(id, [])
    }

    acc.get(id)?.push(item)

    return acc
  }, new Map<string, T[]>())

const equals = (
  storeOrder: IStoreOrder,
  orderForm: OrderForm,
  preserveLines = false
) => {
  // Omit priceToken: it exists on the browser payload but not on orderForm items.
  // Compare the service segment explicitly: a browser line claiming a service
  // Checkout does not have must not be reported as "in sync". Same for the
  // Checkout line: a browser holding a `uniqueId` Checkout no longer has must
  // get the new ids, or its next validation adds that line again.
  const pick = (
    { priceToken: _, ...item }: Indexed<IStoreOffer>,
    index: number
  ) => ({
    ...item,
    itemOffered: {
      sku: item.itemOffered.sku,
    },
    services: getServiceSegment(item),
    line: getLineId(item),
    index,
  })

  const orderFormItems = orderForm.items
    .map(preserveLines ? orderFormItemToLineOffer : orderFormItemToOffer)
    .map((item, index) => pick(item, index))
  const storeOrderItems = storeOrder.acceptedOffer.map(pick)

  const isSameOrder = storeOrder.orderNumber === orderForm.orderFormId
  const orderItemsAreSync = deepEquals(orderFormItems, storeOrderItems)

  return isSameOrder && orderItemsAreSync
}

function hasChildItem(items: OrderFormItem[], itemId: string) {
  return items?.some(
    (item) =>
      item.parentItemIndex !== null &&
      item.parentItemIndex !== undefined &&
      items[item.parentItemIndex]?.id === itemId
  )
}

function hasParentItem(items: OrderFormItem[], itemId: string) {
  return items?.some(
    (item) => item.id === itemId && item.parentItemIndex !== null
  )
}

/** A line with assembly option children (by cart index). */
const isAssemblyParent = (items: OrderFormItem[], index?: number) =>
  index !== undefined && items.some((item) => item.parentItemIndex === index)

/** An assembly option parent, or one of its children (by cart index). */
const isAssemblyLine = (items: OrderFormItem[], index?: number) =>
  index !== undefined &&
  (items[index]?.parentItemIndex != null || isAssemblyParent(items, index))

/**
 * With `preserveCartLines`, map each browser line to a Checkout line.
 *
 * Checkout gives a line it split off itself (e.g. the unserviced units next to
 * a serviced one) a new `uniqueId` on every recalculation. A browser line whose
 * Checkout line is gone takes over a line of the same SKU no browser line
 * claims, so it is not added again while its replacement is removed.
 *
 * A browser line without a Checkout line is a unit the shopper just added. Fold
 * it into the first Checkout line of the same SKU that is not part of an
 * assembly, as FastStore does without the flag. If there is none, it stays new
 * and Checkout adds it as its own line.
 */
const assignCheckoutLines = (
  offers: IStoreOffer[],
  originOffers: Indexed<IStoreOffer>[],
  items: OrderFormItem[]
) => {
  const originLineIds = new Set(originOffers.map(getLineId))
  const claimed = new Set(
    offers.map(getLineId).filter((lineId) => originLineIds.has(lineId))
  )
  const isFreeLine = (origin: Indexed<IStoreOffer>, baseId: string) =>
    getBaseId(origin) === baseId && !isAssemblyLine(items, origin.index)

  const remapped = offers.map((offer) => {
    const lineId = getLineId(offer)

    if (!lineId || originLineIds.has(lineId)) {
      return offer
    }

    const baseId = getBaseId(offer)
    const target = originOffers.find(
      (origin) => isFreeLine(origin, baseId) && !claimed.has(getLineId(origin))
    )
    const targetLineId = target && getLineId(target)

    if (!targetLineId) {
      return withoutLine(offer)
    }

    claimed.add(targetLineId)

    return withLine(offer, targetLineId)
  })

  return remapped.map((offer) => {
    if (getLineId(offer)) {
      return offer
    }

    const baseId = getBaseId(offer)
    const target = originOffers.find((origin) => isFreeLine(origin, baseId))
    const targetLineId = target && getLineId(target)

    return targetLineId ? withLine(offer, targetLineId) : offer
  })
}

const joinItems = (form: OrderForm, preserveLines = false) => {
  // Checkout already decided which units are separate lines: keep them.
  if (preserveLines) {
    return form
  }

  const itemsById = form.items.reduce(
    (acc, item, idx) => {
      const id =
        hasParentItem(form.items, item.id) || hasChildItem(form.items, item.id)
          ? `${getId(orderFormItemToOffer(item))}::${idx}`
          : getId(orderFormItemToOffer(item))

      if (!acc[id]) {
        acc[id] = []
      }

      acc[id].push(item)

      return acc
    },
    {} as Record<string, OrderFormItem[]>
  )

  return {
    ...form,
    items: Object.values(itemsById).map((items) => {
      const [item] = items
      const quantity = items.reduce((acc, i) => acc + i.quantity, 0)
      const totalPrice = items.reduce(
        (acc, i) =>
          acc +
          (i?.priceDefinition?.total ??
            (i?.quantity ?? 0) * (i?.sellingPrice ?? 0)),
        0
      )

      return {
        ...item,
        quantity,
        sellingPrice: totalPrice / quantity,
      }
    }),
  }
}

/**
 * Search data for a cart line. An assembly option child (e.g. a service SKU
 * hidden from the storefront) that Search does not return is built from the
 * orderForm line instead of failing the whole cart. Any other missing SKU
 * still fails, so a product removed from the catalog keeps surfacing as an
 * error instead of a degraded cart line.
 */
const loadCartSku = (
  item: OrderFormItem,
  skuLoader: GraphqlContext['loaders']['skuLoader']
) =>
  skuLoader.load(`${item.id}-invisibleItems`).catch((error) => {
    if (isNotFoundError(error) && item.parentItemIndex != null) {
      return enhanceSkuFromOrderFormItem(item)
    }

    throw error
  })

const orderFormToCart = async (
  form: OrderForm,
  skuLoader: GraphqlContext['loaders']['skuLoader'],
  shouldSplitItem: boolean | null | undefined,
  adoptedSalesChannel: string | null | undefined,
  preserveLines: boolean,
  followed: string | null
) => {
  return {
    order: {
      orderNumber: form.orderFormId,
      acceptedOffer: form.items.map(async (item) =>
        stampPriceAffectingParams(
          {
            ...item,
            product: await loadCartSku(item, skuLoader),
            ...(preserveLines ? { lineId: item.uniqueId } : {}),
          },
          followed
        )
      ),
      shouldSplitItem,
      ...(adoptedSalesChannel ? { salesChannel: adoptedSalesChannel } : {}),
    },
    messages: form.messages.map(({ text, status }) => ({
      text,
      status: status.toUpperCase(),
    })),
  }
}

const getOrderFormEtag = (
  { items }: OrderForm,
  sessionJwt: SessionJwt | null
) => {
  // Only include critical item properties in etag to avoid false positives
  // when prices or availability change due to regionalization

  // Include:
  // - id (SKU): to detect item additions/removals
  // - quantity: to detect quantity changes
  // - seller: to detect seller changes
  // - attachments: to detect customizations/personalizations changes
  // - services: to detect services attached/removed outside FastStore. Added
  //   only when the line has services so the etag of every other line (and of
  //   carts without services) stays byte-identical to the previous algorithm.
  const criticalItems = items.map((item) => {
    const services = (item.bundleItems ?? [])
      .map(serviceToPropertyValue)
      .map(({ propertyID }) => propertyID)
      .sort((a, b) => a.localeCompare(b))

    return {
      id: item.id,
      quantity: item.quantity,
      seller: item.seller,
      attachments: item.attachments, // customizations
      ...(services.length > 0 ? { services } : {}),
    }
  })

  return md5(
    JSON.stringify({ sessionId: sessionJwt?.id ?? '', items: criticalItems })
  )
}

const setOrderFormEtag = async (
  form: OrderForm,
  commerce: GraphqlContext['clients']['commerce'],
  sessionJwt: SessionJwt | null
) => {
  try {
    const orderForm = await commerce.checkout.setCustomData({
      id: form.orderFormId,
      appId: 'faststore',
      key: 'cartEtag',
      value: getOrderFormEtag(form, sessionJwt),
    })

    return orderForm
  } catch (err) {
    console.error(
      'Error while setting custom data to orderForm.\n Make sure to add the following custom app to the orderForm: \n{"fields":["cartEtag"],"id":"faststore","major":1}.\n More info at: https://developers.vtex.com/vtex-rest-api/docs/customizable-fields-with-checkout-api'
    )

    throw err
  }
}

const getStoredEtag = (form: OrderForm) =>
  form.customData?.customApps.find((app) => app.id === 'faststore')?.fields
    ?.cartEtag

/**
 * Checks if cartEtag stored on customData is up to date
 * @description If cartEtag is not up to date, this means that
 * another system changed the cart, like Checkout UI or Order Placed
 * or another device which has the same cart open with FastStore
 */
const isOrderFormStale = (form: OrderForm, sessionJwt: SessionJwt | null) => {
  const oldEtag = getStoredEtag(form)

  if (oldEtag == null) {
    return true
  }

  const newEtag = getOrderFormEtag(form, sessionJwt)

  if (newEtag === oldEtag) {
    return false
  }

  if (isEtagFromBeforeSession(form, sessionJwt)) {
    return false
  }

  return true
}

/**
 * Checks if cartEtag was written before the vtex_session cookie existed
 * @description On a first visit, validateCart can run before the browser gets
 * vtex_session, so cartEtag is stored with an empty sessionId. The next
 * validateCart carries the session and the etag no longer matches, even though
 * nobody else touched the cart. When the items are the same, this is that race
 * and not a change made elsewhere, so the cart must not be treated as stale.
 * The first validateCart that carries the session rewrites cartEtag with it,
 * so this holds only until then. That is not necessarily the next request:
 * it is the next cart validation of that browser (cart change, page load or,
 * on v3, tab refocus).
 */
const isEtagFromBeforeSession = (
  form: OrderForm,
  sessionJwt: SessionJwt | null
) => {
  if (!sessionJwt?.id) {
    return false
  }

  const oldEtag = getStoredEtag(form)

  return oldEtag != null && oldEtag === getOrderFormEtag(form, null)
}

/**
 * Rewrites cartEtag with the real session when it was written before
 * vtex_session existed, so the empty-session etag is accepted only once
 * @description A stale orderForm never matches here: isOrderFormStale is false
 * whenever isEtagFromBeforeSession is true.
 */
const bindEtagFromBeforeSession = async (
  form: OrderForm,
  commerce: GraphqlContext['clients']['commerce'],
  sessionJwt: SessionJwt | null
) => {
  if (isEtagFromBeforeSession(form, sessionJwt)) {
    await setOrderFormEtag(form, commerce, sessionJwt)
  }
}

const clearOrderFormMessages = async (
  id: string,
  { clients: { commerce } }: GraphqlContext
) => {
  return commerce.checkout.clearOrderFormMessages({
    id,
  })
}

const updateOrderFormShippingData = async (
  orderForm: OrderForm,
  session: Maybe<IStoreSession> | undefined,
  { clients: { commerce } }: GraphqlContext
) => {
  // Stores that are not yet providing the session while validating the cart
  // should not be able to update the shipping data
  //
  // This was causing errors while validating regionalizated carts
  // because the following code was trying to change the shippingData to an undefined address/session

  if (!session) {
    return orderForm
  }

  const { updateShipping, addressChanged } = shouldUpdateShippingData(
    orderForm,
    session
  )

  if (updateShipping) {
    // Check if the orderForm address matches the one from the session
    const oldAddress = getAddressOrderForm(orderForm, session, addressChanged)

    const address =
      oldAddress ??
      createNewAddress(await withGeoCoordinates(session, commerce))

    const selectedAddresses = address as SelectedAddress[]

    const hasDeliveryWindow = session.deliveryMode?.deliveryWindow
      ? true
      : false

    if (hasDeliveryWindow) {
      // if you have a Delivery Window you have to first get the delivery window to set the desired after
      await commerce.checkout.shippingData(
        {
          id: orderForm.orderFormId,
          index: orderForm.items.length,
          deliveryMode: session.deliveryMode,
          selectedAddresses: selectedAddresses,
        },
        false
      )
    }

    return commerce.checkout.shippingData(
      {
        id: orderForm.orderFormId,
        index: orderForm.items.length,
        deliveryMode: session.deliveryMode,
        selectedAddresses: selectedAddresses,
      },
      true
    )
  }
  return orderForm
}

const getCookieCheckoutOrderNumber = (ctx: string, nameCookie: string) => {
  if (!ctx) {
    return ''
  }

  const cookies = parse(ctx)
  const cookieValue = cookies[nameCookie]
  return cookieValue ? cookieValue.split('=')[1] : ''
}

/**
 * Fetches the orderForm, omitting `sc` for existing carts so Checkout keeps the
 * SC stored on the cart (unless the session SC comes from the URL).
 *
 * Checkout only stores an SC after an items mutation with `sc`. An empty
 * orderForm fetched without `sc` may report the platform default (SC 1):
 * refetch it with the session SC instead of trusting (and adopting) it. Same
 * for an orderForm on an SC Session Manager rejected for this shopper.
 */
const getOrderForm = async (
  ctx: GraphqlContext,
  orderFormId: string | undefined,
  isUrlSalesChannel: boolean,
  rejectedSalesChannel: string | undefined
) => {
  const { commerce } = ctx.clients
  const orderForm = await commerce.checkout.orderForm({
    id: orderFormId,
    channel: ctx.storage.channel,
    preserveSalesChannel: Boolean(orderFormId) && !isUrlSalesChannel,
  })

  if (
    !orderFormId ||
    shouldTrustOrderFormSalesChannel(
      orderForm,
      ctx.storage.channel.salesChannel,
      rejectedSalesChannel
    )
  ) {
    return orderForm
  }

  return commerce.checkout.orderForm({
    id: orderFormId,
    channel: ctx.storage.channel,
  })
}

/**
 * Keep Checkout on the orderForm SC when the browser session lags behind it.
 * Only orderForms with items have a stored SC worth protecting, and a
 * URL-derived (localization) session SC always wins.
 */
const adoptOrderFormSalesChannelWhenSessionDiverges = (
  ctx: GraphqlContext,
  orderForm: OrderForm,
  canAdopt: boolean
): string | null => {
  if (!canAdopt || orderForm.items.length === 0) {
    return null
  }

  const adoptedChannel = channelWhenSessionDivergesFromOrderForm(
    ctx.storage.channel,
    orderForm.salesChannel
  )

  if (adoptedChannel) {
    mutateChannelContext(ctx, adoptedChannel)
    return orderForm.salesChannel ? String(orderForm.salesChannel) : null
  }

  return null
}

/** Return a cart only when an SC was adopted (so the client can sync session). */
const cartWhenSalesChannelAdoptedOrNull = (
  form: OrderForm,
  skuLoader: GraphqlContext['loaders']['skuLoader'],
  shouldSplitItem: boolean | null | undefined,
  adoptedSalesChannel: string | null,
  preserveLines: boolean,
  followed: string | null
) => {
  if (!adoptedSalesChannel) {
    return null
  }

  return orderFormToCart(
    form,
    skuLoader,
    shouldSplitItem,
    adoptedSalesChannel,
    preserveLines,
    followed
  )
}

/**
 * Cart for a validation that wrote nothing. With `preserveCartLines`, the
 * browser may still hold Checkout lines renewed meanwhile: hand it the current
 * ones, or its next validation would not find them.
 */
const cartWhenItemsUnchanged = (
  order: IStoreOrder,
  form: OrderForm,
  skuLoader: GraphqlContext['loaders']['skuLoader'],
  shouldSplitItem: boolean | null | undefined,
  adoptedSalesChannel: string | null,
  preserveLines: boolean,
  followed: string | null
) => {
  if (preserveLines && !equals(order, form, preserveLines)) {
    return orderFormToCart(
      form,
      skuLoader,
      shouldSplitItem,
      adoptedSalesChannel,
      preserveLines,
      followed
    )
  }

  return cartWhenSalesChannelAdoptedOrNull(
    form,
    skuLoader,
    shouldSplitItem,
    adoptedSalesChannel,
    preserveLines,
    followed
  )
}

/** Item changes that bring the orderForm in line with the browser cart. */
const getItemChanges = (
  acceptedOffer: IStoreOffer[],
  orderForm: OrderForm,
  preserveLines: boolean
) => {
  // Step2: Process items from both browser and checkout so they have the same shape
  const originOffers = orderForm.items.map(
    preserveLines ? orderFormItemToLineOffer : orderFormItemToOffer
  )
  const browserItemsById = groupById(
    preserveLines
      ? assignCheckoutLines(acceptedOffer, originOffers, orderForm.items)
      : acceptedOffer.map(withoutLine)
  )
  const originItemsById = groupById(originOffers)
  const originItems = Array.from(originItemsById.entries()) // items on the VTEX platform backend
  const browserItems = Array.from(browserItemsById.entries()) // items on the user's browser

  // Step3: Compute delta changes
  const { itemsToAdd, itemsToUpdate } = browserItems.reduce(
    (acc, [id, items]) => {
      const maybeOriginItem = originItemsById.get(id)

      // Adding new items to cart
      if (!maybeOriginItem) {
        items.forEach((item) => acc.itemsToAdd.push(item))

        return acc
      }

      // Update existing items
      const [head, ...tail] = maybeOriginItem

      // With preserveCartLines, look at this line only: a unit of the same SKU
      // that has no services must still accept quantity edits.
      const isAssembly = preserveLines
        ? isAssemblyLine(orderForm.items, head.index)
        : hasParentItem(orderForm.items, head.itemOffered.sku) ||
          hasChildItem(orderForm.items, head.itemOffered.sku)

      const totalQuantity = items.reduce((acc, curr) => acc + curr.quantity, 0)

      // An assembly parent follows the shopper's quantity, as on Checkout,
      // which scales its children along. Children keep Checkout's quantity.
      if (isAssembly) {
        acc.itemsToUpdate.push(
          preserveLines && isAssemblyParent(orderForm.items, head.index)
            ? { ...head, quantity: totalQuantity }
            : head
        )

        return acc
      }

      // set total quantity to first item
      acc.itemsToUpdate.push({
        ...head,
        quantity: totalQuantity,
      })

      // Remove all the rest
      tail.forEach((item) => acc.itemsToUpdate.push({ ...item, quantity: 0 }))

      return acc
    },
    {
      itemsToAdd: [] as Indexed<IStoreOffer>[],
      itemsToUpdate: [] as Indexed<IStoreOffer>[],
    }
  )

  const itemsToDelete = originItems
    .filter(([id]) => !browserItemsById.has(id))
    .flatMap(([, items]) => items.map((item) => ({ ...item, quantity: 0 })))

  // Any items write makes Checkout recalculate, which renews the `uniqueId` of
  // lines it split off itself. With preserveCartLines, writing lines that did
  // not change would hand the browser new ids on every validation, forever.
  const changedItems = preserveLines
    ? itemsToUpdate.filter(
        (item) =>
          item.index === undefined ||
          orderForm.items[item.index]?.quantity !== item.quantity
      )
    : itemsToUpdate

  return [...itemsToAdd, ...changedItems, ...itemsToDelete].map(
    offerToOrderItemInput
  )
}

/**
 * This resolver implements the optimistic cart behavior. The main idea in here
 * is that we receive a cart from the UI (as query params) and we validate it with
 * the commerce platform. If the cart is valid, we return null, if the cart is
 * invalid according to the commerce platform, we return the new cart the UI should use
 * instead.
 *
 * The algorithm is something like:
 * 1. Fetch orderForm from VTEX
 * 2. Compute delta changes between the orderForm and the UI's cart
 * 3. Update the orderForm in VTEX platform accordingly
 * 4. If any changes were made, send to the UI the new cart. Null otherwise
 */
export const validateCart = async (
  _: unknown,
  { cart: { order }, session, priceAffectingParams }: MutationValidateCartArgs,
  ctx: GraphqlContext
) => {
  const followed = followPriceAffectingParams(priceAffectingParams)
  const orderFormIdFromCookie = getCookieCheckoutOrderNumber(
    ctx.headers.cookie,
    'checkout.vtex.com'
  )
  const {
    clients: { commerce },
    loaders: { skuLoader },
  } = ctx
  const preserveLines = Boolean(ctx.storage.flags?.preserveCartLines)

  const channel = session?.channel
  const locale = session?.locale
  // Localization derives the SC from the URL: never omit `sc` nor adopt.
  const isUrlSalesChannel =
    salesChannelSourceOf(channel, {
      localizationEnabled: isLocalizationEnabled(ctx.discoveryConfig),
    }) === 'url'
  const rejectedSalesChannel = rejectedSalesChannelOf(channel)

  if (channel) {
    mutateChannelContext(ctx, channel)
  }

  if (locale) {
    mutateLocaleContext(ctx, locale)
  }

  // Step1: Get OrderForm from VTEX Commerce.
  // For existing carts (`orderFormId` present), omit `sc` on the first GET so
  // Checkout keeps the orderForm's current sales channel. Passing a stale
  // session SC (e.g. after Quick Order) would recalculate the cart and drop
  // items only available in the orderForm's trade policy. New carts still
  // send `sc` from the session (see commerce.checkout.orderForm).
  const orderForm = await getOrderForm(
    ctx,
    orderFormIdFromCookie || undefined,
    isUrlSalesChannel,
    rejectedSalesChannel
  )
  const orderNumber = orderForm.orderFormId

  // Clear messages so it doesn't keep populating toasts on a loop
  // In the next validateCart mutation it will only have messages if a new message is created on orderForm
  if (orderForm.messages.length !== 0) {
    await clearOrderFormMessages(orderNumber, ctx)
  }

  const sessionCookie = parse(ctx?.headers?.cookie ?? '')?.vtex_session
  const sessionJwt = parseJwt(sessionCookie)

  const { acceptedOffer, shouldSplitItem } = order

  // Step1.5: Check if another system changed the orderForm with this orderNumber
  // If so, this means the user interacted with this cart elsewhere and expects
  // to see this new cart state instead of what's stored on the user's browser.
  const isStale = isOrderFormStale(orderForm, sessionJwt)

  if (isStale) {
    // Adopt the orderForm SC so subsequent checkout calls (etag, etc.) stay
    // on the trade policy that actually owns the items.
    const adoptedSalesChannel = adoptOrderFormSalesChannelWhenSessionDiverges(
      ctx,
      orderForm,
      !isUrlSalesChannel
    )

    // Load the lines before writing the etag. If one fails, the etag stays
    // stale, so the next validation returns this cart again instead of
    // applying the browser cart (possibly empty) over it.
    if (orderNumber) {
      await Promise.all(
        orderForm.items.map((item) => loadCartSku(item, skuLoader))
      )
    }

    const newOrderForm = await setOrderFormEtag(
      orderForm,
      commerce,
      sessionJwt
    ).then((form) => joinItems(form, preserveLines))
    if (orderNumber) {
      return orderFormToCart(
        newOrderForm,
        skuLoader,
        shouldSplitItem,
        adoptedSalesChannel,
        preserveLines,
        followed
      )
    }
  }

  // Keep Checkout on the orderForm trade policy when the browser session still
  // has a stale SC (Quick Order). Refetching with `sc=session` would wipe
  // items that exist only on the orderForm's sales channel.
  const adoptedSalesChannel = adoptOrderFormSalesChannelWhenSessionDiverges(
    ctx,
    orderForm,
    !isUrlSalesChannel
  )

  const changes = getItemChanges(acceptedOffer, orderForm, preserveLines)

  // Check if shippingData needs to be updated
  const { updateShipping } = session
    ? shouldUpdateShippingData(orderForm, session)
    : { updateShipping: false }

  // If there are no item/shipping changes: still return the cart when we
  // adopted the orderForm SC so the client can align `fs::session`.
  if (changes.length === 0 && !updateShipping) {
    // With changes, the etag is rewritten below.
    await bindEtagFromBeforeSession(orderForm, commerce, sessionJwt)

    return cartWhenItemsUnchanged(
      order,
      orderForm,
      skuLoader,
      shouldSplitItem,
      adoptedSalesChannel,
      preserveLines,
      followed
    )
  }

  // Step4: Apply delta changes to order form
  let updatedOrderForm: OrderForm

  if (changes.length > 0) {
    // Update items first if there are changes
    updatedOrderForm = await commerce.checkout
      .updateOrderFormItems({
        id: orderForm.orderFormId,
        orderItems: changes,
        shouldSplitItem,
      })
      .then((form: OrderForm) =>
        updateOrderFormShippingData(form, session, ctx)
      )
  } else {
    // Only update shippingData if there are no item changes
    updatedOrderForm = await updateOrderFormShippingData(
      orderForm,
      session,
      ctx
    )
  }

  // Continue with marketingData, clientPreferencesData (locale), and etag updates.
  updatedOrderForm = await Promise.resolve(updatedOrderForm)
    // update marketingData
    .then((form: OrderForm) => {
      if (session?.marketingData) {
        const updatedMarketingData = {
          ...form.marketingData,
          ...session.marketingData,
        }

        return commerce.checkout.marketingData({
          id: orderForm.orderFormId,
          marketingData: updatedMarketingData,
        })
      }

      return form
    })

    // update session locale to orderForm clientPreferencesData when there are changes (same pattern as storePreferencesData)
    .then((form: OrderForm) => {
      if (locale && form.clientPreferencesData?.locale !== locale) {
        return commerce.checkout.clientPreferencesData({
          id: form.orderFormId,
          clientPreferencesData: {
            ...form.clientPreferencesData,
            locale,
          },
        })
      }
      return form
    })
    // update orderForm etag so we know last time we touched this orderForm
    .then((form: OrderForm) => setOrderFormEtag(form, commerce, sessionJwt))
    .then((form) => joinItems(form, preserveLines))

  const equalMessages = deepEquals(
    orderForm.messages,
    updatedOrderForm.messages
  )

  // Step5: If no changes detected before/after updating orderForm, the order is validated
  if (equals(order, updatedOrderForm, preserveLines) && equalMessages) {
    return cartWhenSalesChannelAdoptedOrNull(
      updatedOrderForm,
      skuLoader,
      shouldSplitItem,
      adoptedSalesChannel,
      preserveLines,
      followed
    )
  }

  // Step6: There were changes, convert orderForm to StoreCart
  return orderFormToCart(
    updatedOrderForm,
    skuLoader,
    shouldSplitItem,
    adoptedSalesChannel,
    preserveLines,
    followed
  )
}
