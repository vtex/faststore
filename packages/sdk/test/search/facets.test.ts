import { expect, test } from 'vitest'

import { removeFacet } from '../../src'

test('removeFacet: keep facets that share the value but not the key', () => {
  const material = { key: 'material', value: 'cotton' }
  const lining = { key: 'lining', value: 'cotton' }

  expect(removeFacet([material, lining], lining)).toEqual([material])
})

test('removeFacet: remove the matching facet', () => {
  const color = { key: 'color', value: 'red' }
  const size = { key: 'size', value: 'm' }

  expect(removeFacet([color, size], color)).toEqual([size])
})

test('removeFacet: throw when no facet matches both key and value', () => {
  const color = { key: 'color', value: 'red' }

  expect(() => removeFacet([color], { key: 'lining', value: 'red' })).toThrow(
    'Cannot remove lining:red from search params'
  )
})
