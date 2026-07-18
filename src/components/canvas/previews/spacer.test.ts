import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import type { BuilderElement } from '@/types'
import Spacer from './spacer.vue'

function makeSpacer(schema: Record<string, unknown> = {}): BuilderElement {
  return { id: 'spacer-1', type: 'spacer', name: 'spacer', schema }
}

describe('spacer preview', () => {
  it('reflects schema.height in the rendered element style', () => {
    const wrapper = mount(Spacer, {
      props: { element: makeSpacer({ height: '3rem' }), live: true },
    })
    expect(wrapper.attributes('style')).toContain('height: 3rem')
  })

  it('falls back to the default height when schema.height is unset', () => {
    const wrapper = mount(Spacer, {
      props: { element: makeSpacer(), live: true },
    })
    expect(wrapper.attributes('style')).toContain('height: 2rem')
  })

  it('shows the placeholder label in editor mode, but not in live mode', () => {
    const editorWrapper = mount(Spacer, {
      props: { element: makeSpacer(), live: false },
    })
    expect(editorWrapper.text()).toContain('Spacer')

    const liveWrapper = mount(Spacer, {
      props: { element: makeSpacer(), live: true },
    })
    expect(liveWrapper.text()).not.toContain('Spacer')
  })
})
