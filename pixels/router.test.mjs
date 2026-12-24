/** Runs pixels/router.js as Shopify would, with stand-ins for its sandbox. */
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { describe, expect, it, vi } from 'vitest'

const source = readFileSync('pixels/router.js', 'utf8')
const ALL = {
  analyticsProcessingAllowed: true,
  marketingAllowed: true,
  saleOfDataAllowed: true
}
const EVENT = {
  id: 'evt-1',
  name: 'pl:cart_drawer_opened',
  timestamp: '2026-12-24T00:00:00.000Z',
  context: { document: { location: { href: 'https://shop.test/' } } },
  customData: { value: 25.5, currency: 'USD', quantity: 2 }
}
const cookie = (ids) => encodeURIComponent(btoa(JSON.stringify(ids)))

function run({ live = true, consent = ALL, kla, email, status = 202 } = {}) {
  const code = source
    .replace("publicKey: ''", "publicKey: 'TEST01'")
    .replace('testMode: true', `testMode: ${!live}`)
  const subscribers = {}
  let onConsent
  const fetch = vi.fn(() => Promise.resolve({ ok: status < 300, status }))
  const console = { log: vi.fn(), error: vi.fn() }
  runInNewContext(code, {
    analytics: { subscribe: (name, fn) => (subscribers[name] = fn) },
    api: { customerPrivacy: { subscribe: (_, fn) => (onConsent = fn) } },
    browser: { cookie: { get: () => Promise.resolve(kla ?? '') } },
    init: { customerPrivacy: consent, data: { customer: email && { email } } },
    atob,
    fetch,
    console
  })
  return {
    fetch,
    console,
    setConsent: (customerPrivacy) => onConsent({ customerPrivacy }),
    send: () => subscribers[EVENT.name](EVENT)
  }
}

const sentTo = (fetch) =>
  JSON.parse(fetch.mock.calls[0][1].body).data.attributes

describe('router pixel', () => {
  it('ships in test mode with no store key', () => {
    expect(source).toContain('testMode: true')
    expect(source).toContain("publicKey: ''")
  })

  it('sends the event to Klaviyo for the visitor Klaviyo knows', async () => {
    const pixel = run({ kla: cookie({ cid: 'anon', $exchange_id: 'kx' }) })
    await pixel.send()

    const [url, request] = pixel.fetch.mock.calls[0]
    expect(url).toBe('https://a.klaviyo.com/client/events?company_id=TEST01')
    expect(request.headers.revision).toBe('2026-10-15')
    expect(sentTo(pixel.fetch)).toEqual({
      properties: { quantity: 2, url: 'https://shop.test/' },
      time: EVENT.timestamp,
      value: 25.5,
      value_currency: 'USD',
      unique_id: 'evt-1',
      metric: {
        data: { type: 'metric', attributes: { name: 'Cart Drawer Opened' } }
      },
      profile: {
        data: {
          type: 'profile',
          attributes: { _kx: 'kx', anonymous_id: 'anon' }
        }
      }
    })
  })

  it('falls back to the signed-in email when the cookie is unreadable', async () => {
    const pixel = run({ kla: 'not base64!', email: 'shopper@example.com' })
    await pixel.send()
    expect(sentTo(pixel.fetch).profile.data.attributes).toEqual({
      email: 'shopper@example.com'
    })
  })

  it('sends nothing for a visitor nobody can identify', async () => {
    const pixel = run()
    await pixel.send()
    expect(pixel.fetch).not.toHaveBeenCalled()
  })

  it.each(Object.keys(ALL))('sends nothing without %s', async (purpose) => {
    const pixel = run({
      kla: cookie({ cid: 'anon' }),
      consent: { ...ALL, [purpose]: false }
    })
    await pixel.send()
    expect(pixel.fetch).not.toHaveBeenCalled()

    pixel.setConsent(ALL)
    await pixel.send()
    expect(pixel.fetch).toHaveBeenCalledTimes(1)
  })

  it('only prints in test mode', async () => {
    const pixel = run({ live: false, kla: cookie({ cid: 'anon' }) })
    await pixel.send()
    expect(pixel.fetch).not.toHaveBeenCalled()
    expect(pixel.console.log.mock.calls.flat()).toContain(
      'Would send to klaviyo'
    )
  })

  it('reports a vendor error without throwing', async () => {
    const pixel = run({ kla: cookie({ cid: 'anon' }), status: 400 })
    await pixel.send()
    expect(pixel.console.error).toHaveBeenCalled()
  })
})
