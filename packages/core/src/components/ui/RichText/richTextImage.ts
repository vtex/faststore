import { openTag, type SerializedNode } from './html'

export type ImageAlignment = 'left' | 'center' | 'right'

const VALID_ALIGNMENTS = new Set<ImageAlignment>(['left', 'center', 'right'])
const DEFAULT_ALIGNMENT: ImageAlignment = 'left'
const DEFAULT_WIDTH_PERCENT = 100
const RICH_TEXT_CONTENT_MAX_WIDTH = 720
const DEFAULT_IMAGE_QUALITY = 8

function resolveAlignment(alignment: unknown): ImageAlignment {
  return VALID_ALIGNMENTS.has(alignment as ImageAlignment)
    ? (alignment as ImageAlignment)
    : DEFAULT_ALIGNMENT
}

function resolveWidthPercent(widthPercent: unknown): number {
  if (typeof widthPercent !== 'number' || widthPercent <= 0) {
    return DEFAULT_WIDTH_PERCENT
  }

  return Math.min(widthPercent, DEFAULT_WIDTH_PERCENT)
}

function withVtexResizeParams(src: string, widthPercent: number): string {
  if (!src.includes('vtexassets') || !src.includes('/assets')) {
    return src
  }

  try {
    const url = new URL(src)
    const targetWidth = Math.max(
      1,
      Math.round((RICH_TEXT_CONTENT_MAX_WIDTH * widthPercent) / 100)
    )

    url.searchParams.set('width', targetWidth.toString())
    url.searchParams.set('aspect', 'true')
    url.searchParams.set('quality', DEFAULT_IMAGE_QUALITY.toString())

    return url.toString()
  } catch {
    return src
  }
}

/** Converts the Content Platform's custom `image` node to HTML. */
export function richTextImageToHtml(node: SerializedNode): string {
  if (typeof node.src !== 'string' || !node.src) {
    return ''
  }

  const widthPercent = resolveWidthPercent(node.widthPercent)

  const wrapper = openTag('div', {
    'data-fs-rich-text-image-wrapper': '',
    'data-fs-rich-text-image-alignment': resolveAlignment(node.alignment),
  })
  const image = openTag('img', {
    'data-fs-rich-text-image': '',
    src: withVtexResizeParams(node.src, widthPercent),
    alt: typeof node.altText === 'string' ? node.altText : '',
    loading: 'lazy',
    style: `width: ${widthPercent}%;`,
  })

  return `${wrapper}${image}</div>`
}
