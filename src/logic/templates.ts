/**
 * Prebuilt form templates loadable from the TopBar "Load template" dropdown.
 * Each template is a full BuilderObject (settings + tree + theme).
 *
 * Ids are short static strings, unique within each template.
 */

import type { BuilderElement, BuilderObject, FormSettings } from '@/types'

function settings(overrides: Partial<FormSettings> = {}): FormSettings {
  return {
    name: 'MyForm',
    width: 480,
    fullWidth: false,
    nesting: true,
    endpoint: '',
    method: 'post',
    addUniqueId: false,
    liveValidation: 'default',
    size: 'default',
    columns: {},
    forceLabels: 'default',
    floatPlaceholders: 'default',
    displayErrors: 'default',
    displayMessages: 'default',
    ...overrides,
  }
}

function el(
  id: string,
  type: string,
  name: string,
  schema: Record<string, unknown>,
  children?: BuilderElement[],
): BuilderElement {
  const node: BuilderElement = { id, type, name, schema }
  if (children) node.children = children
  return node
}

/** Half-width column container (child of container2). */
function col(
  id: string,
  name: string,
  children: BuilderElement[],
  span = 6,
): BuilderElement {
  return el(
    id,
    'container',
    name,
    { type: 'group', columns: { default: { container: span } } },
    children,
  )
}

/* ------------------------------------------------------------------ */
/* Create account (Vueform demo replica)                               */
/* ------------------------------------------------------------------ */

const COUNTRIES = [
  { value: 'US', label: 'United States' },
  { value: 'CA', label: 'Canada' },
  { value: 'GB', label: 'United Kingdom' },
  { value: 'AU', label: 'Australia' },
  { value: 'DE', label: 'Germany' },
  { value: 'FR', label: 'France' },
  { value: 'ES', label: 'Spain' },
  { value: 'IT', label: 'Italy' },
  { value: 'BR', label: 'Brazil' },
  { value: 'JP', label: 'Japan' },
]

const US_STATES = [
  { value: 'CA', label: 'California' },
  { value: 'CO', label: 'Colorado' },
  { value: 'FL', label: 'Florida' },
  { value: 'IL', label: 'Illinois' },
  { value: 'MA', label: 'Massachusetts' },
  { value: 'NY', label: 'New York' },
  { value: 'TX', label: 'Texas' },
  { value: 'WA', label: 'Washington' },
]

const createAccount: BuilderObject = {
  settings: settings({ name: 'Create account', width: 480 }),
  theme: {},
  tree: [
    el('tpl1_1', 'h1', 'h1', { type: 'static', tag: 'h1', content: 'Create account' }),
    el('tpl1_2', 'divider', 'divider', { type: 'static', tag: 'hr' }),
    el(
      'tpl1_3',
      'container2',
      'container',
      { type: 'group', description: 'Make sure it matches your legal name' },
      [
        col('tpl1_4', 'column_1', [
          el('tpl1_5', 'text', 'first_name', {
            type: 'text',
            inputType: 'text',
            label: '',
            placeholder: 'First name',
            fieldName: 'First name',
            rules: ['required', 'max:255'],
          }),
        ]),
        col('tpl1_6', 'column_2', [
          el('tpl1_7', 'text', 'last_name', {
            type: 'text',
            inputType: 'text',
            label: '',
            placeholder: 'Last name',
            fieldName: 'Last name',
            rules: ['required', 'max:255'],
          }),
        ]),
      ],
    ),
    el('tpl1_8', 'date', 'birthday', {
      type: 'date',
      label: '',
      placeholder: 'Birthday',
      fieldName: 'Birthday',
      rules: ['required'],
      description: 'Your birthday is not visible others.',
    }),
    el('tpl1_9', 'select', 'country', {
      type: 'select',
      label: '',
      placeholder: 'Country',
      search: true,
      native: false,
      items: COUNTRIES,
    }),
    el('tpl1_10', 'select', 'state', {
      type: 'select',
      label: '',
      placeholder: 'State',
      search: true,
      native: false,
      items: US_STATES,
      conditions: [['country', 'in', ['US']]],
    }),
    el('tpl1_11', 'phone', 'phone', {
      type: 'phone',
      label: '',
      placeholder: 'Phone',
      fieldName: 'Phone',
      rules: ['required'],
    }),
    el('tpl1_12', 'email', 'email', {
      type: 'text',
      inputType: 'email',
      rules: ['required', 'max:255', 'email'],
      label: '',
      placeholder: 'Email',
      fieldName: 'Email',
      description: 'You will receive a confirmation letter to this email.',
    }),
    el('tpl1_13', 'password', 'password', {
      type: 'text',
      inputType: 'password',
      label: '',
      placeholder: 'Password',
      fieldName: 'Password',
      rules: ['required', 'min:8', 'same:password_confirmation'],
    }),
    el('tpl1_14', 'password', 'password_confirmation', {
      type: 'text',
      inputType: 'password',
      label: '',
      placeholder: 'Password again',
      fieldName: 'Password confirmation',
      rules: ['required'],
    }),
    el('tpl1_15', 'checkbox', 'terms', {
      type: 'checkbox',
      text: 'I accept the Terms & Conditions & Privacy Policy',
    }),
    el('tpl1_16', 'checkbox', 'marketing', {
      type: 'checkbox',
      text: 'I want to recieve marketing emails',
    }),
    el('tpl1_17', 'divider', 'divider_1', { type: 'static', tag: 'hr' }),
    el('tpl1_18', 'submit', 'submit', {
      type: 'button',
      buttonLabel: 'Create account',
      submits: true,
      full: true,
      size: 'lg',
    }),
  ],
}

/* ------------------------------------------------------------------ */
/* Contact us                                                          */
/* ------------------------------------------------------------------ */

const contactUs: BuilderObject = {
  settings: settings({ name: 'Contact us', width: 480 }),
  theme: {},
  tree: [
    el('tpl2_1', 'h2', 'h2', { type: 'static', tag: 'h2', content: 'Contact us' }),
    el('tpl2_2', 'container2', 'container', { type: 'group' }, [
      col('tpl2_3', 'column_1', [
        el('tpl2_4', 'text', 'name', {
          type: 'text',
          inputType: 'text',
          label: 'Name',
          placeholder: 'Your name',
          rules: ['required'],
        }),
      ]),
      col('tpl2_5', 'column_2', [
        el('tpl2_6', 'email', 'email', {
          type: 'text',
          inputType: 'email',
          label: 'Email',
          placeholder: 'you@example.com',
          rules: ['required', 'email'],
        }),
      ]),
    ]),
    el('tpl2_7', 'select', 'subject', {
      type: 'select',
      label: 'Subject',
      placeholder: 'Select a subject',
      search: false,
      native: true,
      items: [
        { value: 'general', label: 'General inquiry' },
        { value: 'support', label: 'Support' },
        { value: 'billing', label: 'Billing' },
        { value: 'feedback', label: 'Feedback' },
        { value: 'other', label: 'Other' },
      ],
    }),
    el('tpl2_8', 'textarea', 'message', {
      type: 'textarea',
      label: 'Message',
      placeholder: 'How can we help?',
      rows: 5,
      rules: ['required', 'max:1000'],
    }),
    el('tpl2_9', 'toggle', 'copy_me', {
      type: 'toggle',
      text: 'Send me a copy of my message',
    }),
    el('tpl2_10', 'submit', 'submit', {
      type: 'button',
      buttonLabel: 'Send message',
      submits: true,
    }),
  ],
}

/* ------------------------------------------------------------------ */
/* Job application (steps)                                             */
/* ------------------------------------------------------------------ */

const jobApplication: BuilderObject = {
  settings: settings({ name: 'Job application', width: 560 }),
  theme: {},
  tree: [
    el('tpl3_1', 'steps', 'steps', { type: 'steps' }, [
      el('tpl3_2', 'step', 'personal', { label: 'Personal' }, [
        el('tpl3_3', 'text', 'full_name', {
          type: 'text',
          inputType: 'text',
          label: 'Full name',
          placeholder: 'Your full name',
          rules: ['required'],
        }),
        el('tpl3_4', 'email', 'email', {
          type: 'text',
          inputType: 'email',
          label: 'Email',
          placeholder: 'you@example.com',
          rules: ['required', 'email'],
        }),
        el('tpl3_5', 'phone', 'phone', {
          type: 'phone',
          label: 'Phone',
          placeholder: 'Phone number',
        }),
      ]),
      el('tpl3_6', 'step', 'experience', { label: 'Experience' }, [
        el('tpl3_7', 'textarea', 'about', {
          type: 'textarea',
          label: 'About you',
          placeholder: 'Tell us about your experience',
          rows: 4,
          rules: ['required', 'max:2000'],
        }),
        el('tpl3_8', 'multifile', 'resume', {
          type: 'multifile',
          label: 'Resume',
          description: 'Upload your resume and any supporting documents.',
          accept: '.pdf,.doc,.docx',
        }),
        el('tpl3_9', 'slider', 'years', {
          type: 'slider',
          label: 'Years of experience',
          min: 0,
          max: 30,
          step: 1,
          default: 2,
        }),
        el('tpl3_10', 'submit', 'submit', {
          type: 'button',
          buttonLabel: 'Submit application',
          submits: true,
        }),
      ]),
    ]),
  ],
}

/* ------------------------------------------------------------------ */
/* Survey                                                              */
/* ------------------------------------------------------------------ */

const survey: BuilderObject = {
  settings: settings({ name: 'Survey', width: 520 }),
  theme: {},
  tree: [
    el('tpl4_1', 'h2', 'h2', { type: 'static', tag: 'h2', content: 'Quick survey' }),
    el('tpl4_2', 'p', 'p', {
      type: 'static',
      tag: 'p',
      content:
        'Help us improve — this takes less than 2 minutes and your answers are anonymous.',
    }),
    el('tpl4_3', 'radiogroup', 'satisfaction', {
      type: 'radiogroup',
      label: 'How satisfied are you with our product?',
      items: [
        { value: 'very_satisfied', label: 'Very satisfied' },
        { value: 'satisfied', label: 'Satisfied' },
        { value: 'neutral', label: 'Neutral' },
        { value: 'dissatisfied', label: 'Dissatisfied' },
        { value: 'very_dissatisfied', label: 'Very dissatisfied' },
      ],
      rules: ['required'],
    }),
    el('tpl4_4', 'checkboxgroup', 'features', {
      type: 'checkboxgroup',
      view: 'blocks',
      label: 'Which features do you use?',
      items: [
        { value: 'forms', label: 'Form builder', description: 'Drag & drop editor' },
        { value: 'themes', label: 'Themes', description: 'Custom styling' },
        { value: 'export', label: 'Code export', description: 'Vue component output' },
        { value: 'templates', label: 'Templates', description: 'Prebuilt forms' },
      ],
    }),
    el('tpl4_5', 'slider', 'nps', {
      type: 'slider',
      label: 'How likely are you to recommend us?',
      min: 0,
      max: 10,
      step: 1,
      default: 8,
    }),
    el('tpl4_6', 'toggle', 'recommend', {
      type: 'toggle',
      text: 'I would recommend this to a friend',
    }),
    el('tpl4_7', 'textarea', 'feedback', {
      type: 'textarea',
      label: 'Anything else you would like to share?',
      placeholder: 'Your feedback',
      rows: 4,
    }),
    el('tpl4_8', 'submit', 'submit', {
      type: 'button',
      buttonLabel: 'Submit survey',
      submits: true,
    }),
  ],
}

export const templates: { label: string; builderObject: BuilderObject }[] = [
  { label: 'Create account', builderObject: createAccount },
  { label: 'Contact us', builderObject: contactUs },
  { label: 'Job application', builderObject: jobApplication },
  { label: 'Survey', builderObject: survey },
]
