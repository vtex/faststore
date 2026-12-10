import { describe, expect, it } from 'vitest'
import { stripHtml } from '../../src/utils/stripHtml'

describe('stripHtml', () => {
  it('returns an empty string for empty input', () => {
    expect(stripHtml(undefined)).toBe('')
    expect(stripHtml(null)).toBe('')
    expect(stripHtml('')).toBe('')
  })

  it('keeps plain text as is', () => {
    expect(stripHtml('A 27-inch 4K monitor')).toBe('A 27-inch 4K monitor')
  })

  it('removes tags and keeps words apart across block elements', () => {
    expect(
      stripHtml(
        '<p>First <strong>bold</strong> line</p><p>Second<br/>line</p><ul><li>One</li><li>Two</li></ul>'
      )
    ).toBe('First bold line Second line One Two')
  })

  it('matches block tags case-insensitively and removes unknown tags', () => {
    expect(
      stripHtml('One<DIV>Two</DIV><H2>Three</H2><my-tag>Four</my-tag>')
    ).toBe('One Two Three Four')
  })

  it('removes tags with attributes and self-closing tags', () => {
    expect(
      stripHtml('a<br/>b<hr class="x">c<img src="/i.png" alt="i">d<p\ndata-x>e')
    ).toBe('a b cd e')
  })

  it('keeps a long unclosed tag as text', () => {
    const unclosed = `<a${'b'.repeat(50_000)}`

    expect(stripHtml(unclosed)).toBe(unclosed)
  })

  it('does not split words around inline tags', () => {
    expect(stripHtml('Ultra<b>wide</b> <a href="/x">screen</a>')).toBe(
      'Ultrawide screen'
    )
  })

  it('drops comments and script/style contents', () => {
    expect(
      stripHtml(
        'Before<!-- hidden --><script>alert("x")</script><style>p{color:red}</style> after'
      )
    ).toBe('Before after')
  })

  it('decodes basic named and numeric entities', () => {
    expect(
      stripHtml(
        'Tom &amp; Jerry &lt;3 &quot;quoted&quot; &apos;single&#39; caf&#233; &#x2713;&nbsp;ok'
      )
    ).toBe(`Tom & Jerry <3 "quoted" 'single' café ✓ ok`)
  })

  it('decodes Latin-1 and typographic named entities', () => {
    expect(
      stripHtml(
        '<p>Geladeira com prote&ccedil;&atilde;o, inox &eacute; &uacute;nica &ndash; 110V&reg;</p>'
      )
    ).toBe('Geladeira com proteção, inox é única – 110V®')
    expect(
      stripHtml(
        '&Eacute;t&eacute; &OElig;uvre&trade; &lsquo;a&rsquo; &ldquo;b&rdquo; &hellip; &euro;5 &frac12; m&sup2;'
      )
    ).toBe('Été Œuvre™ ‘a’ “b” … €5 ½ m²')
  })

  it('matches named entities case-sensitively, except the legacy basics', () => {
    expect(stripHtml('&Ccedil; &ccedil; &CCEDIL; &AMP; &LT;b&GT;')).toBe(
      'Ç ç &CCEDIL; & <b>'
    )
  })

  it('decodes entities in a single pass', () => {
    expect(stripHtml('&amp;lt;b&amp;gt;')).toBe('&lt;b&gt;')
  })

  it('keeps unknown or invalid entities and lone angle brackets', () => {
    expect(stripHtml('&unknown; &#99999999; price < 10 > 5')).toBe(
      '&unknown; &#99999999; price < 10 > 5'
    )
  })

  it('does not turn escaped markup into tags', () => {
    expect(stripHtml('&lt;script&gt;alert(1)&lt;/script&gt;')).toBe(
      '<script>alert(1)</script>'
    )
  })

  it('collapses whitespace and does not truncate long text', () => {
    const long = 'word '.repeat(200)

    expect(stripHtml(`  <p>\n\t${long}</p>  `)).toBe(long.trim())
    expect(stripHtml(`<p>${long}</p>`).length).toBe(long.trim().length)
  })
})
