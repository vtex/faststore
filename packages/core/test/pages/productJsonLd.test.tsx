import { ProductJsonLd } from 'next-seo'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { stripHtml } from '../../src/utils/stripHtml'

// The PDP passes the catalog description, as plain text, to next-seo's
// ProductJsonLd, which renders it inside a <script>. Decoded text can contain
// `</script>`, so this checks that next-seo still escapes string values.
describe('PDP Product JSON-LD', () => {
  it('does not let a decoded description close the script tag', () => {
    const description = stripHtml(
      '&lt;/script&gt;&lt;script&gt;alert(1)&lt;/script&gt; &amp; more'
    )

    expect(description).toBe('</script><script>alert(1)</script> & more')

    const markup = renderToStaticMarkup(
      <ProductJsonLd
        useAppDir
        productName="Product"
        description={description}
      />
    )

    expect(markup.match(/<script/g)).toHaveLength(1)
    expect(markup.match(/<\/script>/g)).toHaveLength(1)
    expect(markup).not.toContain('alert(1)</script>')
  })
})
