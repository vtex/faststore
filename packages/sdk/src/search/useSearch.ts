import { useCallback, useContext, useRef, useSyncExternalStore } from 'react'

import format from '../utils/format'
import type { SearchContext } from './Provider'
import {
  useSearchState,
  type UseSearchState,
} from './globalState/useSearchState'
import {
  type ProviderSnapshot,
  ProviderSnapshotContext,
} from './providerSnapshot'

/**
 * Inside a `SearchProvider`, uses the provider's props until the global store
 * has applied them. This keeps the server render, the hydration render and the
 * first client render on the page's own search state, instead of the store's
 * initial (or previous page's) state.
 *
 * The server snapshot always applies the props: it must describe what the
 * server rendered, even for Suspense boundaries that hydrate after the
 * provider has already synced the store.
 */
const select = (
  store: UseSearchState,
  provider: ProviderSnapshot | null,
  isServerSnapshot = false
): UseSearchState => {
  if (!provider || (!isServerSnapshot && provider.applied.current)) {
    return store
  }

  const state = { ...store.state, ...provider.state }

  return {
    ...store,
    state,
    itemsPerPage: provider.itemsPerPage || store.itemsPerPage,
    // This object outlives the sync (see `isSameSnapshot`), so it must read the
    // live store from then on.
    serializedState: () =>
      provider.applied.current ? store.serializedState() : format(state),
  }
}

// The store only holds data in these fields; everything else is a stable
// action. Comparing by content keeps the returned object stable when the
// store catches up with the provider, so that update does not re-render
// (and, during hydration, does not interrupt) the components reading it.
// `initialized` is left out on purpose: only `start` reads it (from the store
// itself), and `start` flips it during the app's first render.
const isSameSnapshot = (a: UseSearchState, b: UseSearchState) =>
  a === b ||
  (a.itemsPerPage === b.itemsPerPage &&
    a.pages.length === b.pages.length &&
    a.pages.every((page, index) => page === b.pages[index]) &&
    format(a.state).href === format(b.state).href)

export const useSearch = (): SearchContext => {
  const provider = useContext(ProviderSnapshotContext)
  const cache = useRef<UseSearchState | null>(null)

  const read = useCallback(
    (store: UseSearchState, isServerSnapshot = false) => {
      const next = select(store, provider, isServerSnapshot)

      if (cache.current && isSameSnapshot(cache.current, next)) {
        return cache.current
      }

      cache.current = next

      return next
    },
    [provider]
  )

  const getSnapshot = useCallback(() => read(useSearchState.getState()), [read])
  const getServerSnapshot = useCallback(
    () => read(useSearchState.getInitialState(), true),
    [read]
  )

  return useSyncExternalStore(
    useSearchState.subscribe,
    getSnapshot,
    getServerSnapshot
  )
}
