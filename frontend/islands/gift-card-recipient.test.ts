import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'
import './gift-card-recipient'

describe('gift-card-recipient', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(2026, 11, 29, 23, 30) })
    document.body.innerHTML = `
      <form novalidate>
        <gift-card-recipient>
          <input type="checkbox" data-toggle>
          <fieldset data-fields hidden disabled>
            <input type="email" name="properties[Recipient email]" required>
            <input type="date" data-date>
            <input type="hidden" name="offset" data-offset>
          </fieldset>
        </gift-card-recipient>
      </form>`
  })
  afterEach(() => {
    vi.useRealTimers()
    document.body.replaceChildren()
  })

  it('submits the fields only while the box is ticked', () => {
    const form = document.querySelector('form')!
    const box = document.querySelector<HTMLInputElement>('[data-toggle]')!
    const sent = () => new FormData(form).has('properties[Recipient email]')
    expect(sent()).toBe(false)

    box.click()
    expect(sent()).toBe(true)
    expect(document.querySelector('fieldset')!.hidden).toBe(false)
    // Turned on: an empty email now stops the form.
    expect(form.noValidate).toBe(false)
    expect(form.checkValidity()).toBe(false)

    box.click()
    expect(sent()).toBe(false)
    expect(form.checkValidity()).toBe(true)
  })

  it("limits the date to 90 days from the shopper's own today", () => {
    const date = document.querySelector<HTMLInputElement>('[data-date]')!
    expect(date.min).toBe('2026-12-29')
    expect(date.max).toBe('2027-03-29')
  })
})
