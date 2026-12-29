import { beforeEach, describe, expect, it } from 'vitest'
import { copyAvailability, markAvailability } from './variant-availability'

const variants = [
  { available: true, options: ['S', 'Red'] },
  { available: false, options: ['S', 'Blue'] },
  { available: true, options: ['M', 'Blue'] },
  { available: false, options: ['L', 'Red'] },
  { available: false, options: ['L', 'Blue'] }
]

function radios(name: string, list: string[]) {
  return `<fieldset>${list
    .map(
      (v) =>
        `<input type="radio" name="${name}" value="${v}" data-available="true">`
    )
    .join('')}</fieldset>`
}

function crossedOut(root: Element) {
  return Array.from(
    root.querySelectorAll<HTMLInputElement>('[data-available="false"]'),
    ({ value }) => value
  )
}

beforeEach(() => {
  window.variantStrings = {
    addToCart: 'Add to cart',
    soldOut: 'Sold out',
    unavailable: 'Unavailable'
  }
  document.body.innerHTML = `<div id="picker">${radios('Size', ['S', 'M', 'L'])}${radios('Color', ['Red', 'Blue'])}</div>`
})

describe('variant availability', () => {
  it('crosses out sold-out sizes, and colors for the chosen size', () => {
    const picker = document.querySelector('#picker')!

    markAvailability(picker, variants, ['S', 'Red'])
    expect(crossedOut(picker)).toEqual(['L', 'Blue'])

    markAvailability(picker, variants, ['M', 'Red'])
    expect(crossedOut(picker)).toEqual(['L', 'Red'])
  })

  it('says so in the text of a dropdown, and takes it back', () => {
    document.body.innerHTML = `<div id="picker"><select>
      <option value="S" data-available="true">S</option>
      <option value="M" data-available="true">M</option>
    </select></div>`
    const picker = document.querySelector('#picker')!
    const [, m] = picker.querySelectorAll('option')

    markAvailability(picker, [{ available: true, options: ['S'] }], ['S'])
    expect(m.textContent).toBe('M - Unavailable')
    expect(m.value).toBe('M')

    markAvailability(picker, [{ available: true, options: ['M'] }], ['S'])
    expect(m.textContent).toBe('M')
  })

  it('copies it from a picker rendered by Shopify', () => {
    const picker = document.querySelector('#picker')!
    const rendered = picker.cloneNode(true) as Element
    rendered.querySelector<HTMLElement>('[value="M"]')!.dataset.available =
      'false'

    copyAvailability(picker, rendered)

    expect(crossedOut(picker)).toEqual(['M'])
  })
})
