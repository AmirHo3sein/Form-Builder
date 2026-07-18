import { createPinia, setActivePinia, type Pinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import ElementList from './ElementList.vue'
import { useBuilderStore } from '@/stores/builder'
import { useUiStore } from '@/stores/ui'

let pinia: Pinia

beforeEach(() => {
  pinia = createPinia()
  setActivePinia(pinia)
})

describe('ElementList', () => {
  it('renders known element labels grouped by category', () => {
    const wrapper = mount(ElementList, { global: { plugins: [pinia] } })

    const text = wrapper.text()
    expect(text).toContain('Short text')
    expect(text).toContain('Email')
  })

  it('filtering via the ui store search narrows the rendered list', async () => {
    const ui = useUiStore()
    const wrapper = mount(ElementList, { global: { plugins: [pinia] } })

    expect(wrapper.text()).toContain('Short text')
    expect(wrapper.text()).toContain('Email')

    ui.search = 'email'
    await nextTick()

    expect(wrapper.text()).toContain('Email')
    expect(wrapper.text()).not.toContain('Short text')
  })

  it('double-clicking a row adds the element to the builder tree via addElement', async () => {
    const builder = useBuilderStore()
    const wrapper = mount(ElementList, { global: { plugins: [pinia] } })

    expect(builder.tree).toHaveLength(0)

    const row = wrapper.findAll('[draggable="true"]').find((r) => r.text().includes('Short text'))
    expect(row).toBeTruthy()
    await row!.trigger('dblclick')

    expect(builder.tree).toHaveLength(1)
    expect(builder.tree[0]!.type).toBe('text')
  })
})
