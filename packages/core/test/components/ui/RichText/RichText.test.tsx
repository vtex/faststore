import { renderToString } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('src/server/content/utils', () => ({
  isContentPlatformSource: () => true,
}))

import { RichText } from '../../../../src/components/ui/RichText/RichText'

function text(value: string, format = 0) {
  return {
    detail: 0,
    format,
    mode: 'normal',
    style: '',
    text: value,
    type: 'text',
    version: 1,
  }
}

function element(type: string, children: unknown[], extra = {}) {
  return {
    children,
    direction: null,
    format: '',
    indent: 0,
    type,
    version: 1,
    ...extra,
  }
}

function renderOnServer(children: unknown[]) {
  return renderToString(
    <RichText content={JSON.stringify({ root: element('root', children) })} />
  )
}

describe('RichText on the server', () => {
  it('runs without a DOM', () => {
    expect(typeof document).toBe('undefined')
  })

  it('puts Content Platform rich text in the initial HTML', () => {
    const html = renderOnServer([
      element('heading', [text('Size guide')], { tag: 'h2' }),
      element('paragraph', [
        text('Read the '),
        element('link', [text('returns policy', 1)], { url: '/returns' }),
      ]),
      element('list', [element('listitem', [text('Cotton')], { value: 1 })], {
        listType: 'bullet',
        start: 1,
        tag: 'ul',
      }),
      {
        type: 'image',
        version: 1,
        src: 'https://cdn.example.com/a.png?x=1&y=2',
        altText: 'A "nice" picture',
        alignment: 'center',
        widthPercent: 60,
      },
    ])

    expect(html).toContain('<h2><span')
    expect(html).toContain('>Size guide</span></h2>')
    expect(html).toContain('<a href="/returns">')
    expect(html).toContain('returns policy</strong>')
    expect(html).toContain('data-fs-rich-text-list="true"')
    expect(html).toContain('src="https://cdn.example.com/a.png?x=1&amp;y=2"')
    expect(html).toContain('alt="A &quot;nice&quot; picture"')
  })

  it('escapes text and attributes', () => {
    const html = renderOnServer([
      element('paragraph', [
        text('<img src=x onerror=alert(1)>'),
        element('link', [text('link')], {
          url: 'https://example.com/"><script>alert(1)</script>',
        }),
      ]),
      element('heading', [text('Title')], { tag: 'script' }),
    ])

    expect(html).not.toMatch(/<img|<script/)
  })

  it.each([
    'javascript:alert(1)',
    'JavaScript:alert(1)',
    ' javascript:alert(1)',
    'java\nscript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
  ])('does not render a link to %j', (url) => {
    const html = renderOnServer([element('link', [text('link')], { url })])
    const href = /href="([^"]*)"/.exec(html)?.[1] ?? ''

    expect(href).not.toMatch(/^\s*(j\s*a\s*v\s*a|data)/i)
  })

  it('keeps the text of a node type it does not know', () => {
    expect(
      renderOnServer([element('callout', [text('Free shipping')])])
    ).toContain('Free shipping')
  })
})
