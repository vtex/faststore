/**
 * Race between validateCart and the vtex_session cookie on a first visit.
 *
 * A new visitor's first validateCart can run before the vtex_session cookie
 * exists, so cartEtag is stored with an empty sessionId. The next
 * validateCart (add-to-cart) already carries the cookie, and the browser item
 * must not be discarded because of the etag mismatch.
 */
import { execute, parse } from 'graphql'
import { beforeEach, expect, test, vi } from 'vitest'

import type { Options } from '../../src/typings/globals'
import { GraphqlVtexContextFactory, GraphqlVtexSchema } from '../../src'
import { salesChannelStaleFetch } from '../mocks/salesChannel'
import {
  checkoutOrderFormValidFetch,
  createProductFetchResultForSku,
  ValidateCartMutation,
} from '../mocks/ValidateCartMutation'

const OFID = 'edbe3b03c8c94827a37ec5a6a4648fd2'
const SKU = '2737806'

const apiOptions = {
  platform: 'vtex',
  account: 'storeframework',
  environment: 'vtexcommercestable',
  channel: '{"salesChannel":"1"}',
  locale: 'en-US',
  subDomainPrefix: ['www'],
  hideUnavailableItems: false,
  showSponsored: false,
  incrementAddress: false,
  flags: { enableOrderFormSync: true, enableUnavailableItemsOnCart: false },
} as Options

// ---- fake Checkout (stateful) ----------------------------------------------
type ServerItem = { id: string; quantity: number; seller: string }
const state: { items: ServerItem[]; etag: string | null } = {
  items: [],
  etag: null,
}
const calls: string[] = []

const template = checkoutOrderFormValidFetch.result
const itemTemplate = template.items[0]

const orderForm = () => ({
  ...template,
  orderFormId: OFID,
  messages: [],
  items: state.items.map((i) => ({ ...itemTemplate, ...i, attachments: [] })),
  shippingData: { ...template.shippingData, logisticsInfo: [] },
  customData:
    state.etag == null
      ? null
      : {
          customApps: [
            { id: 'faststore', major: 1, fields: { cartEtag: state.etag } },
          ],
        },
})

const { mockedFetch } = vi.hoisted(() => ({
  mockedFetch: { impl: null as any },
}))
mockedFetch.impl = async (info: string, init?: RequestInit) => {
  calls.push(`${init?.method ?? 'GET'} ${info}`)
  if (info.includes('/customData/faststore/cartEtag')) {
    state.etag = JSON.parse(String(init?.body)).value
    return orderForm()
  }
  if (info.includes(`/orderForm/${OFID}/items`)) {
    const { orderItems } = JSON.parse(String(init?.body))
    for (const it of orderItems) {
      const idx = state.items.findIndex(
        (s) => s.id === it.id && s.seller === it.seller
      )
      if (idx >= 0) state.items[idx].quantity = it.quantity
      else
        state.items.push({
          id: it.id,
          quantity: it.quantity,
          seller: it.seller,
        })
    }
    state.items = state.items.filter((i) => i.quantity > 0)
    return orderForm()
  }
  if (info.includes(`/orderForm/${OFID}`)) return orderForm()
  if (info.includes('/intelligent-search/v1/products?'))
    return createProductFetchResultForSku(
      new URL(info).searchParams.get('value') ?? ''
    )
  if (info.includes('saleschannel')) return salesChannelStaleFetch.result
  throw new Error(`unexpected fetch: ${info}`)
}

vi.mock('../../src/platforms/vtex/clients/fetch.ts', () => ({
  fetchAPI: (info: string, init?: RequestInit) =>
    mockedFetch.impl(String(info), init),
}))

// ---- helpers -----------------------------------------------------------------
const sessionCookie = (id: string) =>
  `vtex_session=h.${Buffer.from(JSON.stringify({ id })).toString('base64')}.s`

const schemaPromise = GraphqlVtexSchema()
const contextFactoryPromise = GraphqlVtexContextFactory(apiOptions)
const run = async (cookie: string, items: ServerItem[]) =>
  execute({
    schema: await schemaPromise,
    document: parse(ValidateCartMutation),
    rootValue: null,
    contextValue: {
      ...(await contextFactoryPromise)({}),
      headers: {
        'content-type': 'application/json',
        cookie: [`checkout.vtex.com=__ofid=${OFID}`, cookie]
          .filter(Boolean)
          .join('; '),
      },
    },
    variableValues: {
      cart: {
        order: {
          orderNumber: OFID,
          acceptedOffer: items.map((i) => ({
            price: 10,
            listPrice: 10,
            seller: { identifier: i.seller },
            quantity: i.quantity,
            itemOffered: { sku: i.id, image: [], name: 'x' },
          })),
        },
      },
    },
  })

const item: ServerItem = { id: SKU, quantity: 1, seller: '1' }
const itemsPatched = () => calls.some((c) => c.includes('/items'))

beforeEach(() => {
  state.items = []
  state.etag = null
  calls.length = 0
})

// ---- tests -------------------------------------------------------------------
// Runs a real validateCart with an empty browser cart to store cartEtag, the
// way the first request of that browser does, and returns the stored etag.
const seed = async (cookie: string) => {
  const res = await run(cookie, [])

  expect(res.errors).toBeUndefined()
  expect(state.etag).not.toBeNull()
  calls.length = 0

  return state.etag
}

test('race: etag stored before vtex_session existed must not drop the added item', async () => {
  // first access: validateCart without vtex_session (empty cart)
  const seeded = await seed('')

  // add-to-cart, cookie already present
  const res = await run(sessionCookie('session-A'), [item])

  expect(res.errors).toBeUndefined()
  expect(itemsPatched()).toBe(true)
  expect(state.items).toEqual([item])
  expect(res.data?.validateCart?.order.acceptedOffer).toHaveLength(1)
  // etag is now bound to the real session
  expect(state.etag).not.toBe(seeded)
})

test('race without item changes: etag is rebound to the session, so the fallback is accepted only once', async () => {
  // first access: validateCart without vtex_session (empty cart)
  const seeded = await seed('')

  // next validateCart with the cookie and still no items
  const first = await run(sessionCookie('session-A'), [])

  expect(first.errors).toBeUndefined()
  expect(state.etag).not.toBe(seeded)

  // another session reaching the same cart is treated as stale again (#3091)
  const other = await run(sessionCookie('session-B'), [item])

  expect(other.errors).toBeUndefined()
  expect(itemsPatched()).toBe(false)
  expect(state.items).toEqual([])
})

test('control (#3091): etag from another session is still treated as stale', async () => {
  const seeded = await seed(sessionCookie('session-OTHER'))

  const res = await run(sessionCookie('session-A'), [item])

  expect(res.errors).toBeUndefined()
  expect(itemsPatched()).toBe(false)
  expect(state.items).toEqual([])
  // the server cart is adopted and bound to session-A
  expect(state.etag).not.toBe(seeded)
})

test('control: cart changed elsewhere after the empty-session etag is still stale', async () => {
  // etag written when cart was empty and there was no session...
  await seed('')
  // ...then Checkout UI added another item
  state.items = [{ id: SKU, quantity: 3, seller: '1' }]

  const res = await run(sessionCookie('session-A'), [item])

  expect(res.errors).toBeUndefined()
  expect(itemsPatched()).toBe(false)
  expect(state.items).toEqual([{ id: SKU, quantity: 3, seller: '1' }])
})

test('control: no session on either side keeps working', async () => {
  await seed('')

  const res = await run('', [item])

  expect(res.errors).toBeUndefined()
  expect(itemsPatched()).toBe(true)
  expect(state.items).toEqual([item])
})
