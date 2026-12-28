import '@testing-library/jest-dom/vitest'
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { ListOrdersProps } from 'src/components/account/orders/ListOrders/ListOrders'

const mockUseAccountPageData = vi.hoisted(() => vi.fn())
const mockListOrders = vi.hoisted(() =>
  vi.fn((_props: ListOrdersProps) => null)
)

vi.mock('src/sdk/account/accountPageContext', () => ({
  useAccountPageData: mockUseAccountPageData,
}))
vi.mock('src/components/account/orders/ListOrders', () => ({
  ListOrders: mockListOrders,
}))

import AccountOrdersList from 'src/components/sections/Account/AccountOrdersList'

const pageData = {
  listOrders: { list: [] },
  total: 0,
  perPage: 10,
  filters: {
    page: 1,
    status: [],
    dateInitial: '',
    dateFinal: '',
    text: '',
    clientEmail: '',
  },
  canViewAssignedToMe: false,
  pendingApprovalsCount: null,
  approvalListError: false,
  userUnitId: null,
}

afterEach(() => {
  cleanup()
  mockListOrders.mockClear()
})

describe('AccountOrdersList', () => {
  it('forwards the default filter group labels', () => {
    mockUseAccountPageData.mockReturnValueOnce(pageData)

    render(<AccountOrdersList />)

    expect(mockListOrders.mock.calls[0][0].labels).toMatchObject({
      statusFilterLabel: 'Status',
      orderDateFilterLabel: 'Order Date',
    })
  })

  it('forwards the CMS filter group labels', () => {
    mockUseAccountPageData.mockReturnValueOnce(pageData)

    render(
      <AccountOrdersList
        statusFilterLabel="Situação"
        orderDateFilterLabel="Data do pedido"
      />
    )

    expect(mockListOrders.mock.calls[0][0].labels).toMatchObject({
      statusFilterLabel: 'Situação',
      orderDateFilterLabel: 'Data do pedido',
    })
  })

  it('forwards the default Assigned to me labels', () => {
    mockUseAccountPageData.mockReturnValueOnce(pageData)

    render(<AccountOrdersList />)

    expect(mockListOrders.mock.calls[0][0].labels).toMatchObject({
      allOrdersLabel: 'All orders',
      assignedToMeLabel: 'Assigned to me',
      orgUnitLabel: 'Org unit',
      assignedToMeEmptyTitle: 'No orders are waiting for your approval',
      assignedToMeErrorMessage:
        "We couldn't load the orders waiting for your approval.",
      retryLabel: 'Try again',
    })
  })

  it('forwards the CMS Assigned to me labels', () => {
    mockUseAccountPageData.mockReturnValueOnce(pageData)

    render(
      <AccountOrdersList
        allOrdersLabel="Todos os pedidos"
        assignedToMeLabel="Atribuídos a mim"
        orgUnitLabel="Unidade"
        assignedToMeEmptyTitle="Nada para aprovar"
        assignedToMeErrorMessage="Erro ao carregar"
        retryLabel="Tentar de novo"
      />
    )

    expect(mockListOrders.mock.calls[0][0].labels).toMatchObject({
      allOrdersLabel: 'Todos os pedidos',
      assignedToMeLabel: 'Atribuídos a mim',
      orgUnitLabel: 'Unidade',
      assignedToMeEmptyTitle: 'Nada para aprovar',
      assignedToMeErrorMessage: 'Erro ao carregar',
      retryLabel: 'Tentar de novo',
    })
  })

  it('forwards the Assigned to me page data', () => {
    mockUseAccountPageData.mockReturnValueOnce({
      ...pageData,
      filters: { ...pageData.filters, pendingMyApproval: true },
      canViewAssignedToMe: true,
      pendingApprovalsCount: 4,
      approvalListError: true,
    })

    render(<AccountOrdersList />)

    expect(mockListOrders.mock.calls[0][0]).toMatchObject({
      canViewAssignedToMe: true,
      pendingApprovalsCount: 4,
      approvalListError: true,
      filters: { pendingMyApproval: true },
    })
  })
})
