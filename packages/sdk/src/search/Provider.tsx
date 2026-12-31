import type { PropsWithChildren } from 'react'
import React, {
  createContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react'
import deepEquals from 'fast-deep-equal'

import type { State as SearchState } from '../types'
import {
  useSearchState,
  type UseSearchState,
} from './globalState/useSearchState'
import {
  getProviderKey,
  type ProviderSnapshot,
  ProviderSnapshotContext,
} from './providerSnapshot'

export interface SearchContext extends UseSearchState {}

export const Context = createContext<SearchContext | undefined>(undefined)

type Props = Partial<
  SearchState & {
    onChange?: (url: URL) => void
    itemsPerPage?: number
    shouldResetInfiniteScroll?: boolean
  }
>

// Layout effects run before the children's passive effects and before paint,
// so the store is in sync with the props before anything else reads it.
const useIsomorphicLayoutEffect =
  globalThis.window === undefined ? useEffect : useLayoutEffect

export const Provider = ({
  children,
  itemsPerPage,
  onChange,
  shouldResetInfiniteScroll,
  ...rest
}: PropsWithChildren<Props>) => {
  const key = getProviderKey(rest, itemsPerPage)
  const latestRest = useRef(rest)
  latestRest.current = rest

  const snapshot = useMemo<ProviderSnapshot>(
    () => ({ state: rest, itemsPerPage, applied: { current: false } }),
    // `rest` is a new object on every render; `key` tracks its content. A new
    // `selectedFacets` reference means a new navigation, even to an equivalent
    // URL, and must reset the filters the shopper changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, rest.selectedFacets]
  )

  useIsomorphicLayoutEffect(() => {
    return useSearchState.subscribe(() => {
      onChange?.(useSearchState.getState().serializedState())
    })
  }, [onChange])

  // Apply the props to the global store in a single update, so subscribers
  // (and `onChange`) never see a partially applied state.
  useIsomorphicLayoutEffect(() => {
    // Layout effects run again when a Suspense boundary above is revealed.
    if (snapshot.applied.current) return

    const current = useSearchState.getState()
    const nextState = { ...current.state, ...latestRest.current }
    const nextItemsPerPage =
      itemsPerPage && itemsPerPage !== current.itemsPerPage
        ? itemsPerPage
        : current.itemsPerPage
    const stateChanged = deepEquals(current.state, nextState) === false

    if (stateChanged || nextItemsPerPage !== current.itemsPerPage) {
      useSearchState.setState({
        ...(stateChanged ? { state: nextState } : {}),
        itemsPerPage: nextItemsPerPage,
      })
    }

    snapshot.applied.current = true
  }, [snapshot])

  // Stable, content-based key for the search "content" (term/sort/facets).
  // `parseSearchState` produces a new `selectedFacets` array on every URL parse
  // even when the content hasn't changed, so we cannot rely on referential
  // equality to gate the infinite scroll reset.
  const searchContentKey = useMemo(
    () =>
      JSON.stringify({
        term: rest.term ?? null,
        sort: rest.sort ?? null,
        selectedFacets: rest.selectedFacets ?? [],
      }),
    [rest.term, rest.sort, rest.selectedFacets]
  )

  useEffect(() => {
    if (shouldResetInfiniteScroll) {
      useSearchState.getState().resetInfiniteScroll(rest.page ?? 0)
    }
    // `rest.page` is intentionally excluded from deps: the reset must happen
    // only when the search content (term/sort/facets) changes, not when the
    // URL `?page=` changes alone (e.g., when the Sentinel reflects the page
    // currently in viewport). The value read here is the latest at the moment
    // the effect runs, which matches the intent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchContentKey, shouldResetInfiniteScroll])

  return (
    <ProviderSnapshotContext.Provider value={snapshot}>
      {children}
    </ProviderSnapshotContext.Provider>
  )
}
