import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'

import { tenir } from './companero/tintes'

// La integración del compañero con la banda y el panel de la mascota, con el mod entero.

const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="220"><g/></svg>'
const VISTA = { scroll: { offset: 0, bodyRows: 40 }, view: {} }
const JUNTO = {
  plugin: 'mascota',
  component: 'BesidePrompt',
  requestId: 'site:beside-prompt',
  props: { maxColumns: 12, floatRows: 14, floatColumns: 150, isWorking: false, view: {} },
  surface: 'desktop',
} as const
const BANDA = {
  plugin: 'mascota',
  component: 'AbovePrompt',
  requestId: 'site:above-prompt',
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 20, bodyColumns: 120, ...VISTA },
  surface: 'desktop',
} as const
const panel = (requestId: string) =>
  ({
    plugin: 'mascota',
    component: 'Pane',
    requestId,
    props: { title: '', isFocused: false, bodyColumns: 67, placement: 'dock', ...VISTA },
    surface: 'desktop',
  }) as const

/** Lo que hace de Claude Code. */
const motor = (on: On, guardado: Record<string, unknown> = {}) => {
  const kept = new Map(Object.entries(guardado))
  const opened: string[] = []
  const clock = mock.clock(on, { now: 1_000_000 })
  on('agent.list', () => ({ value: [] }))
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('command.list', () => ({ value: [] }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.messages', () => ({ value: [] }))
  on('session.cwd', () => ({ value: '/proyecto' }))
  on('env.get', () => ({ value: undefined }))
  on('fs.exists', () => ({ value: false }))
  on('fs.read', () => ({ value: SVG }))
  on('store.get', (_, e) => ({ value: kept.get(e.key) }))
  on('store.set', (_, e) => {
    kept.set(e.key, e.value)
    return { value: undefined }
  })
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('ui.open', (_, e) => {
    opened.push(e.id)
    return { value: { isPlaced: true } }
  })

  return { kept, opened, clock }
}
const EMPIEZA = { cwd: '/', surface: 'desktop', isInteractive: true } as const

test('con el compañero a la vista la banda no repite el dibujo, y al ocultarlo vuelve', async ($, on) => {
  const { kept, clock } = motor(on)
  await $.session.start(EMPIEZA)
  const banda = await $.ui.mount(BANDA)
  expect(await banda.find({ type: 'Svg' })).toBeDefined()

  const junto = await $.ui.mount(JUNTO)
  expect(await junto.find({ type: 'Client' })).toBeDefined()
  await clock.advance(2500)
  expect(await banda.find({ type: 'Svg' })).toBeUndefined()

  const lado = await $.ui.mount(panel('mascota'))
  await lado.press({ key: 'companero' })
  expect(kept.get('companero')).toBe(false)
  expect(await junto.find({ type: 'Client' })).toBeUndefined()
  expect(await banda.find({ type: 'Svg' })).toBeDefined()
})

test('oculto en una sesión, sigue oculto en la siguiente', async ($, on) => {
  const { clock } = motor(on, { companero: false })
  await $.session.start(EMPIEZA)
  await clock.advance(10)
  const junto = await $.ui.mount(JUNTO)
  expect(await junto.find({ type: 'Client' })).toBeUndefined()
})

test('sigue el tema del panel y lo que hace Claude', async ($, on) => {
  motor(on)
  await $.session.start(EMPIEZA)
  const junto = await $.ui.mount(JUNTO)
  const props = async () => (await junto.find({ type: 'Client' }))?.props.props as { act: string; tema: string }
  expect((await props()).tema).toBe('neon')
  const lado = await $.ui.mount(panel('mascota'))
  await lado.select({ key: 'theme', value: 'bosque' })
  expect((await props()).tema).toBe('bosque')
  await $.turn.start({ text: '', turnId: 't1' })
  expect((await props()).act).toBe('ponder')
})

test('el ropero se abre desde el panel y está en español', async ($, on) => {
  const { opened } = motor(on)
  await $.session.start(EMPIEZA)
  const lado = await $.ui.mount(panel('mascota'))
  await lado.press({ key: 'ropero' })
  expect(opened.includes('mascota-ropero')).toBe(true)

  const ropero = await $.ui.mount(panel('mascota-ropero'))
  expect((await ropero.find({ key: 'crew-pirates' }))?.props.label).toBe('Piratas')
  await ropero.press({ key: 'crew-pirates' })
  expect((await ropero.find({ key: 'crew-pirates' }))?.props.label).toBe('Piratas, puesto')
  for (const tab of ['hat', 'clothes', 'accessory', 'sets']) {
    await ropero.press({ key: `tab-${tab}` })
    const labels = (await ropero.findAll({ type: 'Button' })).map(({ props }) => String(props.label))
    expect(labels.filter(label => /\b(hat|suit|with|glasses|ears|jumper|shirt|coat|the)\b/i.test(label))).toEqual([])
  }
})

test('el coral no cambia en ningún tema y el papel nunca es blanco', () => {
  for (const tema of ['neon', 'violeta', 'bosque', 'cálido']) {
    expect(tenir(tema, '#d97757')).toBe('#d97757')
    expect(tenir(tema, '#f4f1eb') < '#606060').toBe(true)
  }
})
