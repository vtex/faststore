import { useEffect, useState } from 'react'

import { PRICE_MOCK_NAMES, type PriceMockName } from 'src/sdk/cart/priceMock'

const MOCK_LABELS: Record<PriceMockName, string> = {
  missing: 'sem priceState',
  unavailable: 'indisponível',
  'request-error': 'problema de request',
  gift: 'brinde 0',
  priced: 'preço > 0',
  'pdp-divergence': 'PDP ≠ carrinho',
}

const OPTIONS = [
  ['off', 'API'] as const,
  ...PRICE_MOCK_NAMES.map((name) => [name, MOCK_LABELS[name]] as const),
]

const PriceMockSwitchDev = () => {
  const [current, setCurrent] = useState('off')

  useEffect(() => {
    setCurrent(globalThis.localStorage.getItem('fsPriceMock') ?? 'off')
  }, [])

  return (
    <div
      style={{
        position: 'fixed',
        zIndex: 10000,
        left: 80,
        bottom: 12,
        display: 'flex',
        gap: 4,
        padding: 8,
        background: '#111',
        color: '#fff',
        font: '12px sans-serif',
      }}
    >
      {OPTIONS.map(([id, label]) => (
        <button
          key={id}
          type="button"
          onClick={() => {
            if (id === 'off') {
              globalThis.localStorage.removeItem('fsPriceMock')
            } else {
              globalThis.localStorage.setItem('fsPriceMock', id)
            }

            globalThis.location.reload()
          }}
          style={{
            background: current === id ? '#fff' : '#2a2a2a',
            color: current === id ? '#111' : '#fff',
            border: '1px solid #fff',
            borderRadius: 4,
            padding: '4px 8px',
            font: '12px sans-serif',
            fontWeight: current === id ? 700 : 400,
            cursor: 'pointer',
          }}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

const PriceMockSwitch = () => {
  if (process.env.NODE_ENV === 'production') {
    return null
  }

  return <PriceMockSwitchDev />
}

export default PriceMockSwitch
