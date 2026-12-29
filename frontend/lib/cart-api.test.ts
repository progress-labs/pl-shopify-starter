import * as cartEvents from './cart-events'

import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest'

import { addToCart } from './cart-api'

// jsdom's `window.location` setter only accepts a navigation string, so
// tests stub it through a plain data-property view of window instead.
function stubLocation(pathname: string): void {
  ;(window as unknown as { location: { pathname: string } }).location = {
    pathname
  }
}

describe('addToCart', () => {
  let fetchMock: Mock<typeof fetch>

  beforeEach(() => {
    // Mock window.routes and window.location
    // These have to mocked because they are not available in the test environment
    window.routes = {
      cart_add_url: '/cart/add.js'
    } as unknown as Window['routes']
    stubLocation('/products/test')
    document.body.innerHTML = '' // no cart-drawer = default sections

    // Mock fetch
    fetchMock = vi.fn(() =>
      Promise.resolve({
        ok: true,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: () => Promise.resolve({})
      })
    ) as unknown as Mock<typeof fetch>
    globalThis.fetch = fetchMock
    vi.spyOn(cartEvents, 'dispatchCartEvent')
  })

  it('sends minimum required payload with string variantId coerced to number', async () => {
    await addToCart({ variantId: '123' })

    expect(fetchMock).toHaveBeenCalledWith('/cart/add.js', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify({
        id: 123,
        quantity: 1,
        sections: ['cart-icon-bubble'],
        sections_url: '/products/test'
      }),
      signal: expect.any(AbortSignal)
    })
  })

  it('dispatches error when no variantId provided', async () => {
    // Deliberately violates the CartAddDetail contract to exercise the
    // runtime guard for callers that bypass the type system.
    await addToCart({} as Parameters<typeof addToCart>[0])

    expect(cartEvents.dispatchCartEvent).toHaveBeenCalledWith('error', {
      error: 'No variant ID provided',
      action: 'add'
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('dispatches `cart:adding` event before fetch', async () => {
    await addToCart({ variantId: '123', quantity: 2 })

    expect(cartEvents.dispatchCartEvent).toHaveBeenCalledWith('adding', {
      variantId: '123',
      quantity: 2
    })
  })

  it('dispatches `cart:added` event on success', async () => {
    const mockResponse = {
      items: [{ id: 123 }],
      sections: { 'cart-icon-bubble': '<div>cart</div>' }
    }
    fetchMock = vi.fn(() =>
      Promise.resolve({
        ok: true,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: () => Promise.resolve(mockResponse)
      })
    ) as unknown as Mock<typeof fetch>
    globalThis.fetch = fetchMock

    await addToCart({ variantId: '123', quantity: 1 })

    expect(cartEvents.dispatchCartEvent).toHaveBeenCalledWith('added', {
      variantId: 123,
      quantity: 1,
      response: mockResponse,
      sections: mockResponse.sections
    })
  })

  it('dispatches error when API returns status', async () => {
    fetchMock = vi.fn(() =>
      Promise.resolve({
        ok: true,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: () =>
          Promise.resolve({ status: 422, description: 'Product is sold out' })
      })
    ) as unknown as Mock<typeof fetch>
    globalThis.fetch = fetchMock

    await addToCart({ variantId: '123' })

    expect(cartEvents.dispatchCartEvent).toHaveBeenCalledWith('error', {
      error: 'Product is sold out',
      action: 'add'
    })
  })

  it('turns messages listed by field into text', async () => {
    fetchMock = vi.fn(() =>
      Promise.resolve({
        ok: false,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: () =>
          Promise.resolve({
            status: 422,
            description: { email: ['Email is invalid.'], name: ['Too long.'] }
          })
      })
    ) as unknown as Mock<typeof fetch>
    globalThis.fetch = fetchMock

    await addToCart({ variantId: '123' })

    expect(cartEvents.dispatchCartEvent).toHaveBeenCalledWith('error', {
      error: 'Email is invalid. Too long.',
      action: 'add'
    })
  })

  it('dispatches error when fetch throws', async () => {
    fetchMock = vi.fn(() => Promise.reject(new Error('Network error')))
    globalThis.fetch = fetchMock

    await addToCart({ variantId: '123' })

    expect(cartEvents.dispatchCartEvent).toHaveBeenCalledWith('error', {
      error: new Error('Network error'),
      action: 'add'
    })
  })

  it('includes properties in body when provided', async () => {
    await addToCart({
      variantId: '123',
      properties: { 'Gift Message': 'Happy birthday!' }
    })

    const body = JSON.parse(fetchMock.mock.calls[0][1]!.body as string)
    expect(body.properties).toEqual({ 'Gift Message': 'Happy birthday!' })
  })

  it('includes selling_plan in body when provided', async () => {
    await addToCart({
      variantId: '123',
      sellingPlanId: '987654'
    })

    const body = JSON.parse(fetchMock.mock.calls[0][1]!.body as string)
    expect(body.selling_plan).toBe(987654)
  })
  it('asks for the drawer sections before the drawer island has loaded', async () => {
    document.body.innerHTML = '<cart-drawer></cart-drawer>'
    await addToCart({ variantId: '123' })

    const body = JSON.parse(fetchMock.mock.calls[0][1]!.body as string)
    expect(body.sections).toEqual(['cart-drawer', 'cart-icon-bubble'])
  })

  it('reports a server error page as a failed request', async () => {
    window.cartStrings = { error: 'Something went wrong' }
    fetchMock.mockResolvedValue(
      new Response('<h1>Error</h1>', {
        status: 500,
        headers: { 'content-type': 'text/html' }
      })
    )

    await addToCart({ variantId: '123' })

    expect(cartEvents.dispatchCartEvent).toHaveBeenLastCalledWith('error', {
      error: 'Something went wrong',
      failed: true,
      action: 'add'
    })
  })

  it('cancels an add that a newer one replaces, without showing an error', async () => {
    vi.mocked(cartEvents.dispatchCartEvent).mockClear()
    fetchMock.mockImplementationOnce(
      (_, init) =>
        new Promise((_resolve, reject) => {
          init!.signal!.addEventListener('abort', () =>
            reject(new DOMException('Aborted', 'AbortError'))
          )
        })
    )
    const first = addToCart({ variantId: '1' })
    await addToCart({ variantId: '2' })
    await first

    const events = vi.mocked(cartEvents.dispatchCartEvent).mock.calls
    expect(events.map(([name]) => name)).toEqual(['adding', 'adding', 'added'])
  })
})
