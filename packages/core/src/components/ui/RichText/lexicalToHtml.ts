import type { SerializedEditorState } from 'lexical'
import {
  type Attributes,
  escapeHtml,
  openTag,
  type SerializedNode,
} from './html'
import { richTextImageToHtml } from './richTextImage'

// Bits of the `format` field of a text node (see TEXT_TYPE_TO_FORMAT in lexical).
const BOLD = 1
const ITALIC = 1 << 1
const STRIKETHROUGH = 1 << 2
const UNDERLINE = 1 << 3
const CODE = 1 << 4
const SUBSCRIPT = 1 << 5
const SUPERSCRIPT = 1 << 6
const HIGHLIGHT = 1 << 7
const LOWERCASE = 1 << 8
const UPPERCASE = 1 << 9
const CAPITALIZE = 1 << 10

const TEXT_ALIGNMENTS = new Set([
  'left',
  'start',
  'center',
  'right',
  'end',
  'justify',
])
const DIRECTIONS = new Set(['ltr', 'rtl'])
const HEADING_TAGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6'])
const LINK_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'sms:', 'tel:'])
const PHONE_NUMBER = /^\+?[0-9\s()-]{5,}$/
const INDENT_WIDTH = 40

function wrap(tag: string, html: string, attributes?: Attributes): string {
  return `${openTag(tag, attributes)}${html}</${tag}>`
}

/** Joins CSS declarations, returning undefined when there are none. */
function toStyle(...declarations: unknown[]): string | undefined {
  const style = declarations
    .filter((declaration) => typeof declaration === 'string')
    .map((declaration) => (declaration as string).trim().replace(/;$/, ''))
    .filter(Boolean)
    .join('; ')

  return style ? `${style};` : undefined
}

function getDirection({ direction }: SerializedNode): string | undefined {
  return DIRECTIONS.has(direction as string) ? (direction as string) : undefined
}

function getTextAlign({ format }: SerializedNode): string | undefined {
  return TEXT_ALIGNMENTS.has(format as string)
    ? `text-align: ${format}`
    : undefined
}

function getIndentation({ indent }: SerializedNode): string | undefined {
  return typeof indent === 'number' && indent > 0
    ? `padding-inline-start: ${indent * INDENT_WIDTH}px`
    : undefined
}

/** Same rules as `LinkNode`: complete the URL and block unsafe protocols. */
function sanitizeUrl(value: unknown): string {
  const url = typeof value === 'string' ? value : ''
  let href = `https://${url}`

  if (/^[a-z][a-z0-9+.-]*:/i.test(url) || /^[/#.]/.test(url)) {
    href = url
  } else if (url.includes('@')) {
    href = `mailto:${url}`
  } else if (PHONE_NUMBER.test(url)) {
    href = `tel:${url}`
  }

  try {
    return LINK_PROTOCOLS.has(new URL(href).protocol) ? href : 'about:blank'
  } catch {
    // Relative URLs can't be parsed without a base.
    return href
  }
}

function getOuterTextTag(format: number): string | null {
  if (format & CODE) return 'code'
  if (format & HIGHLIGHT) return 'mark'
  if (format & SUBSCRIPT) return 'sub'
  if (format & SUPERSCRIPT) return 'sup'
  return null
}

function getInnerTextTag(format: number): string {
  if (format & BOLD) return 'strong'
  if (format & ITALIC) return 'em'
  return 'span'
}

function getTextTransform(format: number): string | undefined {
  if (format & LOWERCASE) return 'text-transform: lowercase'
  if (format & UPPERCASE) return 'text-transform: uppercase'
  if (format & CAPITALIZE) return 'text-transform: capitalize'
  return undefined
}

function textToHtml(node: SerializedNode): string {
  const format = typeof node.format === 'number' ? node.format : 0
  const outerTag = getOuterTextTag(format)
  const innerTag = getInnerTextTag(format)
  const text = typeof node.text === 'string' ? escapeHtml(node.text) : ''

  let html = wrap(
    outerTag ?? innerTag,
    outerTag ? wrap(innerTag, text) : text,
    {
      spellcheck: format & CODE ? 'false' : undefined,
      style: toStyle(
        node.style,
        'white-space: pre-wrap',
        getTextTransform(format)
      ),
    }
  )

  if (format & BOLD) html = wrap('b', html)
  if (format & ITALIC) html = wrap('i', html)
  if (format & STRIKETHROUGH) html = wrap('s', html)
  if (format & UNDERLINE) html = wrap('u', html)

  return html
}

function blockToHtml(tag: string, node: SerializedNode): string {
  return wrap(tag, node.children?.length ? childrenToHtml(node) : '<br>', {
    dir: getDirection(node),
    style: toStyle(getIndentation(node), getTextAlign(node)),
  })
}

function linkToHtml(node: SerializedNode): string {
  return wrap('a', childrenToHtml(node), {
    href: sanitizeUrl(node.url),
    target: (node.target as string) || undefined,
    rel: (node.rel as string) || undefined,
    title: (node.title as string) || undefined,
    dir: getDirection(node),
    style: toStyle(getIndentation(node)),
  })
}

function listToHtml(node: SerializedNode): string {
  const isChecklist = node.listType === 'check'
  const start = typeof node.start === 'number' ? node.start : 1
  const items = (node.children ?? []).map((child) =>
    child.type === 'listitem'
      ? listItemToHtml(child, isChecklist)
      : nodeToHtml(child)
  )

  return wrap(node.listType === 'number' ? 'ol' : 'ul', items.join(''), {
    start: start === 1 ? undefined : start,
    __lexicallisttype: isChecklist ? 'check' : undefined,
  })
}

function listItemToHtml(node: SerializedNode, isChecklist = false): string {
  const isCheckbox = isChecklist && node.children?.[0]?.type !== 'list'

  return wrap('li', childrenToHtml(node), {
    role: isCheckbox ? 'checkbox' : undefined,
    tabindex: isCheckbox ? -1 : undefined,
    'aria-checked': isCheckbox ? String(Boolean(node.checked)) : undefined,
    value: typeof node.value === 'number' ? node.value : undefined,
    dir: getDirection(node),
    style: toStyle(getTextAlign(node)),
  })
}

function codeToHtml(node: SerializedNode): string {
  return wrap('pre', childrenToHtml(node), {
    spellcheck: 'false',
    'data-language': (node.language as string) || undefined,
    'data-theme': (node.theme as string) || undefined,
  })
}

function childrenToHtml(node: SerializedNode): string {
  return (node.children ?? []).map(nodeToHtml).join('')
}

function nodeToHtml(node: SerializedNode): string {
  switch (node.type) {
    case 'text':
    case 'tab':
    case 'code-highlight':
      return textToHtml(node)
    case 'linebreak':
      return '<br>'
    case 'paragraph':
      return blockToHtml('p', node)
    case 'heading':
      return blockToHtml(
        HEADING_TAGS.has(node.tag as string) ? (node.tag as string) : 'h2',
        node
      )
    case 'quote':
      return blockToHtml('blockquote', node)
    case 'link':
      return linkToHtml(node)
    case 'autolink':
      return node.isUnlinked ? childrenToHtml(node) : linkToHtml(node)
    case 'list':
      return listToHtml(node)
    case 'listitem':
      return listItemToHtml(node)
    case 'code':
      return codeToHtml(node)
    case 'horizontalrule':
      return '<hr>'
    case 'image':
      return richTextImageToHtml(node)
    default:
      // Unknown wrappers are dropped, but the text inside them is kept.
      return childrenToHtml(node)
  }
}

/**
 * Converts Lexical's serialized editor state to HTML.
 *
 * `$generateHtmlFromNodes` from `@lexical/html` needs `document`, which doesn't
 * exist while a page is rendered on the server. This walks the JSON instead and
 * writes the same markup, so the server and the browser produce the same HTML.
 */
export function serializedStateToHtml(state: SerializedEditorState): string {
  return state.root
    ? childrenToHtml(state.root as unknown as SerializedNode)
    : ''
}
