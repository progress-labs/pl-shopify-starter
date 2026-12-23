import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { dispatchCartEvent } from '@/lib/cart-events'
import { initCartDrawer, openCartDrawer } from './cart-drawer-loader'

const drawer = `<cart-drawer>
  <dialog id="CartDrawer" tabindex="-1"><p>Old item</p></dialog>
</cart-drawer>`
const added = {
  sections: {
    'cart-drawer': '<div id="CartDrawer"><p>New item</p></div>',
    'cart-icon-bubble': '<div class="shopify-section">1</div>'
  }
} as unknown as Parameters<typeof dispatchCartEvent<'added'>>[1]

let controller: AbortController

function mount(html: string) {
  document.body.innerHTML = `<a id="cart-icon-bubble" href="/cart"><b>0</b></a>${html}`
  controller = new AbortController()
  initCartDrawer(controller.signal)
  return document.querySelector('b')!
}

const press = (target: Element, init: MouseEventInit = {}) =>
  target.dispatchEvent(
    new MouseEvent('click', { bubbles: true, cancelable: true, ...init })
  )

describe('cart drawer loader', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    window.HTMLDialogElement.prototype.showModal = function () {
      this.setAttribute('open', '')
    }
  })

  afterEach(() => {
    controller.abort()
    document.body.innerHTML = ''
    vi.unstubAllGlobals()
  })

  // First, because loading the island defines it for the rest of the file.
  it('shows an item added before the island has loaded', async () => {
    mount(drawer)
    expect(window.customElements.get('cart-drawer')).toBeUndefined()

    dispatchCartEvent('added', added)

    const dialog = document.querySelector('dialog')!
    await vi.waitFor(() => expect(dialog.open).toBe(true))
    expect(dialog.textContent).toContain('New item')
  })

  it('opens from the cart icon at once', () => {
    const icon = mount(drawer)
    expect(icon.parentElement!.getAttribute('role')).toBe('button')

    expect(press(icon)).toBe(false)
    expect(document.querySelector('dialog')!.open).toBe(true)
  })

  it('opens with the space key', () => {
    const icon = mount(drawer)
    icon.dispatchEvent(
      new KeyboardEvent('keydown', { code: 'Space', bubbles: true })
    )
    expect(document.querySelector('dialog')!.open).toBe(true)
  })

  it('leaves new-tab clicks to the browser', () => {
    const icon = mount(drawer)
    expect(press(icon, { metaKey: true })).toBe(true)
    expect(document.querySelector('dialog')!.open).toBe(false)
  })

  it('keeps the icon a plain link when there is no drawer', () => {
    const icon = mount('')
    expect(icon.parentElement!.hasAttribute('role')).toBe(false)
    expect(openCartDrawer()).toBe(false)
  })
})
