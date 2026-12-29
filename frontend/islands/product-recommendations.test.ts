import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { captureException } = vi.hoisted(() => ({ captureException: vi.fn() }))
vi.mock('@/lib/error-tracking', () => ({ captureException }))

import './product-recommendations'

describe('<product-recommendations>', () => {
  const fetchMock = vi.fn<typeof fetch>()
  const mount = () => {
    document.body.innerHTML =
      '<product-recommendations data-url="/recommendations?product_id=1"><p>Loading</p></product-recommendations>'
    return document.querySelector('product-recommendations')!
  }

  beforeEach(() => {
    fetchMock.mockReset()
    captureException.mockClear()
    vi.stubGlobal('fetch', fetchMock)
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => {
    document.body.innerHTML = ''
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('shows the products Shopify recommends', async () => {
    fetchMock.mockResolvedValue(
      new Response(
        '<section><product-recommendations><a href="/products/hat">Hat</a></product-recommendations></section>'
      )
    )
    const el = mount()

    await vi.waitFor(() => expect(el.textContent).toBe('Hat'))
    expect(fetchMock.mock.calls[0][0]).toBe('/recommendations?product_id=1')
  })

  it('reports a failed request', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 500 }))
    mount()

    await vi.waitFor(() => expect(captureException).toHaveBeenCalledOnce())
  })

  it('cancels the request when removed', () => {
    fetchMock.mockReturnValue(new Promise(() => {}))
    mount().remove()

    expect(fetchMock.mock.calls[0][1]!.signal!.aborted).toBe(true)
  })
})
