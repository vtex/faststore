const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
}

// Tags that separate words visually, so removing them must not glue the text
// on each side together.
const BLOCK_TAGS = new Set([
  'address',
  'article',
  'aside',
  'blockquote',
  'br',
  'dd',
  'div',
  'dl',
  'dt',
  'figcaption',
  'figure',
  'footer',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'header',
  'hr',
  'li',
  'main',
  'nav',
  'ol',
  'p',
  'pre',
  'section',
  'table',
  'tbody',
  'td',
  'tfoot',
  'th',
  'thead',
  'tr',
  'ul',
])

const replaceTag = (_tag: string, name: string) =>
  BLOCK_TAGS.has(name.toLowerCase()) ? ' ' : ''

const decodeEntity = (entity: string, code: string) => {
  const lower = code.toLowerCase()

  if (lower.startsWith('#')) {
    const codePoint = lower.startsWith('#x')
      ? Number.parseInt(lower.slice(2), 16)
      : Number.parseInt(lower.slice(1), 10)

    try {
      return String.fromCodePoint(codePoint)
    } catch {
      return entity
    }
  }

  return NAMED_ENTITIES[lower] ?? entity
}

/**
 * Turns an HTML fragment (e.g. a catalog product description) into plain text
 * for meta tags and structured data: drops comments, `script`/`style`
 * contents and tags, decodes the basic HTML entities and collapses
 * whitespace. The text is not truncated.
 *
 * The result is plain text, not safe HTML: it must still be escaped where it
 * is rendered (React and next-seo do that).
 */
export function stripHtml(html?: string | null) {
  if (!html) {
    return ''
  }

  return (
    html
      .replaceAll(/<!--[\s\S]*?-->/g, ' ')
      .replaceAll(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
      // The tag name and its attributes can't match the same characters, so
      // the regex can't backtrack over a long unclosed tag.
      .replaceAll(/<\/?([a-z][\w-]*)(?:[^\w>-][^>]*)?>/gi, replaceTag)
      // Decoded in a single pass, so `&amp;lt;` becomes `&lt;`, not `<`.
      .replaceAll(/&(#\d+|#x[\da-f]+|[a-z]+);/gi, decodeEntity)
      .replaceAll(/\s+/g, ' ')
      .trim()
  )
}
