import React, {
  createContext,
  type ReactNode,
  useCallback,
  useMemo,
  useState,
} from 'react'

export interface IProductComparison {
  slug: string
  sku: string
  name: string
  gtin: string
  id: string
  unitMultiplier: number
  brand: { name: string; brandName: string }
  isVariantOf: {
    productGroupID: string
    name: string
    skuVariants: {
      activeVariations: any | null
      slugsMap: any | null
      availableVariations: any | null
      allVariantProducts: Array<{
        name: string
        productID: string
      }> | null
    }
  }
  image: Array<{ url: string; alternateName: string }>
  offers: {
    lowPrice: number
    lowPriceWithTaxes: number
    offers: Array<{
      availability: string
      price: number
      listPrice: number
      listPriceWithTaxes: number
      priceWithTaxes: number
      quantity: number
      priceToken?: string | null
      seller: { identifier: string }
    }>
  }
  additionalProperty: Array<{
    propertyID: string
    name: string
    value: any
    valueReference: any
  }>
  advertisement: { adId: string; adResponseId: string } | null
  hasSpecifications?: boolean
  skuSpecifications?: Array<{ field: string; values: string[] }>
}

export interface ProductComparisonProviderContextValue {
  /*
   * A boolean value that indicates if the modal is open.
   */
  isOpen: boolean
  /*
   * Function to set the modal is open.
   */
  setIsOpen: (isOpen: boolean) => void
  /*
   * Array of all product ids selected to compare.
   */
  productIds: string[]
  /*
   * Array of all products selected to compare.
   */
  products: IProductComparison[]
  /*
   * Function to handle the product ids selected to compare.
   */
  handleProductsIds: (product: IProductComparison) => void
  /*
   * Function to handle the products selected to compare.
   */
  handleProductsComparison: (products: IProductComparison[]) => void
  /*
   * Function to clear all products selected to compare.
   */
  clearProducts: () => void
}

export const ProductComparisonContext = createContext<
  ProductComparisonProviderContextValue | undefined
>(undefined)

function ProductComparisonProvider({ children }: { children: ReactNode }) {
  const [productIds, setProductIds] = useState<string[]>([])
  const [products, setProducts] = useState<IProductComparison[]>([])
  const [isOpen, setIsOpen] = useState(false)

  const handleProductsIds = useCallback((product: IProductComparison) => {
    setProductIds((prev) => {
      if (prev.includes(product?.id)) {
        return prev.filter((id) => id !== product.id)
      }
      return [...prev, product.id]
    })

    setProducts((prev) => {
      if (prev.some((p) => p.id === product.id)) {
        return prev.filter((p) => p.id !== product.id)
      }
      return [...prev, product]
    })
  }, [])

  const handleProductsComparison = useCallback(
    (products: IProductComparison[]) => {
      const productSelectedWithFullData = products.map((product) => {
        const productAlreadySelected = products.find((p) => p.id === product.id)
        return {
          ...product,
          ...productAlreadySelected,
        }
      })

      setProducts(productSelectedWithFullData)
    },
    []
  )

  const clearProducts = useCallback(() => {
    setProductIds([])
    setProducts([])
  }, [])

  // A new value on every render would update every consumer whenever the
  // parent renders, including Suspense boundaries below that are still
  // hydrating, which makes React discard their server HTML (error #421).
  const value = useMemo(
    () => ({
      isOpen,
      setIsOpen,
      productIds,
      products,
      handleProductsIds,
      handleProductsComparison,
      clearProducts,
    }),
    [
      isOpen,
      productIds,
      products,
      handleProductsIds,
      handleProductsComparison,
      clearProducts,
    ]
  )

  return (
    <ProductComparisonContext.Provider value={value}>
      {children}
    </ProductComparisonContext.Provider>
  )
}

export default ProductComparisonProvider
