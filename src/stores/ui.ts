import { defineStore } from 'pinia'
import type { Device, LeftTab, RightTab, ViewMode } from '@/types'

export const useUiStore = defineStore('ui', {
  state: () => ({
    view: 'editor' as ViewMode,
    device: 'mobile' as Device,
    leftTab: 'elements' as LeftTab,
    rightTab: 'settings' as RightTab,
    leftOpen: true,
    rightOpen: true,
    /** Dark preview canvas (independent from builder chrome, which is always dark) */
    previewDark: false,
    search: '',
    /** Keys of collapsed config sections, per element type */
    collapsedSections: {} as Record<string, boolean>,
  }),
  actions: {
    toggleSection(key: string) {
      this.collapsedSections[key] = !this.collapsedSections[key]
    },
  },
})
