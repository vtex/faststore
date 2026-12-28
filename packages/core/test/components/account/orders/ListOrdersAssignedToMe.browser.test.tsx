import '@testing-library/jest-dom/vitest'
import {
  type RenderOptions,
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { ListOrdersProps } from 'src/components/account/orders/ListOrders/ListOrders'

const ORDERS_PATH = '/pvt/account/orders'

const mockSendAnalyticsEvent = vi.hoisted(() => vi.fn())
const mockUseScreenResize = vi.hoisted(() => vi.fn())
const mockUseUI = vi.hoisted(() => vi.fn())

vi.mock('next/router', () => ({
  useRouter: () => ({ query: {}, locale: 'en-US', asPath: ORDERS_PATH }),
}))

vi.mock('src/sdk/ui/useLink', () => ({
  useLink: () => ({ resolveLink: (href: string) => href }),
}))

vi.mock('src/sdk/ui/useScreenResize', () => ({
  default: mockUseScreenResize,
}))

vi.mock('@faststore/sdk', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@faststore/sdk')>()),
  sendAnalyticsEvent: mockSendAnalyticsEvent,
}))

vi.mock('@faststore/ui', async () => {
  const actual =
    await vi.importActual<typeof import('@faststore/ui')>('@faststore/ui')

  return {
    ...actual,
    useUI: mockUseUI,
    SearchInputField: React.forwardRef(function MockSearchInputField(
      {
        placeholder,
        onBlur,
      }: {
        placeholder?: string
        onBlur?: React.FocusEventHandler<HTMLInputElement>
      },
      ref
    ) {
      const inputRef = React.useRef<HTMLInputElement>(null)
      React.useImperativeHandle(ref, () => ({ inputRef: inputRef.current }))

      return <input ref={inputRef} placeholder={placeholder} onBlur={onBlur} />
    }),
  }
})

import ListOrders from 'src/components/account/orders/ListOrders/ListOrders'
import { REPEAT_OPEN_GUARD_MS } from 'src/components/account/orders/ListOrders/ListOrdersTable/ListOrdersTable'

type Order = NonNullable<ListOrdersProps['listOrders']['list']>[number]

function makeOrder(
  orderId: string,
  orgUnit: { id: string | null; name: string | null } | null = null
): Order {
  return {
    orderId,
    creationDate: '2026-12-01T10:00:00.000Z',
    clientName: null,
    totalValue: 10000,
    status: 'waiting-for-confirmation',
    statusDescription: 'Pending approval',
    ShippingEstimatedDate: null,
    currencyCode: 'USD',
    items: [],
    customFields: [],
    orgUnit,
  }
}

function makeFilters(
  overrides: Partial<ListOrdersProps['filters']> = {}
): ListOrdersProps['filters'] {
  return {
    page: 1,
    status: [],
    dateInitial: '',
    dateFinal: '',
    text: '',
    clientEmail: '',
    pendingMyApproval: false,
    ...overrides,
  }
}

function renderList(
  props: Partial<ListOrdersProps> = {},
  options: RenderOptions = {}
) {
  const list = props.listOrders?.list ?? [makeOrder('order-1')]
  const total = props.total ?? list.length

  return render(
    <ListOrders
      listOrders={{
        list,
        paging: { total, pages: 1, currentPage: 1, perPage: 10 },
      }}
      total={total}
      perPage={10}
      filters={makeFilters()}
      canViewAssignedToMe
      {...props}
    />,
    options
  )
}

const originalLocation = window.location
let assignedHref: string | null
const mockReload = vi.fn()

function stubLocation(search = '') {
  assignedHref = null
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: {
      ...originalLocation,
      search,
      reload: mockReload,
      get href() {
        return assignedHref ?? `http://localhost${ORDERS_PATH}${search}`
      },
      set href(value: string) {
        assignedHref = value
      },
    },
  })
}

// The component sends events through a dynamic import, so they land after
// the import resolves.
async function flushDynamicImports() {
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)))
}

async function getSentEvents() {
  await flushDynamicImports()
  return mockSendAnalyticsEvent.mock.calls.map(([event]) => event)
}

beforeEach(() => {
  stubLocation()
  mockUseScreenResize.mockReturnValue({ isDesktop: true })
  mockUseUI.mockReturnValue({ openFilter: vi.fn(), filter: false })
})

afterEach(async () => {
  // Let events still in flight land before the mocks are cleared, so they
  // never leak into the next test.
  await flushDynamicImports()
  cleanup()
  vi.clearAllMocks()
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: originalLocation,
  })
})

describe('ListOrders, Assigned to me view', () => {
  describe('user who cannot approve orders', () => {
    // A stale `pendingMyApproval=true` and a count must not turn anything on.
    function renderNonApprover(props: Partial<ListOrdersProps> = {}) {
      return renderList({
        canViewAssignedToMe: false,
        filters: makeFilters({ pendingMyApproval: true }),
        pendingApprovalsCount: 4,
        ...props,
      })
    }

    it('shows no tabs, badge or tab panel', async () => {
      renderNonApprover()

      expect(screen.queryByRole('tablist')).not.toBeInTheDocument()
      expect(screen.queryByRole('tab')).not.toBeInTheDocument()
      expect(screen.queryByRole('tabpanel')).not.toBeInTheDocument()
      expect(
        screen.queryByTestId('fs-account-tabs-badge')
      ).not.toBeInTheDocument()
      expect(await getSentEvents()).toEqual([])
    })

    it('shows the existing no-orders state, not the approval one', async () => {
      renderNonApprover({ listOrders: { list: [] } as never, total: 0 })

      expect(screen.getByText("You don't have any orders")).toBeInTheDocument()
      expect(
        screen.queryByText('No orders are waiting for your approval')
      ).not.toBeInTheDocument()
      expect(await getSentEvents()).toEqual([])
    })

    it('shows the list without the approval error', async () => {
      renderNonApprover({ approvalListError: true })

      expect(
        screen.queryByText(
          "We couldn't load the orders waiting for your approval."
        )
      ).not.toBeInTheDocument()
      expect(
        screen.getByRole('row', { name: 'View order order-1 details' })
      ).toBeInTheDocument()
      expect(await getSentEvents()).toEqual([])
    })

    it('opens an order at once and sends no event', async () => {
      renderNonApprover()
      await flushDynamicImports()

      fireEvent.click(
        screen.getByRole('row', { name: 'View order order-1 details' })
      )

      expect(assignedHref).toBe(`${ORDERS_PATH}/order-1`)
      expect(await getSentEvents()).toEqual([])
    })

    it('keeps no view flag when a filter is cleared', () => {
      renderNonApprover({
        filters: makeFilters({ pendingMyApproval: true, status: ['invoiced'] }),
      })

      fireEvent.click(screen.getByRole('button', { name: 'Clear All' }))

      expect(assignedHref).toBe(ORDERS_PATH)
    })
  })

  describe('view tabs', () => {
    it('renders no tabs when the user cannot view Assigned to me', () => {
      renderList({ canViewAssignedToMe: false })

      expect(screen.queryByRole('tablist')).not.toBeInTheDocument()
      expect(screen.queryByRole('tabpanel')).not.toBeInTheDocument()
    })

    it('renders All orders and Assigned to me below the heading, before the controls', () => {
      renderList()

      const heading = screen.getByRole('heading', { name: 'Orders' })
      const tablist = screen.getByRole('tablist')
      const search = screen.getByPlaceholderText('Search')

      expect(
        heading.compareDocumentPosition(tablist) &
          Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy()
      expect(
        tablist.compareDocumentPosition(search) &
          Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy()

      const tabs = within(tablist).getAllByRole('tab')
      expect(tabs.map((tab) => tab.textContent)).toEqual([
        'All orders',
        'Assigned to me',
      ])
    })

    it('marks the rendered view as selected and labels the panel with it', () => {
      renderList({ filters: makeFilters({ pendingMyApproval: true }) })

      const assigned = screen.getByRole('tab', { name: 'Assigned to me' })
      expect(assigned).toHaveAttribute('aria-selected', 'true')
      expect(screen.getByRole('tab', { name: 'All orders' })).toHaveAttribute(
        'aria-selected',
        'false'
      )
      expect(screen.getByRole('tabpanel')).toHaveAttribute(
        'aria-labelledby',
        assigned.id
      )
    })

    it('uses the CMS labels for the tabs', () => {
      renderList({
        labels: {
          allOrdersLabel: 'Todos os pedidos',
          assignedToMeLabel: 'Atribuídos a mim',
        },
      })

      expect(
        screen.getByRole('tab', { name: 'Todos os pedidos' })
      ).toBeInTheDocument()
      expect(
        screen.getByRole('tab', { name: 'Atribuídos a mim' })
      ).toBeInTheDocument()
    })

    it('goes to Assigned to me keeping search, status and date, without the page', () => {
      renderList({
        filters: makeFilters({
          page: 3,
          text: 'chair',
          status: ['pending approval', 'invoiced'],
          dateInitial: '2026-01-01',
          dateFinal: '2026-02-01',
        }),
      })

      fireEvent.click(screen.getByRole('tab', { name: 'Assigned to me' }))

      const url = new URL(assignedHref ?? '', 'http://localhost')
      expect(url.pathname).toBe(ORDERS_PATH)
      expect(url.searchParams.get('text')).toBe('chair')
      expect(url.searchParams.getAll('status')).toEqual([
        'pending approval',
        'invoiced',
      ])
      expect(url.searchParams.get('dateInitial')).toBe('2026-01-01')
      expect(url.searchParams.get('dateFinal')).toBe('2026-02-01')
      expect(url.searchParams.get('pendingMyApproval')).toBe('true')
      expect(url.searchParams.has('page')).toBe(false)
    })

    it('goes back to All orders without pendingMyApproval, keeping the filters', () => {
      renderList({
        filters: makeFilters({
          page: 2,
          text: 'chair',
          status: ['invoiced'],
          pendingMyApproval: true,
        }),
      })

      fireEvent.click(screen.getByRole('tab', { name: 'All orders' }))

      const url = new URL(assignedHref ?? '', 'http://localhost')
      expect(url.searchParams.get('text')).toBe('chair')
      expect(url.searchParams.getAll('status')).toEqual(['invoiced'])
      expect(url.searchParams.has('pendingMyApproval')).toBe(false)
      expect(url.searchParams.has('page')).toBe(false)
    })

    it('goes to the bare orders path for All orders when no filter is set', () => {
      renderList({ filters: makeFilters({ pendingMyApproval: true }) })

      fireEvent.click(screen.getByRole('tab', { name: 'All orders' }))

      expect(assignedHref).toBe(ORDERS_PATH)
    })

    it('does not navigate when the current view is clicked again', () => {
      renderList()

      fireEvent.click(screen.getByRole('tab', { name: 'All orders' }))

      expect(assignedHref).toBeNull()
    })

    it('keeps a typed search when a tab is clicked before the search debounce fires', async () => {
      renderList()

      const input = screen.getByPlaceholderText('Search') as HTMLInputElement
      input.value = 'desk'
      // Clicking the tab blurs the box first, which schedules the debounced
      // search navigation.
      fireEvent.blur(input)
      fireEvent.click(screen.getByRole('tab', { name: 'Assigned to me' }))

      const tabHref = `${ORDERS_PATH}?text=desk&pendingMyApproval=true`
      expect(assignedHref).toBe(tabHref)

      // Past the 300 ms debounce, the search must not replace the tab
      // navigation.
      await act(() => new Promise((resolve) => setTimeout(resolve, 400)))

      expect(assignedHref).toBe(tabHref)
    })

    it('drops the search from the tab URL when the box was cleared', () => {
      renderList({ filters: makeFilters({ text: 'chair' }) })

      const input = screen.getByPlaceholderText('Search') as HTMLInputElement
      input.value = '  '
      fireEvent.click(screen.getByRole('tab', { name: 'Assigned to me' }))

      expect(assignedHref).toBe(`${ORDERS_PATH}?pendingMyApproval=true`)
    })

    it('marks the clicked tab as selected at once and shows a loading state', () => {
      renderList({ listOrders: { list: [makeOrder('order-1')] } as never })

      expect(screen.getByRole('table')).toBeInTheDocument()

      fireEvent.click(screen.getByRole('tab', { name: 'Assigned to me' }))

      expect(
        screen.getByRole('tab', { name: 'Assigned to me' })
      ).toHaveAttribute('aria-selected', 'true')
      expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-busy', 'true')
      expect(screen.getByTestId('fs-loader')).toBeInTheDocument()
      expect(screen.queryByRole('table')).not.toBeInTheDocument()
    })

    it('clears the loading state when the page comes back from the back/forward cache', () => {
      renderList()

      fireEvent.click(screen.getByRole('tab', { name: 'Assigned to me' }))
      expect(screen.getByTestId('fs-loader')).toBeInTheDocument()

      const pageShow = new Event('pageshow') as PageTransitionEvent
      Object.defineProperty(pageShow, 'persisted', { value: true })
      act(() => {
        window.dispatchEvent(pageShow)
      })

      expect(screen.queryByTestId('fs-loader')).not.toBeInTheDocument()
      expect(screen.getByRole('tab', { name: 'All orders' })).toHaveAttribute(
        'aria-selected',
        'true'
      )
    })
  })

  describe('pending approvals badge', () => {
    it('shows the count on the Assigned to me tab', () => {
      renderList({ pendingApprovalsCount: 7 })

      expect(
        screen.getByRole('tab', { name: 'Assigned to me 7' })
      ).toBeInTheDocument()
      expect(screen.getByTestId('fs-account-tabs-badge')).toHaveTextContent('7')
      expect(
        screen.getByRole('tab', { name: 'All orders' })
      ).toBeInTheDocument()
    })

    it.each([
      ['the count is 0', 0],
      ['the count is unknown', null],
    ])('shows no badge when %s', (_, pendingApprovalsCount) => {
      renderList({ pendingApprovalsCount })

      expect(
        screen.queryByTestId('fs-account-tabs-badge')
      ).not.toBeInTheDocument()
      expect(
        screen.getByRole('tab', { name: 'Assigned to me' })
      ).toBeInTheDocument()
    })

    it('keeps the count when a filter empties the list', () => {
      renderList({
        filters: makeFilters({ pendingMyApproval: true, text: 'chair' }),
        listOrders: { list: [] } as never,
        total: 0,
        pendingApprovalsCount: 7,
      })

      expect(screen.getByText('No results found')).toBeInTheDocument()
      expect(
        screen.getByRole('tab', { name: 'Assigned to me 7' })
      ).toHaveAttribute('aria-selected', 'true')
    })
  })

  describe('filters keep the view', () => {
    function renderAssignedWithFilters(props: Partial<ListOrdersProps> = {}) {
      stubLocation('?pendingMyApproval=true&status=invoiced')

      return renderList({
        filters: makeFilters({ pendingMyApproval: true, status: ['invoiced'] }),
        ...props,
      })
    }

    // The filter panel needs the UI context.
    async function renderWithFilterPanel(props: Partial<ListOrdersProps> = {}) {
      const { UIProvider } =
        await vi.importActual<typeof import('@faststore/ui')>('@faststore/ui')
      mockUseUI.mockReturnValue({ openFilter: vi.fn(), filter: true })

      return renderList(props, { wrapper: UIProvider })
    }

    function hrefParams() {
      return new URL(assignedHref ?? '', 'http://localhost').searchParams
    }

    it('shows no Pending my approval facet or chip', async () => {
      stubLocation('?pendingMyApproval=true&status=invoiced')
      await renderWithFilterPanel({
        filters: makeFilters({ pendingMyApproval: true, status: ['invoiced'] }),
      })

      // The panel is open, with its facets.
      expect(
        screen.getByRole('button', { name: 'View Results' })
      ).toBeInTheDocument()
      expect(screen.queryByText('Pending my approval')).not.toBeInTheDocument()
      expect(
        screen.queryByRole('switch', { name: 'Pending my approval' })
      ).not.toBeInTheDocument()
    })

    it('stays on Assigned to me when filters are applied', async () => {
      await renderWithFilterPanel({
        filters: makeFilters({ pendingMyApproval: true, status: ['invoiced'] }),
      })

      fireEvent.click(screen.getByRole('button', { name: 'View Results' }))

      expect(hrefParams().get('pendingMyApproval')).toBe('true')
    })

    it('applies filters on All orders without the view flag', async () => {
      await renderWithFilterPanel({
        filters: makeFilters({ status: ['invoiced'] }),
      })

      fireEvent.click(screen.getByRole('button', { name: 'View Results' }))

      expect(hrefParams().has('pendingMyApproval')).toBe(false)
    })

    it('stays on Assigned to me when the filters are cleared', () => {
      renderAssignedWithFilters()

      fireEvent.click(screen.getByRole('button', { name: 'Clear All' }))

      expect(assignedHref).toBe(`${ORDERS_PATH}?pendingMyApproval=true`)
    })

    it('clears the filters on All orders back to the bare list', () => {
      renderList({ filters: makeFilters({ status: ['invoiced'] }) })

      fireEvent.click(screen.getByRole('button', { name: 'Clear All' }))

      expect(assignedHref).toBe(ORDERS_PATH)
    })

    it('stays on Assigned to me when a filter is removed', () => {
      renderAssignedWithFilters()

      fireEvent.click(screen.getByRole('button', { name: '×' }))

      expect(hrefParams().get('pendingMyApproval')).toBe('true')
      expect(hrefParams().has('status')).toBe(false)
    })

    it('stays on Assigned to me when searching', async () => {
      renderAssignedWithFilters()

      const input = screen.getByPlaceholderText('Search') as HTMLInputElement
      input.value = 'chair'
      fireEvent.blur(input)

      await waitFor(() => expect(assignedHref).not.toBeNull())
      expect(hrefParams().get('text')).toBe('chair')
      expect(hrefParams().get('pendingMyApproval')).toBe('true')
    })

    it('stays on Assigned to me when changing pages', () => {
      renderAssignedWithFilters({
        listOrders: {
          list: Array.from({ length: 10 }, (_, index) =>
            makeOrder(`order-${index}`)
          ),
        } as never,
        total: 25,
      })

      fireEvent.click(screen.getAllByRole('button', { name: 'Next Page' })[0])

      expect(hrefParams().get('page')).toBe('2')
      expect(hrefParams().get('pendingMyApproval')).toBe('true')
    })
  })

  describe('keyboard (manual activation)', () => {
    it('moves focus with the arrow keys without navigating', () => {
      renderList()

      const all = screen.getByRole('tab', { name: 'All orders' })
      const assigned = screen.getByRole('tab', { name: 'Assigned to me' })
      all.focus()

      fireEvent.keyDown(all, { key: 'ArrowRight' })

      expect(assigned).toHaveFocus()
      expect(assigned).toHaveAttribute('aria-selected', 'false')
      expect(assignedHref).toBeNull()
      expect(screen.queryByTestId('fs-loader')).not.toBeInTheDocument()
    })

    it.each([
      ['Enter', '{Enter}'],
      ['Space', ' '],
    ])('navigates to the focused view on %s', async (_, keys) => {
      const user = userEvent.setup()
      renderList()

      const all = screen.getByRole('tab', { name: 'All orders' })
      all.focus()
      fireEvent.keyDown(all, { key: 'ArrowRight' })

      await act(() => user.keyboard(keys))

      expect(assignedHref).toBe(`${ORDERS_PATH}?pendingMyApproval=true`)
      expect(
        screen.getByRole('tab', { name: 'Assigned to me' })
      ).toHaveAttribute('aria-selected', 'true')
    })
  })

  describe('org unit line', () => {
    it.each([
      ['Assigned to me', true],
      ['All orders', false],
    ])('shows "Org unit: <name>" on %s', (_, pendingMyApproval) => {
      renderList({
        filters: makeFilters({ pendingMyApproval }),
        listOrders: {
          list: [makeOrder('order-1', { id: 'unit-1', name: 'Finance' })],
        } as never,
      })

      expect(screen.getByText('Org unit: Finance')).toBeInTheDocument()
    })

    it('shows the line on mobile too', () => {
      mockUseScreenResize.mockReturnValue({ isDesktop: false })
      renderList({
        listOrders: {
          list: [makeOrder('order-1', { id: 'unit-1', name: 'Finance' })],
        } as never,
      })

      expect(screen.getByText('Org unit: Finance')).toBeInTheDocument()
    })

    it('uses the CMS org unit label', () => {
      renderList({
        labels: { orgUnitLabel: 'Unidade' },
        listOrders: {
          list: [makeOrder('order-1', { id: 'unit-1', name: 'Finance' })],
        } as never,
      })

      expect(screen.getByText('Unidade: Finance')).toBeInTheDocument()
    })

    it.each([
      ['only the id', { id: 'unit-1', name: null }],
      ['no org unit', null],
    ])('shows no line when the row has %s', (_, orgUnit) => {
      renderList({
        listOrders: { list: [makeOrder('order-1', orgUnit)] } as never,
      })

      expect(screen.queryByText(/Org unit/)).not.toBeInTheDocument()
      expect(screen.queryByText(/unit-1/)).not.toBeInTheDocument()
    })
  })

  describe('empty and no-results states', () => {
    it('shows the approval empty state with an action back to All orders', async () => {
      renderList({
        filters: makeFilters({ pendingMyApproval: true }),
        listOrders: { list: [] } as never,
        total: 0,
      })

      expect(
        screen.getByText('No orders are waiting for your approval')
      ).toBeInTheDocument()
      expect(
        document.querySelector('use[href="/icons.svg#Confetti"]')
      ).toBeInTheDocument()

      const action = screen.getByRole('link', { name: 'All orders' })
      expect(action).toHaveAttribute('href', ORDERS_PATH)

      expect(screen.queryByText('No results found')).not.toBeInTheDocument()
      expect(
        screen.queryByText("You don't have any orders")
      ).not.toBeInTheDocument()

      expect(await getSentEvents()).toEqual([
        { name: 'assigned_orders_empty', params: {} },
      ])
    })

    it('uses the CMS empty-state title', () => {
      renderList({
        filters: makeFilters({ pendingMyApproval: true }),
        listOrders: { list: [] } as never,
        total: 0,
        labels: { assignedToMeEmptyTitle: 'Nada para aprovar' },
      })

      expect(screen.getByText('Nada para aprovar')).toBeInTheDocument()
    })

    it.each([
      ['a search', { text: 'chair' }],
      ['a status', { status: ['invoiced'] }],
      ['a date', { dateInitial: '2026-01-01' }],
    ])(
      'shows the no-results state when %s filter empties the list',
      async (_, filters) => {
        renderList({
          filters: makeFilters({ pendingMyApproval: true, ...filters }),
          listOrders: { list: [] } as never,
          total: 0,
          pendingApprovalsCount: 3,
        })

        expect(screen.getByText('No results found')).toBeInTheDocument()
        expect(
          screen.queryByText('No orders are waiting for your approval')
        ).not.toBeInTheDocument()
        // The view still opened: it is counted, with no org unit on the page.
        expect(await getSentEvents()).toEqual([
          {
            name: 'assigned_orders_view',
            params: { pending_count: 3, org_unit_count: 0 },
          },
        ])
      }
    )

    it('shows no results for an empty page past the end', () => {
      renderList({
        filters: makeFilters({ pendingMyApproval: true, page: 5 }),
        listOrders: { list: [] } as never,
        total: 12,
      })

      expect(screen.getByText('No results found')).toBeInTheDocument()
      expect(
        screen.queryByText("You don't have any orders")
      ).not.toBeInTheDocument()
    })

    it('keeps the existing no-orders state on All orders', async () => {
      renderList({ listOrders: { list: [] } as never, total: 0 })

      expect(screen.getByText("You don't have any orders")).toBeInTheDocument()
      expect(
        screen.queryByText('No orders are waiting for your approval')
      ).not.toBeInTheDocument()
      expect(await getSentEvents()).toEqual([])
    })
  })

  describe('error state', () => {
    it('shows the error message and retries by reloading the page', async () => {
      renderList({
        filters: makeFilters({ pendingMyApproval: true }),
        listOrders: { list: [] } as never,
        total: 0,
        approvalListError: true,
      })

      expect(
        screen.getByText(
          "We couldn't load the orders waiting for your approval."
        )
      ).toBeInTheDocument()
      expect(
        screen.queryByText('No orders are waiting for your approval')
      ).not.toBeInTheDocument()
      expect(screen.queryByText('No results found')).not.toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
      expect(mockReload).toHaveBeenCalledTimes(1)

      expect(await getSentEvents()).toEqual([
        { name: 'assigned_orders_error', params: {} },
      ])
    })

    it.each([
      ['desktop', true],
      ['mobile', false],
    ])('shows no pagination next to the error on %s', (_, isDesktop) => {
      mockUseScreenResize.mockReturnValue({ isDesktop })
      renderList({
        filters: makeFilters({ pendingMyApproval: true }),
        listOrders: { list: [] } as never,
        total: 0,
        approvalListError: true,
      })

      expect(screen.queryByText(/ of 0$/)).not.toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: 'Next Page' })
      ).not.toBeInTheDocument()
    })

    it('uses the CMS error and retry labels', () => {
      renderList({
        filters: makeFilters({ pendingMyApproval: true, text: 'chair' }),
        listOrders: { list: [] } as never,
        total: 0,
        approvalListError: true,
        labels: {
          assignedToMeErrorMessage: 'Erro ao carregar',
          retryLabel: 'Tentar de novo',
        },
      })

      expect(screen.getByText('Erro ao carregar')).toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: 'Tentar de novo' })
      ).toBeInTheDocument()
    })
  })

  describe('analytics', () => {
    it('sends assigned_orders_view with the pending count and distinct org units', async () => {
      renderList({
        filters: makeFilters({ pendingMyApproval: true }),
        listOrders: {
          list: [
            makeOrder('order-1', { id: 'unit-1', name: null }),
            makeOrder('order-2', { id: 'unit-2', name: null }),
            makeOrder('order-3', { id: 'unit-1', name: null }),
            makeOrder('order-4', null),
          ],
        } as never,
        total: 4,
        pendingApprovalsCount: 12,
      })

      expect(await getSentEvents()).toEqual([
        {
          name: 'assigned_orders_view',
          params: { pending_count: 12, org_unit_count: 2 },
        },
      ])
    })

    it('falls back to the list total when the count is unavailable', async () => {
      renderList({
        filters: makeFilters({ pendingMyApproval: true }),
        listOrders: { list: [makeOrder('order-1')] } as never,
        total: 7,
        pendingApprovalsCount: null,
      })

      expect(await getSentEvents()).toEqual([
        {
          name: 'assigned_orders_view',
          params: { pending_count: 7, org_unit_count: 0 },
        },
      ])
    })

    it('sends the event once per rendered state', async () => {
      const props: Partial<ListOrdersProps> = {
        filters: makeFilters({ pendingMyApproval: true }),
        listOrders: { list: [makeOrder('order-1')] } as never,
        total: 1,
      }
      const { rerender } = renderList(props)

      rerender(
        <ListOrders
          listOrders={props.listOrders as ListOrdersProps['listOrders']}
          total={1}
          perPage={10}
          filters={props.filters as ListOrdersProps['filters']}
          canViewAssignedToMe
        />
      )

      await waitFor(async () => {
        expect(await getSentEvents()).toHaveLength(1)
      })
    })

    it('sends no event on All orders', async () => {
      renderList({ pendingApprovalsCount: 3 })

      expect(await getSentEvents()).toEqual([])
    })

    it('sends no event when the user cannot view Assigned to me', async () => {
      renderList({
        canViewAssignedToMe: false,
        // A stale flag from the URL must not turn the view on.
        filters: makeFilters({ pendingMyApproval: true }),
        approvalListError: true,
      })

      expect(await getSentEvents()).toEqual([])
      expect(
        screen.queryByText(
          "We couldn't load the orders waiting for your approval."
        )
      ).not.toBeInTheDocument()
    })
  })

  describe('order selection', () => {
    function selectedOrderEvents() {
      return mockSendAnalyticsEvent.mock.calls
        .map(([event]) => event)
        .filter(({ name }) => name === 'assigned_orders_select_order')
    }

    // Lets the mount-time view event land first. Two dynamic imports of the
    // mocked SDK in flight at once can resolve the unmocked module in the
    // browser runner.
    async function renderAssigned(
      orgUnit: { id: string | null; name: string | null } | null,
      userUnitId: string | null
    ) {
      renderList({
        filters: makeFilters({ pendingMyApproval: true }),
        listOrders: { list: [makeOrder('order-1', orgUnit)] } as never,
        total: 1,
        userUnitId,
      })
      await flushDynamicImports()
    }

    function row() {
      return screen.getByRole('row', { name: 'View order order-1 details' })
    }

    it('tracks an order from another org unit, then opens it', async () => {
      await renderAssigned({ id: 'unit-2', name: null }, 'unit-1')

      fireEvent.click(row())
      await flushDynamicImports()

      expect(selectedOrderEvents()).toEqual([
        {
          name: 'assigned_orders_select_order',
          params: { order_id: 'order-1', is_other_org_unit: true },
        },
      ])
      expect(assignedHref).toBe(`${ORDERS_PATH}/order-1`)
    })

    it('sends the event before the order opens', async () => {
      await renderAssigned({ id: 'unit-2', name: null }, 'unit-1')
      let hrefWhenSent: string | null | undefined
      mockSendAnalyticsEvent.mockImplementationOnce(({ name }) => {
        if (name === 'assigned_orders_select_order') {
          hrefWhenSent = assignedHref
        }
      })

      fireEvent.click(row())
      await flushDynamicImports()

      expect(hrefWhenSent).toBeNull()
      expect(assignedHref).toBe(`${ORDERS_PATH}/order-1`)
    })

    it('reports the same org unit as not other', async () => {
      await renderAssigned({ id: 'unit-1', name: null }, 'unit-1')

      fireEvent.click(row())
      await flushDynamicImports()

      expect(selectedOrderEvents()).toEqual([
        {
          name: 'assigned_orders_select_order',
          params: { order_id: 'order-1', is_other_org_unit: false },
        },
      ])
    })

    it.each([
      ['the order has no org unit', null, 'unit-1'],
      ['the org unit id is missing', { id: null, name: null }, 'unit-1'],
      ["the user's org unit is unknown", { id: 'unit-2', name: null }, null],
    ] as const)('reports not other when %s', async (_, orgUnit, userUnitId) => {
      await renderAssigned(orgUnit, userUnitId)

      fireEvent.click(row())
      await flushDynamicImports()

      expect(selectedOrderEvents()).toEqual([
        {
          name: 'assigned_orders_select_order',
          params: { order_id: 'order-1', is_other_org_unit: false },
        },
      ])
    })

    it('tracks a row opened with Enter', async () => {
      await renderAssigned({ id: 'unit-2', name: null }, 'unit-1')

      fireEvent.keyDown(row(), { key: 'Enter' })
      await flushDynamicImports()

      expect(selectedOrderEvents()).toHaveLength(1)
      expect(assignedHref).toBe(`${ORDERS_PATH}/order-1`)
    })

    it('tracks a double click once', async () => {
      await renderAssigned({ id: 'unit-2', name: null }, 'unit-1')

      fireEvent.click(row())
      fireEvent.click(row())
      await flushDynamicImports()

      expect(selectedOrderEvents()).toHaveLength(1)
      expect(assignedHref).toBe(`${ORDERS_PATH}/order-1`)
    })

    it('opens the last row picked while another is opening', async () => {
      renderList({
        filters: makeFilters({ pendingMyApproval: true }),
        listOrders: {
          list: [
            makeOrder('order-1', { id: 'unit-2', name: null }),
            makeOrder('order-2', { id: 'unit-1', name: null }),
          ],
        } as never,
        total: 2,
        userUnitId: 'unit-1',
      })
      await flushDynamicImports()

      fireEvent.click(row())
      fireEvent.click(
        screen.getByRole('row', { name: 'View order order-2 details' })
      )
      await flushDynamicImports()

      expect(assignedHref).toBe(`${ORDERS_PATH}/order-2`)
    })

    it('lets a tab picked while the event is on its way win', async () => {
      await renderAssigned({ id: 'unit-2', name: null }, 'unit-1')

      fireEvent.click(row())
      fireEvent.click(screen.getByRole('tab', { name: 'All orders' }))
      await flushDynamicImports()

      expect(assignedHref).toBe(ORDERS_PATH)
    })

    it('lets a page change made while the event is on its way win', async () => {
      stubLocation('?pendingMyApproval=true')
      renderList({
        filters: makeFilters({ pendingMyApproval: true }),
        listOrders: {
          list: Array.from({ length: 10 }, (_, index) =>
            makeOrder(`order-${index + 1}`, { id: 'unit-2', name: null })
          ),
        } as never,
        total: 25,
        userUnitId: 'unit-1',
      })
      await flushDynamicImports()

      fireEvent.click(row())
      fireEvent.click(screen.getAllByRole('button', { name: 'Next Page' })[0])
      await flushDynamicImports()

      const url = new URL(assignedHref ?? '', 'http://localhost')
      expect(url.pathname).toBe(ORDERS_PATH)
      expect(url.searchParams.get('page')).toBe('2')
    })

    it('drops a pending open when the table unmounts', async () => {
      await renderAssigned({ id: 'unit-2', name: null }, 'unit-1')

      fireEvent.click(row())
      cleanup()
      await flushDynamicImports()

      expect(assignedHref).toBeNull()
    })

    it('opens the same row again after a cancelled navigation', async () => {
      await renderAssigned({ id: 'unit-2', name: null }, 'unit-1')

      fireEvent.click(row())
      await flushDynamicImports()
      // The navigation was cancelled: the list is still on screen.
      await act(
        () =>
          new Promise((resolve) => setTimeout(resolve, REPEAT_OPEN_GUARD_MS))
      )
      fireEvent.click(row())
      await flushDynamicImports()

      expect(selectedOrderEvents()).toHaveLength(2)
    })

    it('opens orders again once the page is shown from history', async () => {
      await renderAssigned({ id: 'unit-2', name: null }, 'unit-1')

      fireEvent.click(row())
      await flushDynamicImports()
      window.dispatchEvent(new Event('pageshow'))
      fireEvent.click(row())
      await flushDynamicImports()

      expect(selectedOrderEvents()).toHaveLength(2)
    })

    it('still opens the order when analytics fails', async () => {
      await renderAssigned({ id: 'unit-2', name: null }, 'unit-1')
      mockSendAnalyticsEvent.mockImplementationOnce(() => {
        throw new Error('analytics down')
      })

      fireEvent.click(row())
      await flushDynamicImports()

      expect(assignedHref).toBe(`${ORDERS_PATH}/order-1`)
    })

    it('sends no event on All orders and opens the order at once', async () => {
      renderList({
        listOrders: {
          list: [makeOrder('order-1', { id: 'unit-2', name: null })],
        } as never,
        total: 1,
        userUnitId: 'unit-1',
      })

      fireEvent.click(row())

      expect(assignedHref).toBe(`${ORDERS_PATH}/order-1`)
      await flushDynamicImports()
      expect(selectedOrderEvents()).toEqual([])
    })
  })
})
