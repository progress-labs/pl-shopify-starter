import { beforeEach, describe, expect, it, vi } from 'vitest'
import './password-modal'

describe('<password-modal>', () => {
  const showModal = vi.fn()

  beforeEach(() => {
    showModal.mockClear()
    HTMLDialogElement.prototype.showModal = showModal
  })

  const mount = (invalid: boolean) => {
    document.body.innerHTML = `
      <password-modal><dialog id="password">
        <input type="password" ${invalid ? 'aria-invalid="true"' : ''}>
      </dialog></password-modal>`
  }

  it('reopens after a wrong password', () => {
    mount(true)
    expect(showModal).toHaveBeenCalledOnce()
  })

  it('stays closed on a normal visit', () => {
    mount(false)
    expect(showModal).not.toHaveBeenCalled()
  })
})
