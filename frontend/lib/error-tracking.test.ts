import { beforeEach, describe, expect, it, vi } from 'vitest'

describe('error tracking', () => {
  let tracking: typeof import('./error-tracking')

  beforeEach(async () => {
    vi.resetModules()
    tracking = await import('./error-tracking')
  })

  it('keeps errors from before Sentry loads, then passes them on once', () => {
    const early = new Error('early')
    tracking.captureException(early, { tags: { island: 'cart-items' } })
    const reporter = vi.fn()

    tracking.setReporter(reporter)

    expect(reporter).toHaveBeenCalledExactlyOnceWith(early, {
      tags: { island: 'cart-items' }
    })
  })

  it('sends later errors straight to Sentry', () => {
    const reporter = vi.fn()
    tracking.setReporter(reporter)
    const late = new Error('late')

    tracking.captureException(late)

    expect(reporter).toHaveBeenCalledExactlyOnceWith(late, undefined)
  })

  it('keeps at most 20 waiting errors', () => {
    for (let i = 0; i < 25; i++) tracking.captureException(new Error(`${i}`))
    const reporter = vi.fn()
    tracking.setReporter(reporter)
    expect(reporter).toHaveBeenCalledTimes(20)
  })
})
