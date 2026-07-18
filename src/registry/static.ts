import type { ConfigSection, ElementDefinition } from '@/types'
import { decoratorsNoAddons, layout, conditions } from './helpers'

const s = (partial: Omit<ElementDefinition, 'category' | 'static'>): ElementDefinition => ({
  category: 'static',
  static: true,
  ...partial,
})

const contentProperties = (extra: ConfigSection['fields'] = []): ConfigSection => ({
  key: 'properties',
  label: 'Properties',
  fields: [
    { key: 'name', type: 'text', label: 'Name' },
    { key: 'content', type: 'textarea', label: 'Content' },
    ...extra,
  ],
})

const heading = (tag: 'h1' | 'h2' | 'h3' | 'h4', label: string): ElementDefinition =>
  s({
    type: tag,
    label,
    description: `HTML ${tag} tag`,
    icon: tag,
    baseName: tag,
    defaultSchema: { type: 'static', tag, content: label },
    sections: [contentProperties(), decoratorsNoAddons(), layout(), conditions()],
  })

export const staticElements: ElementDefinition[] = [
  heading('h1', 'H1 heading'),
  heading('h2', 'H2 heading'),
  heading('h3', 'H3 heading'),
  heading('h4', 'H4 heading'),
  s({
    type: 'p', label: 'Paragraph', description: 'HTML p tag', icon: 'p',
    baseName: 'p',
    defaultSchema: { type: 'static', tag: 'p', content: 'Paragraph' },
    sections: [contentProperties(), decoratorsNoAddons(), layout(), conditions()],
  }),
  s({
    type: 'quote', label: 'Quote', description: 'HTML blockquote tag', icon: 'quote',
    baseName: 'quote',
    defaultSchema: { type: 'static', tag: 'blockquote', content: 'Quote' },
    sections: [contentProperties(), decoratorsNoAddons(), layout(), conditions()],
  }),
  s({
    type: 'img', label: 'Image', description: 'HTML img tag', icon: 'img',
    baseName: 'img',
    defaultSchema: { type: 'static', tag: 'img', src: '', alt: '' },
    sections: [
      {
        key: 'properties', label: 'Properties',
        fields: [
          { key: 'name', type: 'text', label: 'Name' },
          { key: 'src', type: 'text', label: 'Source (URL)' },
          { key: 'alt', type: 'text', label: 'Alt text' },
          { key: 'title', type: 'text', label: 'Title' },
          { key: 'width', type: 'text', label: 'Width', placeholder: 'e.g. 100% or 300px' },
          { key: 'height', type: 'text', label: 'Height' },
          {
            key: 'align', type: 'radiogroup', label: 'Align',
            options: [
              { value: 'left', label: 'Left' },
              { value: 'center', label: 'Center' },
              { value: 'right', label: 'Right' },
            ],
          },
        ],
      },
      decoratorsNoAddons(), layout(), conditions(),
    ],
  }),
  s({
    type: 'link', label: 'Link', description: 'HTML a tag', icon: 'link',
    baseName: 'link',
    defaultSchema: { type: 'static', tag: 'a', content: 'Link', href: '', target: '_blank' },
    sections: [
      contentProperties([
        { key: 'href', type: 'text', label: 'Href' },
        {
          key: 'target', type: 'radiogroup', label: 'Target',
          options: [
            { value: '_self', label: 'Same tab' },
            { value: '_blank', label: 'New tab' },
          ],
        },
      ]),
      decoratorsNoAddons(), layout(), conditions(),
    ],
  }),
  s({
    type: 'divider', label: 'Divider', description: 'HTML hr tag', icon: 'divider',
    baseName: 'divider',
    defaultSchema: { type: 'static', tag: 'hr' },
    sections: [
      {
        key: 'properties', label: 'Properties',
        fields: [{ key: 'name', type: 'text', label: 'Name' }],
      },
      decoratorsNoAddons(), layout(), conditions(),
    ],
  }),
  s({
    type: 'html', label: 'Static HTML', description: 'Plain HTML element', icon: 'html',
    baseName: 'html',
    defaultSchema: { type: 'static', content: '<div>HTML content</div>' },
    sections: [contentProperties(), decoratorsNoAddons(), layout(), conditions()],
  }),
  s({
    type: 'spacer', label: 'Spacer', description: 'Empty space between elements', icon: 'spacer',
    baseName: 'spacer',
    defaultSchema: { type: 'static', tag: 'div', height: '2rem' },
    sections: [
      {
        key: 'properties', label: 'Properties',
        fields: [
          { key: 'name', type: 'text', label: 'Name' },
          { key: 'height', type: 'text', label: 'Height', placeholder: 'e.g. 2rem or 32px' },
        ],
      },
      decoratorsNoAddons(), layout(), conditions(),
    ],
  }),
]
