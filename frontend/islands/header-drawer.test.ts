import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import './header-drawer'

describe('<header-drawer>', () => {
  let reachWidth: (matches: boolean) => void
  const dialog = () => document.querySelector('dialog')!

  beforeEach(() => {
    HTMLDialogElement.prototype.close = function () {
      this.removeAttribute('open')
    }
    vi.stubGlobal('matchMedia', () => ({
      addEventListener: (
        _: string,
        listener: (event: { matches: boolean }) => void
      ) => {
        reachWidth = (matches) => listener({ matches })
      }
    }))
    document.body.innerHTML = `
      <header-drawer>
        <dialog id="menu" open>
          <a href="#sale">Sale</a>
          <details><summary>Shop</summary></details>
        </dialog>
      </header-drawer>`
  })

  afterEach(() => {
    document.body.innerHTML = ''
    vi.unstubAllGlobals()
  })

  it('closes when a menu link is followed', () => {
    document.querySelector('a')!.click()
    expect(dialog().open).toBe(false)
  })

  it('stays open when a submenu is opened', () => {
    document.querySelector('summary')!.click()
    expect(dialog().open).toBe(true)
  })

  it('closes when the window reaches the desktop width', () => {
    reachWidth(false)
    expect(dialog().open).toBe(true)
    reachWidth(true)
    expect(dialog().open).toBe(false)
  })
})
