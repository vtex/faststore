// HTML 4 named entities: Latin-1 (U+00A0 to U+00FF, in order) and common
// typographic symbols. Catalog rich text often stores accents and symbols this
// way (`prote&ccedil;&atilde;o`, `&reg;`, `&ndash;`). Names are case-sensitive.
const LATIN_1 = `
  nbsp iexcl cent pound curren yen brvbar sect uml copy ordf laquo not shy
  reg macr deg plusmn sup2 sup3 acute micro para middot cedil sup1 ordm
  raquo frac14 frac12 frac34 iquest Agrave Aacute Acirc Atilde Auml Aring
  AElig Ccedil Egrave Eacute Ecirc Euml Igrave Iacute Icirc Iuml ETH
  Ntilde Ograve Oacute Ocirc Otilde Ouml times Oslash Ugrave Uacute Ucirc
  Uuml Yacute THORN szlig agrave aacute acirc atilde auml aring aelig
  ccedil egrave eacute ecirc euml igrave iacute icirc iuml eth ntilde
  ograve oacute ocirc otilde ouml divide oslash ugrave uacute ucirc uuml
  yacute thorn yuml
`

const TYPOGRAPHIC: Record<string, number> = {
  OElig: 338,
  oelig: 339,
  Scaron: 352,
  scaron: 353,
  Yuml: 376,
  fnof: 402,
  circ: 710,
  tilde: 732,
  ensp: 8194,
  emsp: 8195,
  thinsp: 8201,
  zwnj: 8204,
  zwj: 8205,
  lrm: 8206,
  rlm: 8207,
  ndash: 8211,
  mdash: 8212,
  lsquo: 8216,
  rsquo: 8217,
  sbquo: 8218,
  ldquo: 8220,
  rdquo: 8221,
  bdquo: 8222,
  dagger: 8224,
  Dagger: 8225,
  bull: 8226,
  hellip: 8230,
  permil: 8240,
  prime: 8242,
  Prime: 8243,
  lsaquo: 8249,
  rsaquo: 8250,
  oline: 8254,
  frasl: 8260,
  euro: 8364,
  trade: 8482,
  larr: 8592,
  uarr: 8593,
  rarr: 8594,
  darr: 8595,
  harr: 8596,
  minus: 8722,
  infin: 8734,
  asymp: 8776,
  ne: 8800,
  le: 8804,
  ge: 8805,
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
}

for (const [index, name] of LATIN_1.trim().split(/\s+/).entries()) {
  NAMED_ENTITIES[name] = String.fromCodePoint(0xa0 + index)
}

for (const [name, codePoint] of Object.entries(TYPOGRAPHIC)) {
  NAMED_ENTITIES[name] = String.fromCodePoint(codePoint)
}

// Legacy uppercase spellings browsers also accept.
const BASIC_ENTITIES = new Set(['amp', 'lt', 'gt', 'quot'])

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

  if (Object.hasOwn(NAMED_ENTITIES, code)) {
    return NAMED_ENTITIES[code]
  }

  return BASIC_ENTITIES.has(lower) ? NAMED_ENTITIES[lower] : entity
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
      .replaceAll(/&(#\d+|#x[\da-f]+|[a-z][a-z\d]*);/gi, decodeEntity)
      .replaceAll(/\s+/g, ' ')
      .trim()
  )
}
