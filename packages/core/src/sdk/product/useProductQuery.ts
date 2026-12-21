import { useMemo } from 'react'

import { gql } from '@generated'
import type {
  ClientProductQueryQuery,
  ClientProductQueryQueryVariables,
} from '@generated/graphql'

import { onErrorRetry } from '../graphql/retryPolicy'
import { useQuery } from '../graphql/useQuery'
import { useSession } from '../session'
import { isProductNotFound } from './isProductNotFound'

const query = gql(`
  query ClientProductQuery($locator: [IStoreSelectedFacet!]!) {
    ...ClientProduct
    product(locator: $locator) {
      ...ProductDetailsFragment_product
    }
  }
`)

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

  return useQuery<
    ClientProductQueryQuery & T,
    ClientProductQueryQueryVariables
  >(query, variables, {
    fallbackData,
    revalidateOnMount: true,
    // A not-found is the answer (the product is not available to this
    // shopper), not a transient failure, so it is not retried. It is matched
    // the same way the PDP redirect matches it. Other errors follow the shared
    // retry policy.
    onErrorRetry: (error, key, config, revalidate, opts) => {
      if (isProductNotFound(error)) return

      onErrorRetry(error, key, config, revalidate, opts)
    },
  })
}
