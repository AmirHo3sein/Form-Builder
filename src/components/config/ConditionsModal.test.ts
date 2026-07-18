import { createPinia, setActivePinia, type Pinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import ConditionsModal from './ConditionsModal.vue'
import { useBuilderStore } from '@/stores/builder'

let pinia: Pinia

beforeEach(() => {
  pinia = createPinia()
  setActivePinia(pinia)
})

function mountModal(props: Partial<InstanceType<typeof ConditionsModal>['$props']> = {}) {
  return mount(ConditionsModal, {
    global: { plugins: [pinia], stubs: { teleport: true } },
    props: {
      modelValue: undefined,
      open: true,
      subtitle: 'test / visibility',
      ...props,
    },
  })
}

describe('ConditionsModal', () => {
  it('renders both tabs when open', () => {
    const wrapper = mountModal()
    const tabTexts = wrapper.findAll('button').map((b) => b.text())
    expect(tabTexts).toContain('Conditions builder')
    expect(tabTexts).toContain('Expression')
  })

  it('switching to the Expression tab shows the textarea; typing + Save emits the typed string', async () => {
    const wrapper = mountModal()

    const exprTab = wrapper.findAll('button').find((b) => b.text() === 'Expression')!
    await exprTab.trigger('click')

    const textarea = wrapper.find('textarea')
    expect(textarea.exists()).toBe(true)

    await textarea.setValue('AGE(birthday) > 18')

    const saveBtn = wrapper.findAll('button').find((b) => b.text() === 'Save')!
    await saveBtn.trigger('click')

    expect(wrapper.emitted('save')).toBeTruthy()
    expect(wrapper.emitted('save')![0]).toEqual(['AGE(birthday) > 18'])
  })

  it('builder tab: "+ AND" adds a condition row', async () => {
    const wrapper = mountModal()

    expect(wrapper.text()).toContain('No conditions yet')

    const addAnd = wrapper.findAll('button').find((b) => b.text() === '+ AND')!
    await addAnd.trigger('click')
    await nextTick()

    expect(wrapper.text()).not.toContain('No conditions yet')
    // One field-picker button ("Field" placeholder) for the new row.
    const fieldButtons = wrapper.findAll('button').filter((b) => b.text() === 'Field')
    expect(fieldButtons).toHaveLength(1)
  })

  it('builder tab: selecting a field + operator and saving emits the correctly-shaped conditions array', async () => {
    const builder = useBuilderStore()
    const el = builder.addElement('text') // name: 'text'

    const wrapper = mountModal({ excludeElementId: undefined })

    await wrapper.findAll('button').find((b) => b.text() === '+ AND')!.trigger('click')
    await nextTick()

    // Open the field picker and select the element by name.
    const fieldBtn = wrapper.findAll('button').find((b) => b.text() === 'Field')!
    await fieldBtn.trigger('click')
    await nextTick()

    // Scope to the selectable-row class (`cursor-pointer`) so we don't match
    // the dropdown container div itself, whose concatenated text can equal
    // a single row's name too.
    const fieldOption = wrapper
      .findAll('[data-field-picker] .cursor-pointer')
      .find((d) => d.text() === el.name)
    expect(fieldOption).toBeTruthy()
    await fieldOption!.trigger('click')

    // Choose an operator and set a value.
    const select = wrapper.get('select')
    await select.setValue('!=')

    const valueInput = wrapper.get('input[type="text"]')
    await valueInput.setValue('abc')

    const saveBtn = wrapper.findAll('button').find((b) => b.text() === 'Save')!
    await saveBtn.trigger('click')

    expect(wrapper.emitted('save')).toBeTruthy()
    expect(wrapper.emitted('save')![0]).toEqual([[[el.name, '!=', 'abc']]])
  })
})
