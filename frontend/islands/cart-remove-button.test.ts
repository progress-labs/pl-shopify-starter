import { expect, it, vi } from 'vitest'
import './cart-remove-button'

it.each(['cart-items', 'cart-drawer-items'])(
  '<cart-remove-button> sets its line to zero in <%s>',
  (parent) => {
    document.body.innerHTML = `
      <${parent}>
        <cart-remove-button data-index="2" data-key="7:abc">
          <a href="/cart/change?line=2&quantity=0">Remove</a>
        </cart-remove-button>
      </${parent}>`
    const updateQuantity = vi.fn()
    Object.assign(document.querySelector(parent)!, { updateQuantity })

    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    document.querySelector('a')!.dispatchEvent(click)

    expect(click.defaultPrevented).toBe(true)
    expect(updateQuantity).toHaveBeenCalledExactlyOnceWith(
      '2',
      0,
      null,
      '7:abc'
    )
  }
)
