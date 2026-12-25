/**
 * @vitest-environment jsdom
 */

import { CodeNode } from '@lexical/code'
import { createHeadlessEditor } from '@lexical/headless'
import { $generateHtmlFromNodes } from '@lexical/html'
import { AutoLinkNode, LinkNode } from '@lexical/link'
import { ListItemNode, ListNode } from '@lexical/list'
import { HorizontalRuleNode } from '@lexical/react/LexicalHorizontalRuleNode'
import { HeadingNode, QuoteNode } from '@lexical/rich-text'
import type { SerializedEditorState } from 'lexical'
import { describe, expect, it } from 'vitest'

import { serializedStateToHtml } from '../../../../src/components/ui/RichText/lexicalToHtml'

function text(value: string, format = 0, style = '') {
  return {
    detail: 0,
    format,
    mode: 'normal',
    style,
    text: value,
    type: 'text',
    version: 1,
  }
}

function element(type: string, children: unknown[], extra = {}) {
  return {
    children,
    direction: 'ltr',
    format: '',
    indent: 0,
    type,
    version: 1,
    ...extra,
  }
}

function link(url: string, extra = {}) {
  return element('link', [text('link')], {
    rel: null,
    target: null,
    title: null,
    url,
    ...extra,
  })
}

function list(listType: string, items: unknown[], start = 1) {
  const tag = listType === 'number' ? 'ol' : 'ul'
  return element('list', items, { listType, start, tag })
}

function item(children: unknown[], extra = {}) {
  return element('listitem', children, { value: 1, ...extra })
}

function toState(children: unknown[]) {
  return {
    root: element('root', children),
  } as unknown as SerializedEditorState
}

function lexicalHtml(state: SerializedEditorState) {
  const editor = createHeadlessEditor({
    nodes: [
      AutoLinkNode,
      CodeNode,
      HeadingNode,
      HorizontalRuleNode,
      LinkNode,
      ListItemNode,
      ListNode,
      QuoteNode,
    ],
    onError: (error) => {
      throw error
    },
  })

  editor.setEditorState(editor.parseEditorState(state))
  return editor.read(() => $generateHtmlFromNodes(editor, null))
}

/** Parses the HTML so attribute order and CSS spacing don't matter. */
function normalize(html: string) {
  const container = document.createElement('div')
  container.innerHTML = html

  for (const node of Array.from(container.querySelectorAll<HTMLElement>('*'))) {
    const attributes = Array.from(node.attributes)
      .map(({ name }) => [
        name,
        name === 'style'
          ? Array.from(node.style)
              .map((key) => `${key}:${node.style.getPropertyValue(key)}`)
              .sort()
              .join(';')
          : (node.getAttribute(name) as string),
      ])
      .sort(([a], [b]) => a.localeCompare(b))

    for (const [name] of attributes) node.removeAttribute(name)
    for (const [name, value] of attributes) {
      node.setAttribute(name === 'style' ? 'data-style' : name, value)
    }
  }

  return container.innerHTML
}

const FORMATS = Array.from({ length: 11 }, (_, bit) => 1 << bit)

const cases: Array<[string, unknown[]]> = [
  [
    'every text format, alone and combined',
    [
      element('paragraph', [
        ...FORMATS.map((format) => text('one', format)),
        ...FORMATS.map((format, i) => text('two', format | FORMATS[i ? 0 : 1])),
        text('all', 2047),
      ]),
    ],
  ],
  [
    'inline styles',
    [element('paragraph', [text('a', 256, 'color: red; font-size: 12px')])],
  ],
  [
    'special characters, line breaks and tabs',
    [
      element('paragraph', [
        text('a < b && "c" > \u00a0 d'),
        { type: 'linebreak', version: 1 },
        { ...text('\t'), type: 'tab', detail: 2 },
        text('é 日本 😀'),
      ]),
    ],
  ],
  [
    'alignment, indentation, direction and empty blocks',
    ['paragraph', 'quote', 'heading'].flatMap((type) => [
      element(type, [], { tag: 'h3' }),
      ...['left', 'start', 'center', 'right', 'end', 'justify'].map((format) =>
        element(type, [text('x')], {
          tag: 'h4',
          format,
          indent: 2,
          direction: 'rtl',
        })
      ),
      element(type, [text('x')], { tag: 'h1', direction: null }),
    ]),
  ],
  [
    'links',
    [
      element('paragraph', [
        link('https://example.com/?a=1&b="2"'),
        link('/relative'),
        link('#anchor'),
        link('example.com'),
        link('someone@example.com'),
        link('+55 11 99999-9999'),
        link('javascript:alert(1)'),
        link('https://example.com', {
          target: '_blank',
          rel: 'noopener',
          title: 'A "title"',
        }),
        { ...link('https://example.com'), type: 'autolink' },
      ]),
    ],
  ],
  [
    'nested, numbered and check lists',
    [
      list('bullet', [
        item([text('one')], { format: 'center' }),
        item([list('number', [item([text('nested')])], 3)], { value: 2 }),
      ]),
      list('check', [
        item([text('done')], { checked: true }),
        item([text('to do')], { value: 2 }),
        item([list('check', [item([text('nested')])])], { value: 3 }),
      ]),
    ],
  ],
  [
    'code blocks and horizontal rules',
    [
      element(
        'code',
        [text('const a = 1'), { type: 'linebreak', version: 1 }],
        {
          language: 'js',
          theme: 'dark',
        }
      ),
      { type: 'horizontalrule', version: 1 },
    ],
  ],
]

describe('serializedStateToHtml', () => {
  it.each(cases)('writes the same markup as Lexical for %s', (_, children) => {
    const state = toState(children)

    expect(normalize(serializedStateToHtml(state))).toBe(
      normalize(lexicalHtml(state))
    )
  })

  it('returns nothing for an empty document', () => {
    expect(serializedStateToHtml(toState([]))).toBe('')
  })

  it('ignores text that is not a string', () => {
    const invalid = { ...text(''), text: { value: 'x' } }
    const state = toState([element('paragraph', [invalid, text('kept')])])
    const html = serializedStateToHtml(state)

    expect(html).not.toContain('[object Object]')
    expect(html).toContain('kept')
  })
})
