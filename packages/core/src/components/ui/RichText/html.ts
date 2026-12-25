/**
 * Shape of a node in Lexical's serialized state. The content comes from the CMS,
 * so only `type` is trusted to exist.
 */
export interface SerializedNode {
  type: string
  children?: SerializedNode[]
  [key: string]: unknown
}

export type Attributes = Record<string, string | number | null | undefined>

const HTML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
}

export function escapeHtml(value: string | number): string {
  return String(value).replace(/[&<>"]/g, (char) => HTML_ENTITIES[char])
}

/** Builds an opening tag, leaving out the attributes that have no value. */
export function openTag(tag: string, attributes: Attributes = {}): string {
  const serialized = Object.entries(attributes)
    .map(([name, value]) =>
      value === null || value === undefined
        ? ''
        : ` ${name}="${escapeHtml(value)}"`
    )
    .join('')

  return `<${tag}${serialized}>`
}
