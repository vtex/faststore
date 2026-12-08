/// <reference types="cypress" />
/**
 * Cypress tests for testing Seo tags, like canonicals, index/noindex and structured data
 *
 * TODO: Improve structured data validaton by actually using schema.org's schemas
 */

import { cypress, storeUrl } from '../../discovery.config'
import { options } from '../global'

const { pages } = cypress

describe('Home Page Seo', () => {
  beforeEach(() => {
    cy.clearIDB()
  })

  it('has meta/canonical/link tags', () => {
    cy.visit(pages.home, options)
    cy.waitForHydration()

    cy.title().should('exist')
    cy.get('meta[name="description"]').should('exist')
    cy.get('meta[name="robots"]')
      .should('exist')
      .should(($el) => {
        expect($el.attr('content')).to.eq('index,follow')
      })
    cy.get('link[rel="canonical"]')
      .should('exist')
      .should(($link) => {
        expect($link.attr('href')).to.eq(storeUrl)
      })
  })

  it('has WebSite structured data without the retired sitelinks search box', () => {
    cy.visit(pages.home, options)
    cy.waitForHydration()

    cy.get('script[type="application/ld+json"]')
      .should('exist')
      .should(($el) => {
        const [...jsons] = $el.map((idx) => JSON.parse($el[idx].innerHTML))
        const website = jsons.find((json) => json['@type'] === 'WebSite')

        expect(website).to.not.be.undefined
        expect(website['@context']).to.eq('https://schema.org')
        expect(website).to.not.have.property('potentialAction')
      })
  })

  it('has OpenGraph and Twitter tags', () => {
    cy.visit(pages.home, options)
    cy.waitForHydration()

    cy.get('meta[property="og:type"]')
      .should('exist')
      .should(($el) => {
        expect($el.attr('content')).to.eq('website')
      })

    cy.get('meta[property="og:title"]')
      .should('exist')
      .should(($el) => {
        expect($el.attr('content')).to.be.a('string')
      })

    cy.get('meta[property="og:description"]')
      .should('exist')
      .should(($el) => {
        expect($el.attr('content')).to.be.a('string')
      })

    cy.get('meta[name="twitter:card"]')
      .should('exist')
      .should(($el) => {
        expect($el.attr('content')).to.eq('summary_large_image')
      })
  })
})

describe('Product Page Seo', () => {
  beforeEach(() => {
    cy.clearIDB()
  })

  it('has meta/canonical/link tags', () => {
    cy.visit(pages.pdp, options)
    cy.waitForHydration()

    cy.title().should('exist')
    cy.get('meta[name="description"]').should('exist')
    cy.get('meta[name="robots"]')
      .should('exist')
      .should(($el) => {
        expect($el.attr('content')).to.eq('index,follow')
      })

    cy.get('link[rel="canonical"]')
      .should('exist')
      .and(($link) => {
        const href = $link.attr('href')
        const regex = new RegExp(`^${href.split('/')[0]}`)
        expect(`${storeUrl}${pages.pdp}`).to.match(regex)
      })
  })

  it('has structured data', () => {
    cy.visit(pages.pdp, options)
    cy.waitForHydration()

    // Assert there is at least one Product and BreadcrumbList on structured data tags
    cy.get('script[type="application/ld+json"]')
      .should('exist')
      .should(($el) => {
        const [...jsons] = $el.map((idx) => JSON.parse($el[idx].innerHTML))

        jsons.forEach((x) => {
          expect(x['@context']).to.eq('https://schema.org')
        })

        expect(jsons.find((json) => json['@type'] === 'Product')).to.not.null
        expect(jsons.find((json) => json['@type'] === 'BreadcrumbList')).to.not
          .null
      })

    // The last breadcrumb item is the product: it must point to the canonical
    // URL, not to the SKU path.
    cy.get('link[rel="canonical"]').then(($link) => {
      cy.get('script[type="application/ld+json"]').should(($el) => {
        const [...jsons] = $el.map((idx) => JSON.parse($el[idx].innerHTML))
        const { itemListElement } = jsons.find(
          (json) => json['@type'] === 'BreadcrumbList'
        )

        expect(itemListElement.at(-1).item).to.eq($link.attr('href'))
      })
    })
  })

  it('has descriptions without HTML', () => {
    cy.visit(pages.pdp, options)
    cy.waitForHydration()

    const hasTag = /<\/?[a-z][^>]*>/i

    cy.get('meta[name="description"]').should(($el) => {
      expect($el.attr('content')).to.not.match(hasTag)
    })
    cy.get('meta[property="og:description"]').should(($el) => {
      expect($el.attr('content')).to.not.match(hasTag)
    })
    cy.get('script[type="application/ld+json"]').should(($el) => {
      const [...jsons] = $el.map((idx) => JSON.parse($el[idx].innerHTML))
      const product = jsons.find((json) => json['@type'] === 'Product')

      expect(product.description).to.be.a('string').and.not.match(hasTag)
    })
  })

  it('has OpenGraph and Twitter tags', () => {
    cy.visit(pages.pdp, options)
    cy.waitForHydration()

    cy.get('meta[property="og:url"]')
      .should('exist')
      .should(($el) => {
        expect($el.attr('content')).to.be.a('string')
      })

    cy.get('meta[property="og:type"]')
      .should('exist')
      .should(($el) => {
        expect($el.attr('content')).to.eq('product')
      })

    cy.get('meta[property="og:title"]')
      .should('exist')
      .should(($el) => {
        expect($el.attr('content')).to.be.a('string')
      })

    cy.get('meta[property="og:image"]')
      .should('exist')
      .should(($el) => {
        expect($el.attr('content')).to.be.a('string')
      })

    cy.get('meta[property="og:image:alt"]')
      .should('exist')
      .should(($el) => {
        expect($el.attr('content')).to.be.a('string')
      })

    cy.get('meta[property="product:price:amount"]')
      .should('exist')
      .should(($el) => {
        expect($el.attr('content')).to.be.a('string')
      })

    cy.get('meta[name="twitter:card"]')
      .should('exist')
      .should(($el) => {
        expect($el.attr('content')).to.eq('summary_large_image')
      })
  })
})

describe('Collection Page Seo', () => {
  beforeEach(() => {
    cy.clearIDB()
  })

  it('has meta/canonical/link tags', () => {
    cy.visit(pages.collection, options)
    cy.waitForHydration()

    cy.title().should('exist')
    cy.get('meta[name="description"]').should('exist')
    cy.get('meta[name="robots"]')
      .should('exist')
      .should(($el) => {
        expect($el.attr('content')).to.eq('index,follow')
      })
    cy.get('link[rel="canonical"]')
      .should('exist')
      .should(($link) => {
        expect($link.attr('href')).to.eq(`${storeUrl}${pages.collection}`)
      })
  })

  it('has structured data', () => {
    cy.visit(pages.collection, options)
    cy.waitForHydration()

    // Assert there is at least one BreadcrumbList on structured data tags
    cy.get('script[type="application/ld+json"]')
      .should('exist')
      .should(($el) => {
        const [...jsons] = $el.map((idx) => JSON.parse($el[idx].innerHTML))

        jsons.forEach((x) => {
          expect(x['@context']).to.eq('https://schema.org')
        })

        expect(jsons.find((json) => json['@type'] === 'BreadcrumbList')).to.not
          .null
      })
  })

  it('has OpenGraph and Twitter tags', () => {
    cy.visit(pages.collection, options)
    cy.waitForHydration()

    cy.get('meta[property="og:type"]')
      .should('exist')
      .should(($el) => {
        expect($el.attr('content')).to.eq('website')
      })

    cy.get('meta[property="og:title"]')
      .should('exist')
      .should(($el) => {
        expect($el.attr('content')).to.be.a('string')
      })

    cy.get('meta[property="og:description"]')
      .should('exist')
      .should(($el) => {
        expect($el.attr('content')).to.be.a('string')
      })

    cy.get('meta[name="twitter:card"]')
      .should('exist')
      .should(($el) => {
        expect($el.attr('content')).to.eq('summary_large_image')
      })
  })
})

describe('Filtered Collection Page Seo', () => {
  it('has canonical pointing to parent url', () => {
    cy.visit(pages.collection_filtered, options)
    cy.waitForHydration()

    cy.get('link[rel="canonical"]')
      .should('exist')
      .should(($link) => {
        expect($link.attr('href')).to.eq(`${storeUrl}${pages.collection}`)
      })
  })

  it('has structured data', () => {
    cy.visit(pages.collection_filtered, options)
    cy.waitForHydration()

    // Assert there is at least one BreadcrumbList on structured data tags
    cy.get('script[type="application/ld+json"]')
      .should('exist')
      .should(($el) => {
        const [...jsons] = $el.map((idx) => JSON.parse($el[idx].innerHTML))

        jsons.forEach((x) => {
          expect(x['@context']).to.eq('https://schema.org')
        })

        expect(jsons.find((json) => json['@type'] === 'BreadcrumbList')).to.not
          .null
      })
  })

  it('has OpenGraph and Twitter tags', () => {
    cy.visit(pages.collection_filtered, options)
    cy.waitForHydration()

    cy.get('meta[property="og:type"]')
      .should('exist')
      .should(($el) => {
        expect($el.attr('content')).to.eq('website')
      })

    cy.get('meta[property="og:title"]')
      .should('exist')
      .should(($el) => {
        expect($el.attr('content')).to.be.a('string')
      })

    cy.get('meta[property="og:description"]')
      .should('exist')
      .should(($el) => {
        expect($el.attr('content')).to.be.a('string')
      })

    cy.get('meta[name="twitter:card"]')
      .should('exist')
      .should(($el) => {
        expect($el.attr('content')).to.eq('summary_large_image')
      })
  })
})

describe('Search Page Seo', () => {
  it('has meta/canonical/link tags', () => {
    cy.visit(pages.search, options)
    cy.waitForHydration()

    cy.title().should('exist')
    cy.get('meta[name="description"]').should('exist')
    cy.get('meta[name="robots"]')
      .should('exist')
      .should(($el) => {
        expect($el.attr('content')).to.eq('noindex,follow')
      })
    cy.get('link[rel="canonical"]').should('not.exist')
  })

  it('has OpenGraph and Twitter tags', () => {
    cy.visit(pages.search, options)
    cy.waitForHydration()

    cy.get('meta[property="og:type"]')
      .should('exist')
      .should(($el) => {
        expect($el.attr('content')).to.eq('website')
      })

    cy.get('meta[property="og:title"]')
      .should('exist')
      .should(($el) => {
        expect($el.attr('content')).to.be.a('string')
      })

    cy.get('meta[property="og:description"]')
      .should('exist')
      .should(($el) => {
        expect($el.attr('content')).to.be.a('string')
      })

    cy.get('meta[name="twitter:card"]')
      .should('exist')
      .should(($el) => {
        expect($el.attr('content')).to.eq('summary_large_image')
      })
  })
})
