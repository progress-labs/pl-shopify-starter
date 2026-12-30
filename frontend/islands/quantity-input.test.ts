import { beforeEach, describe, expect, it, vi } from 'vitest'
import './quantity-input'

describe('<quantity-input>', () => {
  const onChange = vi.fn()
  const input = () => document.querySelector('input')!
  const press = (name: string) =>
    document.querySelector<HTMLButtonElement>(`[name="${name}"]`)!.click()

  beforeEach(() => {
    onChange.mockClear()
    document.body.innerHTML = `
      <quantity-input>
        <button name="minus" type="button"></button>
        <input type="number" value="1" min="1" max="2">
        <button name="plus" type="button"></button>
      </quantity-input>`
    document
      .querySelector('quantity-input')!
      .addEventListener('change', onChange)
  })

  it('steps up and down, telling the cart each time', () => {
    press('plus')
    expect(input().value).toBe('2')
    press('minus')
    expect(input().value).toBe('1')
    expect(onChange).toHaveBeenCalledTimes(2)
  })

  it('stays within its limits without a change event', () => {
    press('minus')
    expect(input().value).toBe('1')
    expect(onChange).not.toHaveBeenCalled()
  })
})
