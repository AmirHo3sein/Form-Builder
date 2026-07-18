import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import ColumnsField from './ColumnsField.vue'
import type { ConfigField } from '@/types'

beforeEach(() => {
  setActivePinia(createPinia())
})

const field: ConfigField = { key: 'columns', type: 'columns', label: 'Columns' }

describe('ColumnsField', () => {
  it('clicking a Quick size button sets the default breakpoint\'s container width', async () => {
    const wrapper = mount(ColumnsField, {
      props: { field, value: undefined, schema: {} },
    })

    const quarter = wrapper.findAll('button').find((b) => b.text() === '1/4')
    expect(quarter).toBeTruthy()
    await quarter!.trigger('click')

    const emitted = wrapper.emitted('update:value')
    expect(emitted).toBeTruthy()
    expect(emitted![0]).toEqual([{ default: { container: 3 } }])
  })

  it('clicking a numbered breakpoint width button on a non-default tab emits the correctly-shaped config', async () => {
    const wrapper = mount(ColumnsField, {
      props: { field, value: undefined, schema: {} },
    })

    // Switch to the "Tablet" (sm) breakpoint tab first.
    const tabletTab = wrapper.findAll('button').find((b) => b.text().startsWith('Tablet'))
    expect(tabletTab).toBeTruthy()
    await tabletTab!.trigger('click')

    // Click width "6" under the "Container" width picker (first of the three
    // 1-12 grids — container/label/wrapper, in that order). Note: quick-size
    // buttons share the same title format ("Container: N/12"), so we scope
    // the lookup to the width-picker grid rather than matching by title.
    const containerGrid = wrapper.findAll('.grid-cols-12')[0]!
    const widthSixButton = containerGrid.findAll('button').find((b) => b.text() === '6')
    expect(widthSixButton).toBeTruthy()
    await widthSixButton!.trigger('click')

    const emitted = wrapper.emitted('update:value')
    expect(emitted).toBeTruthy()
    expect(emitted![0]).toEqual([{ sm: { container: 6 } }])
  })
})
