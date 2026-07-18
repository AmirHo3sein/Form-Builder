import { createPinia, setActivePinia, type Pinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import RequiredToggleField from './RequiredToggleField.vue'
import { useBuilderStore } from '@/stores/builder'
import type { ConfigField } from '@/types'

let pinia: Pinia

beforeEach(() => {
  pinia = createPinia()
  setActivePinia(pinia)
})

const field: ConfigField = { key: '__required__', type: 'requiredToggle', label: 'Required' }

describe('RequiredToggleField', () => {
  it('toggling off removes "required" from the store schema.rules array', async () => {
    const builder = useBuilderStore()
    const el = builder.addElement('text')
    builder.updateSchema(el.id, { rules: ['required'] })

    const wrapper = mount(RequiredToggleField, {
      global: { plugins: [pinia] },
      props: { field, value: undefined, schema: builder.find(el.id)!.element.schema, element: el },
    })

    const btn = wrapper.get('button[role="switch"]')
    expect(btn.attributes('aria-checked')).toBe('true')

    await btn.trigger('click')
    await nextTick()

    const updated = builder.find(el.id)!.element.schema.rules as string[] | undefined
    expect(updated ?? []).not.toContain('required')
  })

  it('opening the Conditions modal shows the correct subtitle', async () => {
    const builder = useBuilderStore()
    const el = builder.addElement('text')
    builder.updateSchema(el.id, { rules: ['required'] })

    const wrapper = mount(RequiredToggleField, {
      global: { plugins: [pinia] },
      props: { field, value: undefined, schema: builder.find(el.id)!.element.schema, element: el },
    })

    const editBtn = wrapper.findAll('button').find((b) => b.text() === 'Edit')
    expect(editBtn).toBeTruthy()
    await editBtn!.trigger('click')
    await nextTick()

    expect(document.body.textContent).toContain(`${el.name} / required rule`)
  })
})
