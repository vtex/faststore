import { useCallback, useMemo } from 'react'

import { gql } from '@generated'
import type {
  ClientProductQueryQuery,
  ClientProductQueryQueryVariables,
} from '@generated/graphql'

import { request } from '../graphql/request'
import { onErrorRetry } from '../graphql/retryPolicy'
import { useQuery } from '../graphql/useQuery'
import { useSession } from '../session'
import { applyPriceMock, readPriceMock } from '../cart/priceMock'
import { isProductNotFound } from './isProductNotFound'

const query = gql(`
  query ClientProductQuery($locator: [IStoreSelectedFacet!]!) {
    ...ClientProduct
    product(locator: $locator) {
      ...ProductDetailsFragment_product
      offers {
        offers {
          priceState {
            available
            reasonKey
          }
        }
      }
    }
  }
`)

const nextTick = () => new Promise<void>((resolve) => setTimeout(resolve))

const fetchProduct = async <T extends ClientProductQueryQuery>(
  variables: ClientProductQueryQueryVariables
) => {
  await nextTick()

  return (await request<
    ClientProductQueryQuery & T,
    ClientProductQueryQueryVariables
  >(query, variables)) as ClientProductQueryQuery & T
}

export const useProductQuery = <T extends ClientProductQueryQuery>(
  productID: string,
  fallbackData?: T
) => {
  const { channel, locale } = useSession()
  const variables = useMemo(() => {
    if (!channel) {
      throw new Error(
        `useProductQuery: 'channel' from session is an empty string.`
      )
    }

    return {
      locator: [
        { key: 'id', value: productID },
        { key: 'channel', value: channel },
        { key: 'locale', value: locale },
      ],
    }
  }, [channel, locale, productID])

  const result = useQuery<
    ClientProductQueryQuery & T,
    ClientProductQueryQueryVariables
  >(query, variables, {
    fallbackData,
    revalidateOnMount: true,
    // `useQuery`'s default fetcher never settles when `request` throws, so SWR
    // never exposes `error` (e.g. the B2B assortment 404 the PDP reacts to).
    // This fetcher keeps the same deferral but forwards the rejection.
    fetcher: () => fetchProduct<T>(variables),
    // A not-found is the answer (the product is not available to this
    // shopper), not a transient failure, so it is not retried. It is matched
    // the same way the PDP redirect matches it. Other errors follow the shared
    // retry policy.
    onErrorRetry: (error, key, config, revalidate, opts) => {
      if (isProductNotFound(error)) return

      onErrorRetry(error, key, config, revalidate, opts)
    },
  })

  const { mutate } = result

  // One request per call. The shared retry policy is not used here, so a buyer
  // click never hides extra requests. Returns whether the price the screen
  // presents became available. The local mock is applied because it also runs
  // on the rendered offer, so both agree on the outcome.
  const retryPrice = useCallback(async () => {
    const data = await fetchProduct<T>(variables)

    await mutate(data, { revalidate: false })

    const [rawOffer] = data?.product?.offers?.offers ?? []

    if (!rawOffer) {
      return false
    }

    const [offer] = applyPriceMock([rawOffer], readPriceMock())

    return offer?.priceState?.available !== false
  }, [mutate, variables])

  return { ...result, retryPrice }
}
