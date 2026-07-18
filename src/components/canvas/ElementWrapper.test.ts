import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Pinia } from 'pinia'
import { useBuilderStore } from '@/stores/builder'
import type { BuilderElement } from '@/types'
import ElementWrapper from './ElementWrapper.vue'

function makeText(schema: Record<string, unknown> = {}): BuilderElement {
  return { id: 'el-1', type: 'text', name: 'text', schema }
}

describe('ElementWrapper', () => {
  let pinia: Pinia

  beforeEach(async () => {
    pinia = createPinia()
    setActivePinia(pinia)
    localStorage.clear()
    // Preview components are resolved via defineAsyncComponent(import.meta.glob(...)).
    // The very first dynamic import of a given preview module takes real
    // (non-microtask) time to transform under Vite/Vitest, which a single
    // flushPromises() after mount does not wait out. Warming the module here
    // means it's already in Vite's module graph by the time ElementWrapper
    // resolves it, so the post-mount flushPromises() below is sufficient.
    await import('./previews/text.vue')
  })

  it('editor mode: renders the resolved preview control and selects the element on click', async () => {
    const builder = useBuilderStore()
    const element = makeText({ label: 'Name' })

    const wrapper = mount(ElementWrapper, {
      global: { plugins: [pinia] },
      props: { element, live: false, data: {}, errors: {}, colSpan: 12 },
    })
    await flushPromises()

    // The resolved 'text' preview actually renders a real <input>.
    expect(wrapper.find('input').exists()).toBe(true)

    expect(builder.selectedId).toBeNull()
    await wrapper.find('[data-el-id="el-1"]').trigger('click')
    expect(builder.selectedId).toBe('el-1')
  })

  it('editor mode: shows editor chrome (name chip, duplicate/delete) once selected', async () => {
    const builder = useBuilderStore()
    const element = makeText({ label: 'Name' })
    builder.selectedId = 'el-1'

    const wrapper = mount(ElementWrapper, {
      global: { plugins: [pinia] },
      props: { element, live: false, data: {}, errors: {}, colSpan: 12 },
    })
    await flushPromises()

    expect(wrapper.text()).toContain('text') // name chip
    expect(wrapper.findAll('button').length).toBeGreaterThanOrEqual(2) // duplicate + delete
  })

  it('live mode: renders only the bare preview control, with no editor chrome', async () => {
    const element = makeText({ label: 'Name' })

    const wrapper = mount(ElementWrapper, {
      global: { plugins: [pinia] },
      props: { element, live: true, data: {}, errors: {}, colSpan: 12 },
    })
    await flushPromises()

    expect(wrapper.find('input').exists()).toBe(true)
    expect(wrapper.find('button').exists()).toBe(false)
    expect(wrapper.find('[data-el-id]').exists()).toBe(false)
  })
})
