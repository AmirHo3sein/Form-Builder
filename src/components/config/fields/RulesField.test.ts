import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import RulesField from './RulesField.vue'
import type { ConfigField } from '@/types'

beforeEach(() => {
  setActivePinia(createPinia())
})

const field: ConfigField = {
  key: 'rules',
  type: 'rules',
  label: 'Additional rules',
  options: [
    { value: 'alpha', label: 'Alpha' },
    { value: 'email', label: 'Email' },
    { value: 'url', label: 'URL' },
  ],
}

describe('RulesField', () => {
  it('adding a rule from the "+ Add" dropdown emits it in the update:value array', async () => {
    const wrapper = mount(RulesField, {
      props: { field, value: undefined, schema: {} },
    })

    await wrapper.get('button').trigger('click') // "+ Add"
    const emailOpt = wrapper.findAll('button').find((b) => b.text() === 'Email')
    expect(emailOpt).toBeTruthy()
    await emailOpt!.trigger('click')

    const emitted = wrapper.emitted('update:value')
    expect(emitted).toBeTruthy()
    expect(emitted![0]).toEqual([['email']])
  })

  it('removing a chip emits the value without that rule', async () => {
    const wrapper = mount(RulesField, {
      props: { field, value: ['alpha', 'email'], schema: {} },
    })

    const removeButtons = wrapper.findAll('button[title="Remove rule"]')
    expect(removeButtons).toHaveLength(2)
    await removeButtons[0]!.trigger('click') // removes 'alpha'

    const emitted = wrapper.emitted('update:value')
    expect(emitted).toBeTruthy()
    expect(emitted![0]).toEqual([['email']])
  })
})
