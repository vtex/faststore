import { assertValidSchema } from 'graphql'
import { afterEach, describe, expect, it } from 'vitest'

import storeConfig from '../../discovery.config'
import { execute, getEnvelop, getFinalAPISchema } from '../../src/server'

const TYPES = [
  'StoreAggregateOffer',
  'StoreAggregateRating',
  'StoreAuthor',
  'StoreBrand',
  'StoreListItem',
  'StoreBreadcrumbList',
  'StoreCartMessage',
  'StoreCart',
  'IStoreCart',
  'StoreCollectionType',
  'StoreCollectionFacet',
  'StoreCollectionMeta',
  'StoreCollection',
  'StoreFacet',
  'StoreFacetRange',
  'StoreFacetBoolean',
  'StoreFacetValueRange',
  'StoreFacetValueBoolean',
  'StoreImage',
  'IStoreImage',
  'StoreOffer',
  'IStoreOffer',
  'StoreOrder',
  'IStoreOrder',
  'StoreOrganization',
  'IStoreOrganization',
  'StorePageInfo',
  'StoreProduct',
  'IStoreProduct',
  'StoreProductGroup',
  'StorePropertyValue',
  'StoreProductEdge',
  'StoreProductConnection',
  'StoreCollectionEdge',
  'StoreCollectionConnection',
  'StoreSort',
  'IStoreSelectedFacet',
  'StoreSearchResult',
  'StoreReviewRating',
  'StoreReview',
  'StoreSeo',
  'StoreStatus',
  'IShippingItem',
  'ShippingData',
  'LogisticsItem',
  'LogisticsInfo',
  'ShippingSLA',
  'DeliveryIds',
  'PickupStoreInfo',
  'PickupAddress',
  'MessageInfo',
  'MessageFields',
  'UserOrder',
]

const QUERIES = [
  'product',
  'collection',
  'search',
  'allProducts',
  'products',
  'allCollections',
  'shipping',
  'redirect',
  'sellers',
  'profile',
  'productCount',
  'userOrder',
  'listCreditCards',
  'listPersonalCreditCards',
  'hasAdHocCardAccess',
  'listUserOrders',
  'listUserQuotes',
  'userDetails',
  'accountProfile',
  'validateUser',
  'availableContracts',
  'isOrganizationMember',
  'pickupPoints',
  'orderEntryOperation',
  'orderFormItems',
  'recommendations',
]

const OPTIONAL_GENERATED_QUERIES = new Set(['accountName'])

const MUTATIONS = [
  'validateCart',
  'validateSession',
  'subscribeToNewsletter',
  'cancelOrder',
  'processOrderAuthorization',
  'uploadFileToOrderEntry',
  'startOrderEntryOperation',
  'startRecommendationSession',
]

describe('FastStore GraphQL Layer', () => {
  describe('@faststore/api', () => {
    const nativeSchema = getFinalAPISchema()

    it('should return a valid GraphQL schema', async () => {
      // `assertValidSchema()` will throw an error if the schema is invalid, and
      // return nothing if it is valid. That's why we're checking for `undefined`.
      expect(assertValidSchema(nativeSchema)).toBeUndefined()
    })

    it('should return a valid GraphQL schema contain all expected types', async () => {
      TYPES.forEach((typeName) => {
        expect(nativeSchema.getType(typeName)).toBeDefined()
      })
    })

    it('should return a valid GraphQL schema contain all expected queries', async () => {
      const queryFields = nativeSchema.getQueryType()?.getFields() ?? {}
      const queryNames = Object.keys(queryFields).filter(
        (query) => !OPTIONAL_GENERATED_QUERIES.has(query)
      )

      expect(queryNames).toEqual(QUERIES)
    })

    it('should return a valid GraphQL schema contain all expected mutations', async () => {
      const mutationFields = nativeSchema.getMutationType()?.getFields() ?? {}

      expect(Object.keys(mutationFields)).toEqual(MUTATIONS)
    })
  })

  describe('Final Schema after merging', () => {
    it('should return a valid merged GraphQL schema', async () => {
      const schema = getFinalAPISchema()

      // `assertValidSchema()` will throw an error if the schema is invalid, and
      // return nothing if it is valid. That's why we're checking for `undefined`.
      expect(assertValidSchema(schema)).toBeUndefined()
    })
  })

  describe('Envelop', () => {
    it('should exist with its plugins', async () => {
      const envelop = await getEnvelop()
      expect(envelop).toBeDefined()
      expect(envelop._plugins).toHaveLength(7)
    })

    it('should handle options and execute', async () => {
      const result = await execute({
        variables: { slug: storeConfig.cypress.pages.collection.slice(1) },
        operation: {
          __meta__: {
            operationName: 'ServerCollectionPageQuery',
            operationHash: '4b33c5c07f440dc7489e55619dc2211a13786e72',
          },
        },
      })
      expect(result.data).toBeDefined()
    })
  })

  describe('location flag from @faststore/api', () => {
    const originalEnabled = storeConfig.deliveryPromise.enabled
    const located = `vtex_segment=${Buffer.from(
      JSON.stringify({
        channel: '1',
        facets: 'zip-code=01310-000;country=BRA;',
      })
    ).toString('base64')}`

    const run = (envelopContext: { headers: {}; v?: unknown }) =>
      execute(
        {
          variables: {},
          operation: {
            __meta__: { operationName: 'Probe', operationHash: 'probe' },
          },
          query: 'query Probe { __typename }',
        },
        envelopContext
      )

    afterEach(() => {
      storeConfig.deliveryPromise.enabled = originalEnabled
    })

    it('returns the flag for a located segment without v', async () => {
      storeConfig.deliveryPromise.enabled = true

      const result = await run({ headers: { cookie: located } })

      expect(result.extensions.locationOutsideCacheKey).toBe(true)
      expect(result.extensions.cacheControl).toBeUndefined()
    })

    it('returns no flag for a request without location', async () => {
      storeConfig.deliveryPromise.enabled = true

      const result = await run({ headers: {} })

      expect(result.extensions.locationOutsideCacheKey).toBe(false)
    })
  })
})
