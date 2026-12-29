import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

// A plain list: Vitest clears mock calls made before the first test.
const { started, islands } = vi.hoisted(() => ({
  started: [] as unknown[],
  islands: {}
}))
vi.mock('@/lib/revive.js', () => ({
  islands,
  revive: (modules: unknown) => started.push(modules)
}))
vi.mock('@/lib/standard-events', () => ({
  initStandardCartEvents: () => started.push('cart events'),
  dispatchPageView: () => started.push('page view')
}))

import { dispatchCartEvent } from '@/lib/cart-events'

// Kept out of frontend/entrypoints/, where Vite builds every file into the theme.
// The entrypoint runs once, on import, as it does on a page.
describe('theme entrypoint', () => {
  const fetchMock = vi.fn<typeof fetch>(() => new Promise(() => {}))

  beforeAll(async () => {
    vi.stubGlobal('fetch', fetchMock)
    window.routes = {
      cart_add_url: '/cart/add.js',
      cart_url: '/cart'
    } as Window['routes']
    document.body.innerHTML = `
      <a id="cart-icon-bubble" href="/cart"></a>
      <cart-drawer><dialog id="CartDrawer"></dialog></cart-drawer>
      <details id="Details-menu"><summary>Menu</summary></details>`
    await import('@/entrypoints/theme')
  })
  afterAll(() => {
    document.body.innerHTML = ''
    vi.unstubAllGlobals()
  })

  it('starts the islands', () => {
    expect(started.filter((item) => item === islands)).toHaveLength(1)
  })

  it('adds to the cart when an island asks', () => {
    dispatchCartEvent('add', { variantId: 42 })
    expect(fetchMock.mock.calls[0][0]).toBe('/cart/add.js')
  })

  it('makes the cart icon open the drawer', () => {
    expect(
      document.getElementById('cart-icon-bubble')!.getAttribute('role')
    ).toBe('button')
  })

  it('sets up disclosures, storefront actions and events', async () => {
    expect(document.querySelector('summary')!.getAttribute('role')).toBe(
      'button'
    )
    expect(window.__configureStandardActions).toBeTypeOf('function')
    await vi.waitFor(() =>
      expect(started).toEqual([islands, 'cart events', 'page view'])
    )
  })
})
