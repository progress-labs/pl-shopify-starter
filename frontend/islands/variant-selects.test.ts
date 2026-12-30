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

describe('a product with up to 250 variants', () => {
  const VARIANTS = JSON.stringify([
    { id: 11, available: true, options: ['S'], title: 'S', price: 1000 },
    { id: 12, available: true, options: ['M'], title: 'M', price: 1250 },
    { id: 13, available: false, options: ['L'], title: 'L', price: 1500 }
  ])
  const section = (price: string, plan = '') => `
    <div id="ProductInfo-main">
      <div data-product-price class="invisible">${price}</div>
      <div id="selling-plan-picker-main">${plan}</div>
    </div>`
  const answer = (id: number) =>
    new Response(section(`Price ${id}`, `Plans ${id}`))
  const fetchMock = vi.fn<typeof fetch>()

  const button = () =>
    document.querySelector<HTMLButtonElement>('[name="add"]')!
  const price = () => document.querySelector('[data-product-price]')!
  const variantId = () =>
    document.querySelector<HTMLInputElement>('[name="id"]')!.value

  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
    window.history.replaceState(null, '', '/products/tee')
    document.body.innerHTML = `
      ${section('Price 11')}
      <variant-selects data-section="main" data-url="/products/tee"
        data-product-id="1" data-product-title="Tee" data-product-handle="tee"
        data-option-names='["Size"]' data-currency="USD">
        <select><option>S</option><option>M</option><option>L</option><option>XL</option></select>
        <script type="application/json">${VARIANTS}</script>
      </variant-selects>
      <form id="product-form-main">
        <input name="id" value="11"><button name="add"><span>Add to cart</span></button>
      </form>`
  })

  it('updates the form, URL, price and subscription options', async () => {
    fetchMock.mockResolvedValue(answer(12))
    pick('M')

    expect(variantId()).toBe('12')
    expect(window.location.search).toBe('?variant=12')
    expect(button().disabled).toBe(true)

    await vi.waitFor(() => expect(button().disabled).toBe(false))
    expect(fetchMock.mock.calls[0][0]).toBe(
      '/products/tee?variant=12&section_id=main'
    )
    expect(price().textContent).toBe('Price 12')
    expect(price().classList).not.toContain('invisible')
    expect(
      document.getElementById('selling-plan-picker-main')!.textContent
    ).toBe('Plans 12')
  })

  it('tells apps the chosen variant with its price in full units', async () => {
    fetchMock.mockResolvedValue(answer(12))
    pick('M')

    await vi.waitFor(() => expect(dispatchProductSelect).toHaveBeenCalled())
    expect(dispatchProductSelect.mock.calls[0][1]).toMatchObject({
      variant: {
        id: 'gid://shopify/ProductVariant/12',
        availableForSale: true,
        price: { amount: '12.50', currencyCode: 'USD' }
      }
    })
  })

  it('keeps a sold-out variant from being added', async () => {
    fetchMock.mockResolvedValue(answer(13))
    pick('L')

    await vi.waitFor(() => expect(button().textContent).toBe('Sold out'))
    expect(button().disabled).toBe(true)
  })

  it('hides the price when the options match no variant', () => {
    price().classList.remove('invisible')
    pick('XL')

    expect(button().textContent).toBe('Unavailable')
    expect(button().disabled).toBe(true)
    expect(price().classList).toContain('invisible')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('never lets a slow older answer replace the newer price', async () => {
    // Ignores the abort signal, as a response that has already arrived would.
    let answerFirst!: (response: Response) => void
    fetchMock
      .mockReturnValueOnce(new Promise((resolve) => (answerFirst = resolve)))
      .mockResolvedValueOnce(answer(11))
    pick('M')
    pick('S')
    await vi.waitFor(() => expect(price().textContent).toBe('Price 11'))

    answerFirst(answer(12))
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(price().textContent).toBe('Price 11')
    expect(variantId()).toBe('11')
  })
})
