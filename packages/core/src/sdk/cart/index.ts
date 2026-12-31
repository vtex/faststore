import type { Cart as SDKCart, CartItem as SDKCartItem } from '@faststore/sdk'
import { createCartStore } from '@faststore/sdk'
import { useMemo } from 'react'

import { gql } from '@generated'
import type {
  CartItemFragment,
  CartMessageFragment,
  IStoreOffer,
  ValidateCartMutationMutation,
  ValidateCartMutationMutationVariables,
} from '@generated/graphql'

import storeConfig from '../../../discovery.config'
import { request } from '../graphql/request'
import {
  hasValidatedSessionStore,
  sessionStore,
  toSessionInput,
} from '../session'
import { syncSessionWithValidatedCart } from '../session/syncSalesChannelFromOrderForm'
import { createValidationStore, useStore } from '../useStore'
import {
  isGift as isPriceGift,
  lineTotal,
  lineTotalWithTaxes,
  subtotalAmount,
} from './priceLine'
import { applyPriceMock } from './priceMock'
import { reconcileCart } from './reconcileCart'
import { waitForSessionValidated } from './waitForSessionValidated'

export interface CartItem
  extends SDKCartItem,
    Omit<CartItemFragment, 'isGift' | 'priceToken' | 'priceState'> {
  isGift?: boolean | null
  priceToken?: string | null
  priceState?: CartItemFragment['priceState']
}

export interface Cart extends SDKCart<CartItem> {
  messages?: CartMessageFragment[]
  shouldSplitItem?: boolean
}

export const ValidateCartMutation = gql(`
  mutation ValidateCartMutation($cart: IStoreCart!, $session: IStoreSession!) {
    validateCart(cart: $cart, session: $session) {
      order {
        orderNumber
        salesChannel
        acceptedOffer {
          ...CartItem
        }
        shouldSplitItem
      }
      messages {
        ...CartMessage
      }
    }
  }

  fragment CartMessage on StoreCartMessage {
    text
    status
  }

  fragment CartItem on StoreOffer {
    seller {
      identifier
    }
    quantity
    price
    priceWithTaxes
    listPrice
    listPriceWithTaxes
    isGift
    priceToken
    priceState {
      available
      reasonKey
    }
    itemOffered {
      ...CartProductItem
    }
  }

  fragment CartProductItem on StoreProduct {
    sku
    name
    unitMultiplier
    image {
      url
      alternateName
    }
    brand {
      name
    }
    isVariantOf {
      productGroupID
      name
      skuVariants {
        activeVariations
        slugsMap
        availableVariations
      }
    }
    gtin
    additionalProperty {
      propertyID
      name
      value
      valueReference
    }
  }
`)

const isGift = (item: CartItem) => {
  if (storeConfig.experimental?.useIsGiftFromOrderForm) {
    return item?.isGift ?? false
  }

  return isPriceGift(item)
}

const getItemId = (item: Pick<CartItem, 'itemOffered' | 'seller' | 'price'>) =>
  [
    item.itemOffered.sku,
    item.seller.identifier,
    item.itemOffered.additionalProperty
      ?.map(({ propertyID }) => propertyID)
      .join('-'),
  ]
    .filter(Boolean)
    .join('::')

const validateCart = async (cart: Cart): Promise<Cart | null> => {
  await waitForSessionValidated(hasValidatedSessionStore)

  const { validateCart: validated = null } = await request<
    ValidateCartMutationMutation,
    ValidateCartMutationMutationVariables
  >(ValidateCartMutation, {
    // The session loaded from IndexedDB skips `sessionStore.set`, so it may
    // still carry UI state persisted by an older version
    session: toSessionInput(sessionStore.read()),
    cart: {
      order: {
        orderNumber: cart.id,
        shouldSplitItem: cart.shouldSplitItem,
        acceptedOffer: cart.items.map(
          ({
            price,
            listPrice,
            seller,
            quantity,
            itemOffered,
            priceToken,
          }): IStoreOffer => {
            return {
              price,
              listPrice,
              seller,
              quantity,
              priceToken,
              itemOffered: {
                sku: itemOffered.sku,
                image: itemOffered.image,
                name: itemOffered.name,
                additionalProperty: itemOffered.additionalProperty,
              },
            }
          }
        ),
      },
    },
  })

  syncSessionWithValidatedCart(
    {
      adoptedSalesChannel: validated?.order?.salesChannel,
      // `null` means the browser cart is already valid.
      itemCount: (validated ? validated.order.acceptedOffer : cart.items)
        .length,
    },
    () => sessionStore.read(),
    (session) => sessionStore.setSilent(session)
  )

  return (
    validated && {
      id: validated.order.orderNumber,
      items: validated.order.acceptedOffer.map((item) => ({
        ...item,
        id: getItemId(item),
      })),
      messages: validated.messages,
      shouldSplitItem: validated.order.shouldSplitItem,
    }
  )
}

const [validationStore, onValidate] = createValidationStore(validateCart)
const defaultCartStore = createCartStore<Cart>(
  storeConfig.cart,
  onValidate,
  'fs::cart',
  { reconcile: reconcileCart }
)

export const cartStore = {
  ...defaultCartStore,
  addItem: (item: Omit<CartItem, 'id'>) => {
    const cartItem = {
      ...item,
      id: getItemId(item),
    }

    defaultCartStore.addItem(cartItem)
  },
}

export const useCart = (
  { useUnitMultiplier } = { useUnitMultiplier: false }
) => {
  const cart = useStore(cartStore)
  const isValidating = useStore(validationStore)

  return useMemo(() => {
    const sourceItems = applyPriceMock(cart.items)
    const cartTotals = sourceItems.reduce(
      (totals, curr) => {
        totals.total += lineTotal(curr)
        totals.totalWithTaxes += lineTotalWithTaxes(curr)

        const quantityMultiplier = useUnitMultiplier
          ? curr.quantity * (curr?.itemOffered?.unitMultiplier ?? 1)
          : curr.quantity

        totals.totalItems += isGift(curr) ? 0 : quantityMultiplier
        totals.subTotal += subtotalAmount(
          curr,
          curr.listPrice * quantityMultiplier
        )
        totals.subTotalWithTaxes += subtotalAmount(
          curr,
          curr.listPriceWithTaxes * quantityMultiplier
        )

        return totals
      },
      {
        totalItems: 0,
        total: 0,
        subTotal: 0,
        totalWithTaxes: 0,
        subTotalWithTaxes: 0,
      }
    )

    return {
      ...cart,
      ...cartTotals,
      isValidating,
      messages: cart.messages,
      gifts: sourceItems.filter((item) => isGift(item)),
      items: sourceItems.filter((item) => !isGift(item)),
      totalUniqueItems: sourceItems.length,
    }
  }, [cart, isValidating, useUnitMultiplier])
}
