import { act, render, renderHook } from '@testing-library/react'
import React, { Suspense } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { beforeEach, describe, expect, test, vi } from 'vitest'

import { SearchProvider, useSearch } from '../../src'
import { useSearchState } from '../../src/search/globalState/useSearchState'

const facets = [
  { key: 'category-1', value: 'office' },
  { key: 'fuzzy', value: 'auto' },
]

const providerProps = {
  base: '/office',
  sort: 'price_desc' as const,
  term: null,
  page: 0,
  selectedFacets: facets,
  itemsPerPage: 24,
}

type Seen = {
  itemsPerPage: number
  sort: string
  facets: string[]
  base: string
}

const describeSearch = (search: ReturnType<typeof useSearch>): Seen => ({
  itemsPerPage: search.itemsPerPage,
  sort: search.state.sort,
  facets: search.state.selectedFacets.map((facet) => facet.key),
  base: search.state.base,
})

function Probe({ seen }: { seen: Seen[] }) {
  const search = useSearch()
  seen.push(describeSearch(search))

  return <span>{`${search.itemsPerPage}:${search.state.sort}`}</span>
}

const expectedFromProps: Seen = {
  itemsPerPage: 24,
  sort: 'price_desc',
  facets: ['category-1', 'fuzzy'],
  base: '/office',
}

beforeEach(() => {
  // The search store is global: start every test from its initial state.
  useSearchState.setState(useSearchState.getInitialState(), true)
})

describe('useSearch inside a SearchProvider', () => {
  test('uses the provider props on the server render', () => {
    const seen: Seen[] = []

    const html = renderToString(
      <SearchProvider {...providerProps}>
        <Probe seen={seen} />
      </SearchProvider>
    )

    expect(html).toContain('24:price_desc')
    expect(seen).toEqual([expectedFromProps])
    // Nothing is written to the global store on the server.
    expect(useSearchState.getState().itemsPerPage).toBe(0)
  })

  test('uses the provider props on the first client render and syncs the store without re-rendering', () => {
    const seen: Seen[] = []

    render(
      <SearchProvider {...providerProps}>
        <Probe seen={seen} />
      </SearchProvider>
    )

    expect(seen).toEqual([expectedFromProps])

    const store = useSearchState.getState()
    expect(store.itemsPerPage).toBe(24)
    expect(store.state.sort).toBe('price_desc')
    expect(store.state.selectedFacets).toEqual(facets)
  })

  test('serializedState reflects the provider props before the store syncs', () => {
    const urls: string[] = []

    function ReadUrl() {
      const { serializedState } = useSearch()
      urls.push(serializedState().pathname + serializedState().search)
      return null
    }

    renderToString(
      <SearchProvider {...providerProps}>
        <ReadUrl />
      </SearchProvider>
    )

    expect(urls[0]).toBe(
      '/office?category-1=office&fuzzy=auto&facets=category-1%2Cfuzzy&sort=price_desc&page=0'
    )
  })

  test('store updates win once the provider has synced', () => {
    const { result } = renderHook(useSearch, {
      wrapper: ({ children }) => (
        <SearchProvider {...providerProps}>{children}</SearchProvider>
      ),
    })

    act(() => {
      result.current.setState({ sort: 'name_asc' })
    })

    expect(result.current.state.sort).toBe('name_asc')
    expect(result.current.itemsPerPage).toBe(24)
  })

  test('new provider props are used on the first render after they change', () => {
    const seen: Seen[] = []
    const { rerender } = render(
      <SearchProvider {...providerProps}>
        <Probe seen={seen} />
      </SearchProvider>
    )

    seen.length = 0
    rerender(
      <SearchProvider
        {...providerProps}
        base="/kitchen"
        sort="score_desc"
        itemsPerPage={12}
        selectedFacets={[{ key: 'category-1', value: 'kitchen' }]}
      >
        <Probe seen={seen} />
      </SearchProvider>
    )

    expect(seen[0]).toEqual({
      itemsPerPage: 12,
      sort: 'score_desc',
      facets: ['category-1'],
      base: '/kitchen',
    })
    expect(useSearchState.getState().state.base).toBe('/kitchen')
  })

  test('a new navigation to an equivalent URL resets the filters the shopper changed', () => {
    // e.g. searching the same term again from the header after filtering
    const { rerender } = render(
      <SearchProvider {...providerProps}>
        <span />
      </SearchProvider>
    )

    act(() => {
      useSearchState.getState().setState({
        selectedFacets: [...facets, { key: 'brand', value: 'acme' }],
      })
    })

    // Same content, but a new `selectedFacets` array: a new URL parse.
    rerender(
      <SearchProvider {...providerProps} selectedFacets={[...facets]}>
        <span />
      </SearchProvider>
    )

    expect(useSearchState.getState().state.selectedFacets).toEqual(facets)
  })

  test('serializedState reads the live store after a setState in the same handler', () => {
    let search: ReturnType<typeof useSearch> | undefined

    function Capture() {
      search = useSearch()
      return null
    }

    render(
      <SearchProvider {...providerProps}>
        <Capture />
      </SearchProvider>
    )

    act(() => {
      search?.setState({ sort: 'name_asc' })
      expect(search?.serializedState().searchParams.get('sort')).toBe(
        'name_asc'
      )
    })
  })

  test('calls onChange once, with the fully applied state, on mount', () => {
    const onChange = vi.fn()

    render(
      <SearchProvider {...providerProps} onChange={onChange}>
        <span />
      </SearchProvider>
    )

    expect(onChange).toHaveBeenCalledTimes(1)
    const url: URL = onChange.mock.calls[0][0]
    expect(url.pathname).toBe('/office')
    expect(url.searchParams.get('sort')).toBe('price_desc')
    expect(url.searchParams.getAll('category-1')).toEqual(['office'])
  })

  test('hydrates a Suspense boundary without mismatches or updates before hydration', async () => {
    function AppStart() {
      // Same call the store front makes during its first render.
      const { start } = useSearch()
      start('/office', { itemsPerPage: 12 })
      return null
    }

    const tree = (withStart: boolean) => (
      <>
        {withStart && <AppStart />}
        <SearchProvider {...providerProps}>
          <Suspense fallback={<span>fallback</span>}>
            <Probe seen={[]} />
          </Suspense>
        </SearchProvider>
      </>
    )

    // Server process: no `start` side effects reach the client store.
    const html = renderToString(tree(false))
    useSearchState.setState(useSearchState.getInitialState(), true)

    const container = document.createElement('div')
    container.innerHTML = html
    document.body.appendChild(container)

    const recoverableErrors: unknown[] = []
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    let root: ReturnType<typeof hydrateRoot> | undefined
    await act(async () => {
      root = hydrateRoot(container, tree(true), {
        onRecoverableError: (error) => recoverableErrors.push(error),
      })
    })

    consoleError.mockRestore()
    const text = container.textContent

    act(() => root?.unmount())
    container.remove()

    expect(recoverableErrors).toEqual([])
    expect(text).toBe('24:price_desc')
  })
})

describe('useSearch outside a SearchProvider', () => {
  test('reads the global store', () => {
    const { result } = renderHook(useSearch)

    expect(result.current.itemsPerPage).toBe(0)

    act(() => {
      result.current.setItemsPerPage(5)
    })

    expect(result.current.itemsPerPage).toBe(5)
  })
})
