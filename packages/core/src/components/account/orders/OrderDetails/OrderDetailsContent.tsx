import type { PropsWithChildren } from 'react'

import storeConfig from 'discovery.config'

/**
 * Wrapper of the order details content.
 *
 * With the page `main` landmark on (`experimental.mainLandmark`), it is a `div`
 * so the page does not get nested `main` elements; otherwise it stays a `main`.
 */
export function OrderDetailsContent({ children }: Readonly<PropsWithChildren>) {
  const Element =
    storeConfig.experimental?.mainLandmark === true ? 'div' : 'main'

  return <Element data-fs-order-details-content>{children}</Element>
}
