import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ToggleField from './ToggleField.vue'
import type { ConfigField } from '@/types'

beforeEach(() => {
  setActivePinia(createPinia())
})

const field: ConfigField = { key: 'disabled', type: 'toggle', label: 'Disabled' }

describe('ToggleField', () => {
  it('reflects the current value and toggles it on click', async () => {
    const wrapper = mount(ToggleField, {
      props: { field, value: false, schema: {} },
    })

    const btn = wrapper.get('button[role="switch"]')
    expect(btn.attributes('aria-checked')).toBe('false')

    await btn.trigger('click')

    expect(wrapper.emitted('update:value')).toBeTruthy()
    expect(wrapper.emitted('update:value')![0]).toEqual([true])
  })

  it('turns off by emitting undefined by default (keeps schema clean)', async () => {
    const wrapper = mount(ToggleField, {
      props: { field, value: true, schema: {} },
    })

    const btn = wrapper.get('button[role="switch"]')
    expect(btn.attributes('aria-checked')).toBe('true')

    await btn.trigger('click')

    expect(wrapper.emitted('update:value')![0]).toEqual([undefined])
  })
})
