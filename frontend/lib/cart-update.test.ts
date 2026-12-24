import * as cartEvents from './cart-events'

import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest'

import { updateCartAttributes, updateCartNote } from './cart-update'

describe('updateCartNote', () => {
  let fetchMock: Mock<typeof fetch>

  beforeEach(() => {
    window.routes = {
      cart_update_url: '/cart/update.js'
    } as unknown as Window['routes']

    fetchMock = vi.fn(() =>
      Promise.resolve({
        json: () => Promise.resolve({ note: 'Test note', item_count: 2 })
      })
    ) as unknown as Mock<typeof fetch>
    globalThis.fetch = fetchMock
    vi.spyOn(cartEvents, 'dispatchCartEvent')
  })

  it('sends note in request body', async () => {
    await updateCartNote({ note: 'Please gift wrap' })

    expect(fetchMock).toHaveBeenCalledWith('/cart/update.js', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify({ note: 'Please gift wrap' }),
      signal: expect.any(AbortSignal)
    })
  })

  it('dispatches note-updating before the request', async () => {
    await updateCartNote({ note: 'Please gift wrap' })

    expect(cartEvents.dispatchCartEvent).toHaveBeenNthCalledWith(
      1,
      'note-updating',
      { note: 'Please gift wrap' }
    )
  })

  it('dispatches note-updated event on success', async () => {
    const mockCart = { note: 'Test note', item_count: 2 }
    fetchMock = vi.fn(() =>
      Promise.resolve({
        ok: true,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: () => Promise.resolve(mockCart)
      })
    ) as unknown as Mock<typeof fetch>
    globalThis.fetch = fetchMock

    await updateCartNote({ note: 'Test note' })

    expect(cartEvents.dispatchCartEvent).toHaveBeenCalledWith('note-updated', {
      note: 'Test note',
      cart: mockCart
    })
  })

  it('dispatches error when API returns status', async () => {
    fetchMock = vi.fn(() =>
      Promise.resolve({
        ok: true,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: () =>
          Promise.resolve({ status: 422, description: 'Invalid note' })
      })
    ) as unknown as Mock<typeof fetch>
    globalThis.fetch = fetchMock

    await updateCartNote({ note: 'Bad note' })

    expect(cartEvents.dispatchCartEvent).toHaveBeenCalledWith('error', {
      error: 'Invalid note',
      action: 'note-update'
    })
  })

  it('dispatches error when fetch throws', async () => {
    fetchMock = vi.fn(() => Promise.reject(new Error('Network error')))
    globalThis.fetch = fetchMock

    await updateCartNote({ note: 'Test' })

    expect(cartEvents.dispatchCartEvent).toHaveBeenCalledWith('error', {
      error: new Error('Network error'),
      action: 'note-update'
    })
  })

  it('returns cart data on success', async () => {
    const mockCart = { note: 'Test', item_count: 2 }
    fetchMock = vi.fn(() =>
      Promise.resolve({
        ok: true,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: () => Promise.resolve(mockCart)
      })
    ) as unknown as Mock<typeof fetch>
    globalThis.fetch = fetchMock

    const result = await updateCartNote({ note: 'Test' })

    expect(result).toEqual(mockCart)
  })

  it('returns undefined on error', async () => {
    fetchMock = vi.fn(() => Promise.reject(new Error('Network error')))
    globalThis.fetch = fetchMock

    const result = await updateCartNote({ note: 'Test' })

    expect(result).toBeUndefined()
  })
})

describe('updateCartAttributes', () => {
  const attributes = { 'Gift message': 'Happy birthday' }

  beforeEach(() => {
    window.routes = {
      cart_update_url: '/cart/update.js'
    } as unknown as Window['routes']
    window.cartStrings = { error: 'Cart error' }
    vi.spyOn(cartEvents, 'dispatchCartEvent')
  })

  function respondWith(init: { ok: boolean; type: string; body?: unknown }) {
    const fetchMock = vi.fn(() =>
      Promise.resolve({
        ok: init.ok,
        headers: new Headers({ 'content-type': init.type }),
        json: () => Promise.resolve(init.body)
      })
    ) as unknown as Mock<typeof fetch>
    globalThis.fetch = fetchMock
    return fetchMock
  }

  it('sends only the attributes and dispatches the lifecycle events', async () => {
    const cart = { attributes }
    const fetchMock = respondWith({
      ok: true,
      type: 'application/json',
      body: cart
    })

    expect(await updateCartAttributes({ attributes })).toEqual(cart)

    expect(fetchMock.mock.calls[0]?.[1]?.body).toBe(
      JSON.stringify({ attributes })
    )
    expect(cartEvents.dispatchCartEvent).toHaveBeenNthCalledWith(
      1,
      'attributes-updating',
      { attributes }
    )
    expect(cartEvents.dispatchCartEvent).toHaveBeenLastCalledWith(
      'attributes-updated',
      { attributes, cart }
    )
  })

  it('reports a server error page as a failed request', async () => {
    respondWith({ ok: false, type: 'text/html' })

    expect(await updateCartAttributes({ attributes })).toBeUndefined()

    expect(cartEvents.dispatchCartEvent).toHaveBeenLastCalledWith('error', {
      error: 'Cart error',
      failed: true,
      action: 'attributes-update'
    })
  })
})
