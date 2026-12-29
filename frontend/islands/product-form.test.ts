import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { dispatchCartEvent, onCartEvent } from '@/lib/cart-events'
import './product-form'

function mountForm() {
  document.body.innerHTML = `
    <product-form>
      <form id="product-form-1" data-type="add-to-cart-form">
        <input type="hidden" name="id" value="42" disabled>
        <input type="hidden" name="quantity" value="1">
        <button type="submit" name="add"><span>Add</span></button>
        <div data-error-message hidden></div>
      </form>
    </product-form>`
  return document.querySelector('form') as HTMLFormElement
}

describe('product-form', () => {
  beforeEach(() => {
    window.routes = {
      cart_add_url: '',
      cart_change_url: '',
      cart_update_url: '',
      cart_url: '',
      predictive_search_url: ''
    }
  })
  afterEach(() => {
    document.body.innerHTML = ''
    vi.unstubAllGlobals()
  })

  it('dispatches cart:add only once for a double submit', () => {
    const form = mountForm()
    const adds = vi.fn()
    onCartEvent('add', adds)

    form.requestSubmit()
    form.requestSubmit() // second submit while the first is pending

    expect(adds).toHaveBeenCalledTimes(1)
  })

  it('ignores an add while another form is adding', () => {
    mountForm()
    document.body.append(
      document.querySelector('product-form')!.cloneNode(true)
    )
    const [first, second] = document.querySelectorAll('form')
    const adds = vi.fn()
    onCartEvent('add', adds)

    first.requestSubmit()
    second.requestSubmit()

    expect(adds).toHaveBeenCalledTimes(1)
  })
  const button = () =>
    document.querySelector<HTMLButtonElement>('[type="submit"]')!
  const message = () =>
    document.querySelector<HTMLElement>('[data-error-message]')!
  const added = () =>
    dispatchCartEvent('added', {
      variantId: 42,
      quantity: 1,
      response: {},
      sections: {}
    })

  it('sends the variant, quantity, subscription and filled properties', () => {
    const form = mountForm()
    form.querySelector<HTMLInputElement>('[name="quantity"]')!.value = '3'
    form.insertAdjacentHTML(
      'beforeend',
      `<input name="selling_plan" value="77">
       <input name="properties[Engraving]" value="Sam">
       <input name="properties[Note]" value="">`
    )
    const adds = vi.fn()
    const off = onCartEvent('add', adds)

    form.requestSubmit()
    off()

    expect(adds).toHaveBeenCalledExactlyOnceWith({
      variantId: '42',
      quantity: 3,
      sellingPlanId: '77',
      properties: { Engraving: 'Sam' }
    })
  })

  it('shows why an add failed and lets the shopper try again', () => {
    const form = mountForm()
    form.requestSubmit()
    expect(button().getAttribute('aria-disabled')).toBe('true')

    dispatchCartEvent('error', { error: 'Sold out', action: 'add' })

    expect(message().hidden).toBe(false)
    expect(message().textContent).toBe('Sold out')
    expect(button().hasAttribute('aria-disabled')).toBe(false)

    form.requestSubmit()
    expect(message().hidden).toBe(true)
  })

  it('ignores errors from other cart changes', () => {
    mountForm().requestSubmit()
    dispatchCartEvent('error', { error: 'Nope', action: 'update', line: 1 })
    expect(message().hidden).toBe(true)
  })

  it('goes to the cart page after an add when there is no drawer', () => {
    window.routes.cart_url = '/cart'
    const location = { href: '' }
    vi.stubGlobal('location', location)

    mountForm().requestSubmit()
    added()

    expect(location.href).toBe('/cart')
  })

  it('stays on the page and un-empties the drawer when there is one', () => {
    const location = { href: '' }
    vi.stubGlobal('location', location)
    const form = mountForm()
    document.body.insertAdjacentHTML(
      'beforeend',
      '<cart-drawer class="is-empty"></cart-drawer>'
    )

    form.requestSubmit()
    added()

    expect(location.href).toBe('')
    expect(document.querySelector('cart-drawer')!.className).toBe('')
    expect(button().hasAttribute('aria-disabled')).toBe(false)
  })
})
