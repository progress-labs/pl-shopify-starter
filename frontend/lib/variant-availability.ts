/**
 * @file Crosses out the options in a variant picker that can't be bought.
 *
 * A value is available when some variant with it, and with the choices made in
 * the options before it, is in stock. That is how Liquid's
 * `product_option_value.available` works, so the page looks the same before
 * and after a choice. In a size and color picker, sizes are crossed out only
 * when every color is sold out, and colors follow the chosen size.
 *
 * Styling hangs off `data-available` (blocks/variant-picker.liquid).
 */

const values = 'input[data-available], option[data-available]'

function setAvailable(el: HTMLElement, available: boolean) {
  if (el.dataset.available === String(available)) return
  el.dataset.available = String(available)
  // An <option> can't be styled everywhere, so its text says it.
  if (el instanceof HTMLOptionElement) {
    el.textContent = available
      ? el.value
      : `${el.value} - ${window.variantStrings.unavailable}`
  }
}

/** Works it out from the page's list of variants. */
export function markAvailability(
  picker: Element,
  variants: { available: boolean; options: string[] }[],
  chosen: string[]
) {
  let inStock = variants.filter(({ available }) => available)
  picker.querySelectorAll('fieldset, select').forEach((option, index) => {
    const found = new Set(inStock.map(({ options }) => options[index]))
    option
      .querySelectorAll<HTMLInputElement | HTMLOptionElement>(values)
      .forEach((el) => setAvailable(el, found.has(el.value)))
    inStock = inStock.filter(({ options }) => options[index] === chosen[index])
  })
}

/** Copies it from the same picker, rendered by Shopify for the new choice. */
export function copyAvailability(picker: Element, rendered: Element) {
  const sources = rendered.querySelectorAll<HTMLElement>(values)
  picker.querySelectorAll<HTMLElement>(values).forEach((el, index) => {
    const source = sources.item(index)
    if (source) setAvailable(el, source.dataset.available === 'true')
  })
}
