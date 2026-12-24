import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

import { dispatchCartEvent } from '@/lib/cart-events'
import './cart-drawer'

const contents = '<button type="button">Close</button>'

// jsdom has no showModal(): open the dialog and focus its first button, as
// browsers do.
function showModal(this: HTMLDialogElement) {
  this.setAttribute('open', '')
  this.querySelector('button')?.focus()
}

function addToCart() {
  dispatchCartEvent('added', {
    sections: {
      'cart-drawer': `<div id="CartDrawer">${contents}<p>New item</p></div>`,
      'cart-icon-bubble': '<div class="shopify-section">1</div>'
    }
  } as unknown as Parameters<typeof dispatchCartEvent<'added'>>[1])
}

describe('cart-drawer focus after adding to cart', () => {
  beforeEach(() => {
    window.HTMLDialogElement.prototype.showModal = showModal
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    document.body.innerHTML = `
      <a id="cart-icon-bubble" href="/cart">0</a>
      <cart-drawer>
        <dialog id="CartDrawer" tabindex="-1">${contents}</dialog>
      </cart-drawer>`
  })

  afterEach(() => {
    Reflect.deleteProperty(document, 'startViewTransition')
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
  })

  it('returns to the dialog when a view transition swaps the contents late', () => {
    let update = () => {}
    Object.assign(document, {
      startViewTransition: (callback: () => void) => {
        update = callback
      }
    })

    addToCart()
    expect(document.activeElement?.textContent).toBe('Close')
    update()

    const dialog = document.querySelector('dialog')!
    expect(dialog.textContent).toContain('New item')
    expect(document.activeElement).toBe(dialog)
  })

  it('stays where showModal() put it when the contents swap first', () => {
    addToCart()

    expect(document.activeElement?.textContent).toBe('Close')
  })
})
