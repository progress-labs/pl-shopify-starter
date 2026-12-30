import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { subscribeToList } = vi.hoisted(() => ({ subscribeToList: vi.fn() }))
vi.mock('@/lib/klaviyo', () => ({ subscribeToList }))

import './newsletter-form'

describe('<newsletter-form>', () => {
  const settings = (publicKey: string | null) => {
    window.__theme = {
      klaviyo: {
        publicKey,
        listId: 'LIST',
        messages: { success: 'Thanks', error: 'Try again' }
      }
    } as Window['__theme']
  }
  const mount = (attributes = '') => {
    document.body.innerHTML = `
      <newsletter-form ${attributes}><form>
        <input type="email" name="email" value="a@example.com">
        <button type="submit">Subscribe</button>
        <span data-message hidden></span>
      </form></newsletter-form>`
    return document.querySelector('newsletter-form')!
  }
  const submit = () => document.querySelector('form')!.requestSubmit()
  const message = () => document.querySelector<HTMLElement>('[data-message]')!

  beforeEach(() => {
    subscribeToList.mockReset()
    settings('KEY')
  })
  afterEach(() => {
    document.body.innerHTML = ''
    vi.restoreAllMocks()
  })

  it('subscribes once and says thanks', async () => {
    subscribeToList.mockResolvedValue(undefined)
    const el = mount()

    submit()
    submit() // Still loading.

    expect(subscribeToList).toHaveBeenCalledExactlyOnceWith(
      { publicKey: 'KEY', listId: 'LIST' },
      'a@example.com',
      expect.any(AbortSignal)
    )
    await vi.waitFor(() => expect(el.hasAttribute('loading')).toBe(false))
    expect(el.hasAttribute('success')).toBe(true)
    expect(message().textContent).toBe('Thanks')
    expect(message().hidden).toBe(false)
  })

  it('shows the error message and allows another try', async () => {
    subscribeToList.mockRejectedValue(new Error('HTTP 400'))
    const el = mount()

    submit()

    await vi.waitFor(() => expect(el.hasAttribute('loading')).toBe(false))
    expect(message().textContent).toBe('Try again')
    expect(el.hasAttribute('success')).toBe(false)
    submit()
    expect(subscribeToList).toHaveBeenCalledTimes(2)
  })

  it('lets the list-id attribute replace the theme setting', () => {
    subscribeToList.mockResolvedValue(undefined)
    mount('list-id="OTHER"')
    submit()
    expect(subscribeToList.mock.calls[0][0]).toMatchObject({ listId: 'OTHER' })
  })

  it('says in the console that the Klaviyo key is missing', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    settings(null)
    mount()
    expect(error).toHaveBeenCalledWith(expect.stringContaining('Klaviyo'))
  })
})
