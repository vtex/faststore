import { describe, expect, it, vi } from 'vitest'

import { Query } from '../../../../../src/platforms/vtex/resolvers/query'

const makeCtx = (list: Array<Record<string, unknown>>) => {
  const paging = { total: list.length, pages: 1, currentPage: 1, perPage: 15 }
  const listUserOrders = vi.fn().mockResolvedValue({ list, paging })
  const ctx = {
    clients: {
      commerce: {
        oms: { listUserOrders },
      },
    },
  } as any

  return { ctx, listUserOrders, paging }
}

const baseOrder = {
  orderId: '1234567890-01',
  creationDate: '2026-12-01T10:00:00.0000000+00:00',
  clientName: 'Jane Doe',
  items: [{ id: '1', quantity: 1 }],
  totalValue: 10000,
  status: 'waiting-for-confirmation',
  statusDescription: 'Waiting for confirmation',
  ShippingEstimatedDate: '2026-12-10T10:00:00.0000000+00:00',
  customFields: [{ type: 'order', id: 'po', fields: [] }],
  currencyCode: 'USD',
}

const listOrders = async (order: Record<string, unknown>) => {
  const { ctx } = makeCtx([order])
  const result = await Query.listUserOrders(null, {}, ctx)

  return result.list?.[0]
}

describe('Query.listUserOrders', () => {
  it('maps the first purchase agent unit to orgUnit with a null name', async () => {
    const row = await listOrders({
      ...baseOrder,
      purchaseAgentUnits: ['unit-1'],
    })

    expect(row?.orgUnit).toEqual({ id: 'unit-1', name: null })
  })

  it('maps orgUnit to null when purchaseAgentUnits is missing', async () => {
    const row = await listOrders(baseOrder)

    expect(row?.orgUnit).toBeNull()
  })

  it('maps orgUnit to null when purchaseAgentUnits is empty', async () => {
    const row = await listOrders({ ...baseOrder, purchaseAgentUnits: [] })

    expect(row?.orgUnit).toBeNull()
  })

  it('keeps the existing fields and paging unchanged', async () => {
    const { ctx, listUserOrders, paging } = makeCtx([
      { ...baseOrder, purchaseAgentUnits: ['unit-1'], hostname: 'store' },
    ])
    const filters = { page: 2, perPage: 15, pendingMyApproval: true }

    const result = await Query.listUserOrders(null, filters, ctx)

    expect(listUserOrders).toHaveBeenCalledWith(filters)
    expect(result.paging).toEqual(paging)
    expect(result.list).toEqual([
      { ...baseOrder, orgUnit: { id: 'unit-1', name: null } },
    ])
  })
})
