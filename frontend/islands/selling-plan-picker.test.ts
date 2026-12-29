import { beforeEach, describe, expect, it } from 'vitest'
import './selling-plan-picker'

describe('<selling-plan-picker>', () => {
  const plan = () =>
    document.querySelector<HTMLInputElement>('[name="selling_plan"]')!.value
  const choose = (value: string) =>
    document.querySelector<HTMLInputElement>(`[value="${value}"]`)!.click()

  beforeEach(() => {
    document.body.innerHTML = `
      <selling-plan-picker>
        <input type="radio" name="purchase_option" value="" checked>
        <input type="radio" name="purchase_option" value="g1" data-default-plan="10">
        <input type="radio" name="purchase_option" value="g2">
        <fieldset data-plan-group="g2" hidden>
          <input type="radio" name="selling_plan_group_g2" value="20" checked>
          <input type="radio" name="selling_plan_group_g2" value="21">
        </fieldset>
        <input type="hidden" name="selling_plan">
      </selling-plan-picker>`
  })

  it('uses the only plan of a single-plan group', () => {
    choose('g1')
    expect(plan()).toBe('10')
  })

  it('shows the plans of a group and follows the choice', () => {
    choose('g2')
    expect(document.querySelector('fieldset')!.hidden).toBe(false)
    expect(plan()).toBe('20')
    choose('21')
    expect(plan()).toBe('21')
  })

  it('clears the plan for a one-time purchase', () => {
    choose('g2')
    choose('')
    expect(plan()).toBe('')
    expect(document.querySelector('fieldset')!.hidden).toBe(true)
  })
})
