const UNSAFE_CHARACTERS: Record<string, string> = {
  '<': String.raw`\u003c`,
  '>': String.raw`\u003e`,
  '&': String.raw`\u0026`,
  '\u2028': String.raw`\u2028`,
  '\u2029': String.raw`\u2029`,
}

/**
 * Serializes structured data for a `<script type="application/ld+json">`.
 *
 * Characters that could close the script tag or start an HTML comment are
 * written as JSON unicode escapes, so CMS-provided values can't break out of
 * the script, and parsers still read the original strings.
 */
export function serializeJsonLd(data: Record<string, unknown>) {
  return JSON.stringify(data).replaceAll(
    /[<>&\u2028\u2029]/g,
    (char) => UNSAFE_CHARACTERS[char]
  )
}

/**
 * Tells whether a CMS value holds any content: a non-blank string, or an
 * array or object with at least one such value. The CMS keeps objects whose
 * fields were all cleared (e.g. `{}` or `{ name: '' }`), so checking the
 * object alone isn't enough to decide whether to emit structured data.
 */
export function hasJsonLdValue(value: unknown): boolean {
  if (typeof value === 'string') {
    return value.trim() !== ''
  }

  if (Array.isArray(value)) {
    return value.some(hasJsonLdValue)
  }

  if (value && typeof value === 'object') {
    return Object.values(value).some(hasJsonLdValue)
  }

  return value !== null && value !== undefined
}
