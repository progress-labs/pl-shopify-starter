import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/standard-events', () => ({ dispatchProductSelect: vi.fn() }))

import './variant-radios'

describe('<variant-radios>', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    vi.unstubAllGlobals()
  })

  it('picks the variant from the checked radio in each fieldset', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise(() => {}))
    )
    document.body.innerHTML = `
      <variant-radios data-section="main" data-url="/products/tee" data-update-url="false">
        <fieldset>
          <input type="radio" name="Size" value="S" checked>
          <input type="radio" name="Size" value="M">
        </fieldset>
        <fieldset>
          <input type="radio" name="Color" value="Red">
          <input type="radio" name="Color" value="Blue" checked>
        </fieldset>
        <script type="application/json">
          [{ "id": 1, "available": true, "options": ["S", "Blue"] },
           { "id": 2, "available": true, "options": ["M", "Blue"] }]
        </script>
      </variant-radios>
      <form id="product-form-main"><input name="id" value="1"></form>`

    document.querySelector<HTMLInputElement>('[value="M"]')!.click()

    expect(document.querySelector<HTMLInputElement>('[name="id"]')!.value).toBe(
      '2'
    )
  })
})
