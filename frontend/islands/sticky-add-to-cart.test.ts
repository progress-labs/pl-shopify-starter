import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'
import { dispatchCartEvent } from '@/lib/cart-events'

type Callback = (entries: { isIntersecting: boolean }[]) => void
const watched = new Map<Element, Callback>()
vi.stubGlobal(
  'IntersectionObserver',
  class {
    constructor(private callback: Callback) {}
    observe(el: Element) {
      watched.set(el, this.callback)
    }
    disconnect() {}
  }
)
await import('./sticky-add-to-cart')

const $ = <T extends HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!
const seen = (selector: string, isIntersecting: boolean) =>
  watched.get($(selector))!([{ isIntersecting }])

const page = (form: string) => `
  <div id="MainProduct-1"><div data-product-gallery>
    <img src="/red.jpg"><img src="/green.jpg">
  </div></div>
  <div id="ProductInfo-1">
    <div data-product-price>$10</div>
    <variant-radios>
      <input type="radio" name="Size" value="S" checked>
      <input type="radio" name="Size" value="M">
      <select><option>Red</option></select>
    </variant-radios>
    ${form}
  </div>
  <sticky-add-to-cart data-section="1" data-visible="false">
    <img src="/red.jpg"><p data-choice></p><div data-product-price></div>
    <button type="submit" data-add></button>
  </sticky-add-to-cart>
  <footer></footer>`

describe('sticky-add-to-cart', () => {
  beforeEach(() => {
    watched.clear()
    document.body.innerHTML = page(
      '<form id="product-form-1"><button name="add"><span>Add to cart</span></button></form>'
    )
  })
  afterEach(() => document.body.replaceChildren())

  it('shows past the button and steps aside for the footer', () => {
    const bar = $('sticky-add-to-cart')
    seen('[name="add"]', true)
    expect(bar.dataset.visible).toBe('false')
    seen('[name="add"]', false)
    expect(bar.dataset.visible).toBe('true')
    seen('footer', true)
    expect(bar.dataset.visible).toBe('false')
  })

  it('copies the price, choice and button', async () => {
    const button = $<HTMLButtonElement>('[data-add]')
    expect(button.textContent).toBe('Add to cart')
    expect($('[data-choice]').textContent).toBe('S / Red')

    const add = $<HTMLButtonElement>('[name="add"]')
    add.disabled = true
    add.querySelector('span')!.textContent = 'Sold out'
    $('#ProductInfo-1 [data-product-price]').textContent = '$12'
    $('input[value="M"]').click()
    await Promise.resolve()

    expect(button.disabled).toBe(true)
    expect(button.textContent).toBe('Sold out')
    expect($('sticky-add-to-cart [data-product-price]').textContent).toBe('$12')
    expect($('[data-choice]').textContent).toBe('M / Red')
  })

  it('shows the photo the gallery puts first', async () => {
    $('[data-product-gallery]').prepend($('[src="/green.jpg"]'))
    await Promise.resolve()
    expect($('sticky-add-to-cart img').getAttribute('src')).toContain(
      '/green.jpg'
    )
  })

  it('scrolls to the form when its own add fails', () => {
    const scroll = vi.fn()
    $('[name="add"]').scrollIntoView = scroll
    dispatchCartEvent('error', { error: 'x', action: 'add' })
    expect(scroll).not.toHaveBeenCalled()

    $('[data-add]').click()
    dispatchCartEvent('error', { error: 'x', action: 'add' })
    expect(scroll).toHaveBeenCalledOnce()
  })

  it('stays hidden on a page without a product form', () => {
    watched.clear()
    document.body.innerHTML = page('')
    expect(watched.size).toBe(0)
  })
})
