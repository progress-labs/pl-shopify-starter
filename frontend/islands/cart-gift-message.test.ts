import { beforeEach, describe, expect, it, vi } from 'vitest'

const { updateCartAttributes } = vi.hoisted(() => ({
  updateCartAttributes: vi.fn()
}))
vi.mock('@/lib/cart-update', () => ({ updateCartAttributes }))

import './cart-gift-message'

function mount() {
  document.body.innerHTML = `
    <form>
      <cart-gift-message data-attribute="Gift message">
        <textarea name="attributes[Gift message]"></textarea>
      </cart-gift-message>
    </form>`
  return document.querySelector('textarea')!
}

function type(field: HTMLTextAreaElement, value: string) {
  field.value = value
  field.dispatchEvent(new Event('change', { bubbles: true }))
}

describe('<cart-gift-message>', () => {
  beforeEach(() => updateCartAttributes.mockClear())

  it('saves the message under its attribute', () => {
    type(mount(), '  Happy birthday \n')

    expect(updateCartAttributes).toHaveBeenCalledExactlyOnceWith({
      attributes: { 'Gift message': 'Happy birthday' }
    })
  })

  it('saves an emptied field, so a message can be removed', () => {
    type(mount(), '')

    expect(updateCartAttributes).toHaveBeenCalledWith({
      attributes: { 'Gift message': '' }
    })
  })

  it('copies the message to the other field on the cart page', () => {
    const field = mount()
    const other = field.closest('form')!.cloneNode(true) as HTMLFormElement
    document.body.append(other)

    type(field, 'Hi')

    expect(other.querySelector('textarea')!.value).toBe('Hi')
    expect(updateCartAttributes).toHaveBeenCalledOnce()
  })

  it('stops listening once removed', () => {
    const field = mount()
    document.querySelector('cart-gift-message')!.remove()

    type(field, 'Hi')

    expect(updateCartAttributes).not.toHaveBeenCalled()
  })
})
