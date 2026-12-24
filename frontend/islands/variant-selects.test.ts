import { describe, it, expect, vi, beforeEach } from 'vitest'

const { dispatchProductSelect } = vi.hoisted(() => ({
  dispatchProductSelect: vi.fn()
}))
vi.mock('@/lib/standard-events', () => ({ dispatchProductSelect }))

import './variant-selects'

beforeEach(() => {
  dispatchProductSelect.mockReset()
  document.body.innerHTML = `
    <variant-selects data-product-id="1" data-product-title="Tee"
      data-product-handle="tee" data-option-names='["Size"]' data-currency="USD">
      <select><option>S</option><option>M</option></select>
      <script type="application/json">
        [{ "id": 11, "available": true, "options": ["S"], "title": "S", "price": 1250 }]
      </script>
    </variant-selects>`
})

function pick(value: string) {
  const select = document.querySelector('select')!
  select.value = value
  select.dispatchEvent(new Event('change', { bubbles: true }))
}

describe('variant-selects', () => {
  it('tells apps about options that match no variant', async () => {
    pick('M')

    await vi.waitFor(() => expect(dispatchProductSelect).toHaveBeenCalled())
    expect(dispatchProductSelect).toHaveBeenCalledWith(
      document.querySelector('variant-selects'),
      {
        product: {
          id: 'gid://shopify/Product/1',
          title: 'Tee',
          handle: 'tee'
        },
        selectedOptions: [{ name: 'Size', value: 'M' }],
        variant: null
      }
    )
  })
})
