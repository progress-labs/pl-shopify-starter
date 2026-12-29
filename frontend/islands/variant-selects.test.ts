import { describe, it, expect, vi, beforeEach } from 'vitest'

const { dispatchProductSelect } = vi.hoisted(() => ({
  dispatchProductSelect: vi.fn()
}))
vi.mock('@/lib/standard-events', () => ({ dispatchProductSelect }))

import './variant-selects'

beforeEach(() => {
  dispatchProductSelect.mockReset()
  window.variantStrings = {
    addToCart: 'Add to cart',
    soldOut: 'Sold out',
    unavailable: 'Unavailable'
  }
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

describe('a product with over 250 variants', () => {
  const picker = (variants: string, attributes = '') => `
    <section id="MainProduct-main"><div id="ProductInfo-main">
      <div data-product-price>$10</div>
      <variant-selects data-ask-shopify data-section="main" data-url="/products/tee"
        data-product-id="1" data-product-handle="tee" data-option-names='["Size"]'>
        <select>
          <option value="S" data-option-value-id="101" data-available="true">S</option>
          <option value="M" data-option-value-id="102" data-available="true">M</option>
          <option value="L" data-option-value-id="103" ${attributes || 'data-available="true"'}>L</option>
        </select>
        <script type="application/json">${variants}</script>
      </variant-selects>
    </div></section>`
  const fetchMock = vi.fn<typeof fetch>()

  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
    document.body.innerHTML = `${picker('[{"id":11,"available":true,"options":["S"]}]')}
      <form id="product-form-main">
        <input name="id" value="11"><button name="add"><span>Add to cart</span></button>
      </form>`
  })

  it('looks up the choice and takes the variant from the answer', async () => {
    fetchMock.mockResolvedValue(
      new Response(
        picker(
          '[{"id":12,"available":true,"options":["M"]}]',
          'data-available="false"'
        )
      )
    )
    pick('M')

    await vi.waitFor(() =>
      expect(
        document.querySelector<HTMLInputElement>('[name="id"]')!.value
      ).toBe('12')
    )
    expect(fetchMock.mock.calls[0][0]).toBe(
      '/products/tee?option_values=102&section_id=main'
    )
    expect(window.location.search).toBe('?variant=12')
    expect(
      document.querySelector<HTMLButtonElement>('[name="add"]')!.disabled
    ).toBe(false)
    expect(document.querySelector('[value="L"]')!.textContent).toBe(
      'L - Unavailable'
    )
  })

  it('says unavailable when Shopify has no such variant', async () => {
    fetchMock.mockResolvedValue(new Response(picker('[]')))
    pick('M')

    const button = document.querySelector<HTMLButtonElement>('[name="add"]')!
    await vi.waitFor(() => expect(button.textContent).toBe('Unavailable'))
    expect(button.disabled).toBe(true)
  })
})
