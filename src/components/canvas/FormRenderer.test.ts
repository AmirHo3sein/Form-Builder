import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { useUiStore } from '@/stores/ui'
import { resolveColSpan } from '@/logic/columns'
import type { BuilderElement, Device } from '@/types'
import FormRenderer from './FormRenderer.vue'

function makeText(id: string, name: string, schema: Record<string, unknown> = {}): BuilderElement {
  return { id, type: 'text', name, schema }
}

// Preview components are resolved via defineAsyncComponent(import.meta.glob(...)).
// The very first dynamic import of a given preview module takes real
// (non-microtask) time to transform under Vite/Vitest, which a single
// flushPromises() after mount does not wait out. Warming the module here
// means it's already in Vite's module graph by the time ElementWrapper
// resolves it, so the post-mount flushPromises() calls below are sufficient.
beforeAll(async () => {
  await import('./previews/text.vue')
})

async function mountAtDevice(elements: BuilderElement[], device: Device) {
  setActivePinia(createPinia())
  localStorage.clear()
  const ui = useUiStore()
  ui.device = device
  const wrapper = mount(FormRenderer, {
    props: { elements, live: false },
  })
  await flushPromises()
  return wrapper
}

describe('FormRenderer — column span resolution', () => {
  const columns = {
    default: { container: 6 },
    sm: { container: 4 },
    lg: { container: 3 },
  }
  const elements = [makeText('e1', 'e1', { columns }), makeText('e2', 'e2', { columns: { default: { container: 12 } } })]

  it.each<[Device]>([['mobile'], ['tablet'], ['desktop']])(
    'renders the schema.columns span for the %s breakpoint',
    async (device) => {
      const wrapper = await mountAtDevice(elements, device)

      const expected1 = resolveColSpan(columns, device)
      const style1 = wrapper.find('[data-el-id="e1"]').attributes('style') ?? ''
      expect(style1).toContain(`grid-column: span ${expected1} / span ${expected1}`)

      const expected2 = resolveColSpan({ default: { container: 12 } }, device)
      const style2 = wrapper.find('[data-el-id="e2"]').attributes('style') ?? ''
      expect(style2).toContain(`grid-column: span ${expected2} / span ${expected2}`)
    },
  )
})

describe('FormRenderer — condition-based visibility', () => {
  const visibleEl = makeText('a', 'a')
  const hiddenEl = makeText('b', 'b', { conditions: [['missing_field', 'not_empty']] })

  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('hides elements whose conditions evaluate false when live=true', async () => {
    const wrapper = mount(FormRenderer, {
      props: { elements: [visibleEl, hiddenEl], live: true, data: {} },
    })
    await flushPromises()

    // Two text fields would normally render two <input>s; the conditional
    // one ('b') is hidden because 'missing_field' is empty in `data`.
    expect(wrapper.findAll('input')).toHaveLength(1)
  })

  it('renders every element regardless of conditions when live=false (editor mode)', async () => {
    const wrapper = mount(FormRenderer, {
      props: { elements: [visibleEl, hiddenEl], live: false, data: {} },
    })
    await flushPromises()

    expect(wrapper.findAll('input')).toHaveLength(2)
    expect(wrapper.find('[data-el-id="a"]').exists()).toBe(true)
    expect(wrapper.find('[data-el-id="b"]').exists()).toBe(true)
  })
})
