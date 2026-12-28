import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

import {
  defaultListOrdersLabels,
  resolveListOrdersLabels,
} from '../../../../src/components/account/orders/ListOrders/listOrdersLabels'

describe('list orders labels', () => {
  it('provides English defaults for filter group labels', () => {
    expect(defaultListOrdersLabels.statusFilterLabel).toBe('Status')
    expect(defaultListOrdersLabels.orderDateFilterLabel).toBe('Order Date')
  })

  it('resolves localized filter group labels', () => {
    const labels = resolveListOrdersLabels({
      statusFilterLabel: 'Situação',
      orderDateFilterLabel: 'Data do pedido',
    })

    expect(labels.statusFilterLabel).toBe('Situação')
    expect(labels.orderDateFilterLabel).toBe('Data do pedido')
  })

  it('provides English defaults for the Assigned to me view', () => {
    expect(defaultListOrdersLabels).toMatchObject({
      allOrdersLabel: 'All orders',
      assignedToMeLabel: 'Assigned to me',
      orgUnitLabel: 'Org unit',
      assignedToMeEmptyTitle: 'No orders are waiting for your approval',
      assignedToMeErrorMessage:
        "We couldn't load the orders waiting for your approval.",
      retryLabel: 'Try again',
    })
  })

  it('resolves localized Assigned to me labels and keeps the rest', () => {
    const labels = resolveListOrdersLabels({
      assignedToMeLabel: 'Atribuídos a mim',
      retryLabel: 'Tentar de novo',
    })

    expect(labels.assignedToMeLabel).toBe('Atribuídos a mim')
    expect(labels.retryLabel).toBe('Tentar de novo')
    expect(labels.allOrdersLabel).toBe('All orders')
    expect(labels.orgUnitLabel).toBe('Org unit')
  })

  it('declares every default label in the CMS schema with the same default', () => {
    // The schema has no comments today, so plain JSON parses it.
    const schema = JSON.parse(
      readFileSync(
        resolve(
          __dirname,
          '../../../../cms/faststore/my-account/components/cms_component__accountorderslist.jsonc'
        ),
        'utf8'
      )
    ) as { properties: Record<string, { default?: string }> }

    for (const key of [
      'allOrdersLabel',
      'assignedToMeLabel',
      'orgUnitLabel',
      'assignedToMeEmptyTitle',
      'assignedToMeErrorMessage',
      'retryLabel',
    ] as const) {
      expect(schema.properties[key]?.default).toBe(defaultListOrdersLabels[key])
    }
  })
})
