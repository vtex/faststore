import type {
  AddToCartEvent,
  CurrencyCode,
  RemoveFromCartEvent,
} from '@faststore/sdk'
import {
  CartItem as UICartItem,
  CartItemImage as UICartItemImage,
  CartItemSummary as UICartItemSummary,
} from '@faststore/ui'
import { useCallback, useMemo } from 'react'

import { Image } from 'src/components/ui/Image'
import CartPriceNotice from 'src/components/cart/CartPriceNotice'
import type { AnalyticsItem } from 'src/sdk/analytics/types'
import type { CartItem as ICartItem } from 'src/sdk/cart'
import { cartStore } from 'src/sdk/cart'
import { useRemoveButton } from 'src/sdk/cart/useRemoveButton'
import {
  DEFAULT_CART_PRICE_MESSAGES,
  formatCartLinePrice,
} from 'src/sdk/cart/priceLine'
import type { CartPriceMessages } from 'src/sdk/cart/priceLine'
import { priceChangeNotice, previousShownPrice } from 'src/sdk/cart/shownPrice'
import { usePriceFormatter } from 'src/sdk/product/useFormattedPrice'
import { useSession } from 'src/sdk/session'

function useCartItemEvent() {
  const {
    currency: { code },
  } = useSession()

  const sendCartItemEvent = useCallback(
    (item: Props['item'], quantity: number) => {
      const quantityDelta = quantity - item.quantity

      import('@faststore/sdk').then(({ sendAnalyticsEvent }) => {
        return sendAnalyticsEvent<
          AddToCartEvent<AnalyticsItem> | RemoveFromCartEvent<AnalyticsItem>
        >({
          name: quantityDelta > 0 ? 'add_to_cart' : 'remove_from_cart',
          params: {
            currency: code as CurrencyCode,
            // TODO: In the future, we can explore more robust ways of
            // calculating the value (gift items, discounts, etc.).
            value: item.price * Math.abs(quantityDelta),
            items: [
              {
                item_id: item.itemOffered.isVariantOf.productGroupID,
                item_name: item.itemOffered.isVariantOf.name,
                item_brand: item.itemOffered.brand.name,
                item_variant: item.itemOffered.sku,
                quantity: Math.abs(quantityDelta),
                price: item.price,
                discount: item.listPrice - item.price,
                currency: code as CurrencyCode,
                item_variant_name: item.itemOffered.name,
                product_reference_id: item.itemOffered.gtin,
              },
            ],
          },
        })
      })
    },
    [code]
  )

  return useMemo(() => ({ sendCartItemEvent }), [sendCartItemEvent])
}

interface Props {
  item: ICartItem
  useUnitMultiplier?: boolean
  taxesConfiguration?: {
    usePriceWithTaxes?: boolean
    taxesLabel?: string
  }
  priceMessages?: CartPriceMessages
}

function CartItem({
  item,
  useUnitMultiplier = false,
  taxesConfiguration,
  priceMessages = DEFAULT_CART_PRICE_MESSAGES,
}: Readonly<Props>) {
  const btnProps = useRemoveButton(item)

  const { sendCartItemEvent } = useCartItemEvent()

  const onQuantityChange = useCallback(
    (quantity: number) => {
      sendCartItemEvent(item, quantity)

      cartStore.updateItemQuantity(item.id, quantity)
    },
    [item, sendCartItemEvent]
  )

  const skuActiveVariants =
    item.itemOffered.isVariantOf.skuVariants.activeVariations
  const activeVariations = Object.keys(skuActiveVariants).map((key) => ({
    label: key,
    option: skuActiveVariants[key],
  }))

  const price = taxesConfiguration?.usePriceWithTaxes
    ? item.priceWithTaxes
    : item.price

  const priceUnavailable = item.priceState?.available === false
  const previous = priceUnavailable
    ? undefined
    : previousShownPrice(item.itemOffered.sku, price)
  const formatPrice = usePriceFormatter()
  const formattedCurrent = formatPrice(price)
  const formattedPrevious = formatPrice(previous ?? price)
  const notice =
    priceChangeNotice(previous, price, (value) =>
      value === previous ? formattedPrevious : formattedCurrent
    ) ?? undefined

  const listPrice = taxesConfiguration?.usePriceWithTaxes
    ? item.listPriceWithTaxes
    : item.listPrice

  const unitMultiplier = item.itemOffered.unitMultiplier ?? 1

  return (
    <UICartItem
      price={{
        value: price,
        listPrice: useUnitMultiplier ? listPrice * unitMultiplier : listPrice,
        formatter: (value, variant) =>
          formatCartLinePrice(
            item,
            formatPrice(value),
            priceMessages,
            variant !== 'listing'
          ),
      }}
      quantity={item.quantity}
      onQuantityChange={onQuantityChange}
      removeBtnProps={btnProps}
      unavailablePrice={
        priceUnavailable ? (
          <CartPriceNotice
            sku={item.itemOffered.sku}
            message={formatCartLinePrice(item, '', priceMessages)}
            reasonKey={item.priceState?.reasonKey}
          />
        ) : undefined
      }
      data-sku={item.itemOffered.sku}
      data-seller={item.seller.identifier}
      unitMultiplier={item.itemOffered.unitMultiplier}
      useUnitMultiplier={useUnitMultiplier}
      notice={notice}
    >
      <UICartItemImage>
        <Image
          src={item.itemOffered.image[0].url}
          alt={item.itemOffered.image[0].alternateName}
          width={56}
          height={56}
        />
      </UICartItemImage>
      <UICartItemSummary
        title={item.itemOffered.isVariantOf.name}
        activeVariations={activeVariations}
      />
    </UICartItem>
  )
}

export default CartItem
