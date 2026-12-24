import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type Mock
} from 'vitest'

import { dispatchCartEvent } from '@/lib/cart-events'
import './cart-suggestions'

const SECTION = `
  <div class="shopify-section">
    <div data-suggestions>
      <button type="button" data-variant-id="11">Add</button>
      <button type="button" data-variant-id="12">Add</button>
      <p role="alert" data-error></p>
    </div>
  </div>`

let fetchMock: Mock<typeof fetch>
let run = 0

/** Drawer contents as a re-render leaves them. Each test gets its own URL. */
function drawer(products = '1', variants = ['10']) {
  return `
    ${variants
      .map(
        (id) => `<div class="cart-item">
          <a class="cart-item-name" href="#">Item ${id}</a>
          <input data-key="${id}:abc">
        </div>`
      )
      .join('')}
    <cart-suggestions data-url="/cart?run=${run}&products=${products}"></cart-suggestions>`
}

function mount() {
  document.body.innerHTML = `<dialog open tabindex="-1">${drawer()}</dialog>`
}

const dialog = () => document.querySelector('dialog')!
const button = (id: string) =>
  document.querySelector<HTMLButtonElement>(`[data-variant-id="${id}"]`)!
const rendered = () => vi.waitFor(() => expect(button('11')).not.toBeNull())

describe('<cart-suggestions>', () => {
  const onAdd = vi.fn<(detail: unknown) => void>()
  const listener = (event: Event) => onAdd((event as CustomEvent).detail)

  beforeEach(() => {
    run++
    onAdd.mockClear()
    document.addEventListener('cart:add', listener)
    fetchMock = vi.fn(() => Promise.resolve(new Response(SECTION)))
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    // Settle any add a test left waiting.
    dispatchCartEvent('error', { error: 'reset', action: 'add' })
    document.body.innerHTML = ''
    document.removeEventListener('cart:add', listener)
    vi.unstubAllGlobals()
  })

  it('shows the suggestions Liquid rendered', async () => {
    mount()
    await rendered()

    expect(document.querySelectorAll('[data-variant-id]')).toHaveLength(2)
  })

  it('stays empty when there is nothing to suggest', async () => {
    fetchMock.mockResolvedValue(new Response('<div></div>'))
    mount()
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled())
    await new Promise((resolve) => setTimeout(resolve))

    expect(document.querySelector('cart-suggestions')!.children).toHaveLength(0)
  })

  it('fetches again only when the products in the cart change', async () => {
    mount()
    await rendered()

    dialog().innerHTML = drawer()
    await rendered()
    expect(fetchMock).toHaveBeenCalledTimes(1)

    dialog().innerHTML = drawer('1,2')
    await rendered()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('adds one product at a time', async () => {
    mount()
    await rendered()

    button('11').click()
    button('11').click()
    button('12').click()

    expect(onAdd).toHaveBeenCalledExactlyOnceWith({
      variantId: '11',
      quantity: 1
    })
    expect(button('11').getAttribute('aria-disabled')).toBe('true')
  })

  it('moves focus to the added item once the drawer re-renders', async () => {
    mount()
    await rendered()
    button('11').click()

    dialog().innerHTML = drawer('1,2', ['10', '11'])

    expect(document.activeElement?.textContent).toBe('Item 11')
  })

  it('leaves focus alone when the drawer re-renders for another reason', async () => {
    mount()
    await rendered()

    dialog().innerHTML = drawer('1,2', ['10', '11'])

    expect(document.activeElement).toBe(document.body)
  })

  it('shows why an add failed and lets the shopper try again', async () => {
    mount()
    await rendered()
    button('11').click()

    dispatchCartEvent('error', { error: 'Only 1 left', action: 'add' })

    expect(document.querySelector('[data-error]')!.textContent).toBe(
      'Only 1 left'
    )
    button('11').click()
    expect(onAdd).toHaveBeenCalledTimes(2)
    expect(document.querySelector('[data-error]')!.textContent).toBe('')
  })
})
