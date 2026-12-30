import { expect, it, vi } from 'vitest'

const { updateCartNote } = vi.hoisted(() => ({ updateCartNote: vi.fn() }))
vi.mock('@/lib/cart-update', () => ({ updateCartNote }))

import './cart-note'

it('<cart-note> saves the note without triggering the cart form', () => {
  document.body.innerHTML =
    '<form><cart-note><textarea></textarea></cart-note></form>'
  const onFormChange = vi.fn()
  document.querySelector('form')!.addEventListener('change', onFormChange)
  const field = document.querySelector('textarea')!
  field.value = 'Leave at the door'

  field.dispatchEvent(new Event('change', { bubbles: true }))

  expect(updateCartNote).toHaveBeenCalledExactlyOnceWith({
    note: 'Leave at the door'
  })
  expect(onFormChange).not.toHaveBeenCalled()
})
