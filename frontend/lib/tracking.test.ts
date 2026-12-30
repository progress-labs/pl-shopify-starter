import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { resetConsentForTests } from '@/lib/consent'
import { CART_SETTLE_MS, initTracking } from '@/lib/tracking'

const publish = vi.fn()
let stop: (() => void) | undefined

function setConsent(analyticsAllowed: boolean) {
  document.dispatchEvent(
    new CustomEvent('visitorConsentCollected', { detail: { analyticsAllowed } })
  )
}

async function start(allowed: boolean) {
  window.Shopify = {
    analytics: { publish },
    customerPrivacy: { analyticsProcessingAllowed: () => allowed }
  }
  stop = initTracking()
  await vi.advanceTimersByTimeAsync(0)
}

function viewCart(amount: string, totalQuantity: number, context = 'dialog') {
  const event = Object.assign(
    new Event('shopify:cart:view', { bubbles: true }),
    {
      context,
      cart: {
        id: 'gid://shopify/Cart/secret',
        totalQuantity,
        cost: { totalAmount: { amount, currencyCode: 'USD' } }
      }
    }
  )
  document.querySelector('view-event')!.dispatchEvent(event)
}

const settle = () => vi.advanceTimersByTimeAsync(CART_SETTLE_MS)

beforeEach(() => {
  vi.useFakeTimers()
  document.body.innerHTML = '<dialog><view-event></view-event></dialog>'
})

afterEach(() => {
  stop?.()
  stop = undefined
  publish.mockReset()
  delete window.Shopify
  resetConsentForTests()
  vi.useRealTimers()
})

describe('cart_drawer_opened', () => {
  it('publishes once per opening, with the cart as it settled', async () => {
    await start(true)
    viewCart('10.0', 1)
    viewCart('25.5', 2) // the drawer re-rendered with the added product
    await settle()
    viewCart('30.0', 3) // re-rendered later, still open

    await settle()
    expect(publish.mock.calls).toEqual([
      ['pl:cart_drawer_opened', { value: 25.5, currency: 'USD', quantity: 2 }]
    ])

    document.querySelector('dialog')!.dispatchEvent(new Event('close'))
    viewCart('30.0', 3)
    await settle()
    expect(publish).toHaveBeenCalledTimes(2)
  })

  it('ignores the cart page, which Shopify tracks itself', async () => {
    await start(true)
    viewCart('10.0', 1, 'page')
    await settle()
    expect(publish).not.toHaveBeenCalled()
  })
})

describe('consent', () => {
  it('publishes nothing until the shopper allows analytics', async () => {
    await start(false)
    viewCart('10.0', 1)
    await settle()
    expect(publish).not.toHaveBeenCalled()

    setConsent(true)
    viewCart('10.0', 1)
    await settle()
    expect(publish).toHaveBeenCalledTimes(1)
  })

  it('drops an event still waiting when consent is withdrawn', async () => {
    await start(true)
    viewCart('10.0', 1)
    setConsent(false)
    await settle()
    expect(publish).not.toHaveBeenCalled()
  })
})
