import type { Dispatch, ReactNode, SetStateAction } from 'react'
import { useEffect, useMemo } from 'react'

import { Skeleton as UISkeleton } from '@faststore/ui'
import type { ProductDetailsFragment_ProductFragment } from '@generated/graphql'

import DiscoveryPriceMessage from 'src/components/product/DiscoveryPriceMessage/DiscoveryPriceMessage'
import {
  presentDiscoveryOffer,
  type DiscoveryPriceState,
} from 'src/sdk/cart/discoveryPrice'
import { rememberShownPrice } from 'src/sdk/cart/shownPrice'
import { useBuyButton } from 'src/sdk/cart/useBuyButton'
import { usePriceFormatter } from 'src/sdk/product/useFormattedPrice'

import Selectors from 'src/components/ui/SkuSelector'
import AddToCartLoadingSkeleton from './AddToCartLoadingSkeleton'

import { Icon as UIIcon, Label as UILabel, useUI } from '@faststore/ui'
import { useOverrideComponents } from 'src/sdk/overrides/OverrideContext'

interface ProductDetailsSettingsProps {
  product: ProductDetailsFragment_ProductFragment
  buyButtonTitle: string
  buyButtonIcon: {
    alt: string
    icon: string
  }
  isValidating: boolean
  quantity: number
  setQuantity: Dispatch<SetStateAction<number>>
  notAvailableButtonTitle: string
  useUnitMultiplier?: boolean
  taxesConfiguration?: {
    usePriceWithTaxes?: boolean
    taxesLabel?: string
  }
  invalidQuantityToastLabels?: {
    title?: string
    message?: string
  }
  loadingLabel?: string
  // One price request per call. Resolves to whether the price is available.
  onRetryPrice?: () => Promise<boolean>
}

function ProductDetailsSettings({
  product,
  buyButtonTitle,
  isValidating,
  quantity,
  setQuantity,
  buyButtonIcon: { icon: buyButtonIconName, alt: buyButtonIconAlt },
  notAvailableButtonTitle,
  useUnitMultiplier = false,
  taxesConfiguration,
  invalidQuantityToastLabels,
  loadingLabel,
  onRetryPrice,
}: Readonly<ProductDetailsSettingsProps>) {
  const {
    BuyButton,
    Icon,
    ProductPrice,
    QuantitySelector,
    __experimentalNotAvailableButton: NotAvailableButton,
  } = useOverrideComponents<'ProductDetails'>()

  const { pushToast } = useUI()

  const {
    id,
    sku,
    gtin,
    unitMultiplier,
    name: variantName,
    brand,
    isVariantOf,
    isVariantOf: { skuVariants },
    image: productImages,
    additionalProperty,
    offers: {
      offers: [
        {
          availability,
          price,
          priceWithTaxes,
          listPrice,
          seller,
          listPriceWithTaxes,
          priceToken,
        },
      ],
    },
  } = product

  const buyProps = useBuyButton({
    id,
    price,
    priceWithTaxes,
    listPrice,
    listPriceWithTaxes,
    seller,
    quantity,
    priceToken,
    itemOffered: {
      sku,
      name: variantName,
      gtin,
      image: productImages,
      brand,
      isVariantOf,
      additionalProperty,
      unitMultiplier,
    },
  })

  const outOfStock = useMemo(
    () => availability === 'https://schema.org/OutOfStock',
    [availability]
  )

  const multiplier = unitMultiplier ?? 1
  const presented = presentDiscoveryOffer(
    {
      price,
      priceWithTaxes,
      priceState: (
        product.offers.offers[0] as {
          priceState?: Exclude<DiscoveryPriceState, undefined>
        }
      ).priceState,
    },
    {
      spot: price * multiplier,
      spotWithTaxes: priceWithTaxes * multiplier,
    }
  )
  const sellingPrice = taxesConfiguration?.usePriceWithTaxes
    ? presented.spotWithTaxes
    : presented.spot

  useEffect(() => {
    if (outOfStock || isValidating) {
      return
    }

    rememberShownPrice(sku, presented.canBuy ? sellingPrice : null)
  }, [isValidating, outOfStock, presented.canBuy, sellingPrice, sku])

  const listingPrice =
    (taxesConfiguration?.usePriceWithTaxes ? listPriceWithTaxes : listPrice) *
    multiplier
  const hidePurchase = !outOfStock && !presented.canBuy
  const formatPrice = usePriceFormatter()

  let buySection: ReactNode = null

  if (isValidating) {
    // NOTE:
    // A loading skeleton had to be used to avoid a Lighthouse's
    // non-composited animation violation due to the button transitioning its
    // background color when changing from its initial disabled to active state.
    // See full explanation on commit https://git.io/JyXV5.
    buySection = <AddToCartLoadingSkeleton loadingLabel={loadingLabel} />
  } else if (outOfStock) {
    // The not-available button replaces the buy action while the product is
    // out of stock.
    buySection = (
      <NotAvailableButton.Component>
        {notAvailableButtonTitle}
      </NotAvailableButton.Component>
    )
  } else if (!hidePurchase) {
    buySection = (
      <BuyButton.Component
        {...BuyButton.props}
        icon={
          <Icon.Component
            {...Icon.props}
            name={buyButtonIconName ?? Icon.props.name}
            aria-label={buyButtonIconAlt ?? Icon.props['aria-label']}
          />
        }
        {...buyProps}
        disabled={!presented.canBuy}
        onClick={(event) => {
          if (!presented.canBuy) {
            return
          }

          buyProps.onClick(event)
        }}
      >
        {buyButtonTitle}
      </BuyButton.Component>
    )
  }

  return (
    <>
      {!outOfStock &&
        (isValidating ? (
          <UISkeleton size={{ width: '100%', height: '50px' }} />
        ) : (
          <section data-fs-product-details-values>
            <div data-fs-product-details-values-wrapper>
              {hidePurchase ? (
                <DiscoveryPriceMessage
                  priceState={presented.priceState}
                  formatted=""
                  layout="details"
                  retryKey={sku}
                  onRetry={onRetryPrice}
                />
              ) : (
                <ProductPrice.Component
                  data-fs-product-details-prices
                  value={sellingPrice}
                  listPrice={listingPrice}
                  formatter={formatPrice}
                  {...ProductPrice.props}
                />
              )}

              {taxesConfiguration?.usePriceWithTaxes && (
                <UILabel data-fs-product-details-taxes-label>
                  {taxesConfiguration?.taxesLabel}
                </UILabel>
              )}
            </div>
            {!hidePurchase && (
              <QuantitySelector.Component
                min={1}
                max={10}
                unitMultiplier={useUnitMultiplier ? unitMultiplier : 1}
                useUnitMultiplier={useUnitMultiplier}
                {...QuantitySelector.props}
                // Dynamic props shouldn't be overridable
                // This decision can be reviewed later if needed
                onChange={setQuantity}
                // TODO: we should get the Toast values from the hCMS
                onValidateBlur={(
                  min: number,
                  maxValue: number,
                  quantity: number
                ) => {
                  pushToast({
                    title: invalidQuantityToastLabels?.title,
                    message:
                      invalidQuantityToastLabels?.message
                        ?.replace('%{min}', min.toString())
                        ?.replace('%{max}', maxValue.toString())
                        ?.replace('%{quantity}', quantity.toString()) || '',
                    status: 'INFO',
                    icon: (
                      <UIIcon name="CircleWavyWarning" width={30} height={30} />
                    ),
                  })
                }}
              />
            )}
          </section>
        ))}
      {skuVariants && (
        <Selectors
          slugsMap={skuVariants.slugsMap}
          availableVariations={skuVariants.availableVariations}
          activeVariations={skuVariants.activeVariations}
          data-fs-product-details-selectors
        />
      )}
      {buySection}
    </>
  )
}

export default ProductDetailsSettings
