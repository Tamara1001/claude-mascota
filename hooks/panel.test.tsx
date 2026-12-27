import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'

import { cuadro, duraDe, NOMBRES, svgDe } from './companero/actuaciones'
import { GAGS } from './companero/repertorio'

// El panel a distintos anchos, con el mod entero: el motor valida cada árbol que se dibuja.

const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="220"><g/></svg>'
const motor = (on: On) => {
  mock.clock(on, { now: 1_000_000 })
  on('agent.list', () => ({ value: [] }))
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('command.list', () => ({ value: [] }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.messages', () => ({
    value: [
      { role: 'user', text: 'hola', toolUses: [] },
      { role: 'assistant', text: '', toolUses: [{ tool: 'Edit', input: { file_path: '/proyecto/hooks/panel.tsx' } }] },
    ] as never,
  }))
  on('session.cwd', () => ({ value: '/proyecto' }))
  on('env.get', () => ({ value: undefined }))
  on('fs.exists', () => ({ value: false }))
  on('fs.read', () => ({ value: SVG }))
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'tema' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
}
const panel = (bodyColumns: number) =>
  ({
    plugin: 'mascota',
    component: 'Pane',
    requestId: 'mascota',
    props: { title: '', isFocused: false, bodyColumns, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
    surface: 'desktop',
  }) as const

for (const [ancho, columnas] of [[28, 1], [55, 1], [120, 2]] as const)
  test(`a ${ancho} columnas se acomoda en ${columnas}`, async ($, on) => {
    motor(on)
    await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
    const p = await $.ui.mount(panel(ancho))
    expect((await p.find({ key: 'cuerpo' })) !== undefined).toBe(columnas === 2)
    // La escena no fija su ancho: es lo que la deja llegar de borde a borde.
    expect(await p.find({ key: 'clawd' })).toBeDefined()
    const escena = await p.find({ type: 'Svg' })
    expect(escena).toBeDefined()
    expect((escena as unknown as { props: { width?: number } }).props.width).toBeUndefined()
    expect(await p.find({ key: 'f-hooks/panel.tsx' })).toBeDefined()

    await p.press({ key: 't-arch' })
    expect(await p.find({ key: 'f-hooks/panel.tsx' })).toBeUndefined()
  })

test('se puede volver a las animaciones viejas, y en el celular va como imagen', async ($, on) => {
  motor(on)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const p = await $.ui.mount(panel(55))
  await p.select({ key: 'estilo', value: 'clasico' })
  expect(await p.find({ key: 'clawd' })).toBeUndefined()

  const celular = await $.ui.mount({ ...panel(40), surface: 'mobile' } as never)
  expect(await celular.find({ type: 'Svg' })).toBeDefined()
  expect(await celular.find({ key: 'clawd' })).toBeUndefined()
})

test('todas las animaciones entran en su lugar, y su SVG en lo que acepta la app', () => {
  expect(NOMBRES.length).toBe(47)
  const vestido = { hat: 'wizard', clothes: 'suit', accessory: 'scarf' }
  for (const id of NOMBRES) {
    for (let t = 0; t < duraDe(id); t += 1.5)
      for (const con of [{}, { look: vestido, computer: 3 }, { into: 0.4, baja: 20 }])
        for (const [x, y, w, h] of cuadro(id, t, con)) if (![x, y, w, h].every(Number.isFinite) || y < 0 || y + h > 48 || w <= 0 || h <= 0) throw new Error(`${id} en ${t}: ${[x, y, w, h].join(' ')}`)
    // Con el fondo, que pesa hasta 40.000, tiene que quedar por debajo de 131.072.
    expect(svgDe(id, 'neon', { look: vestido }).length < 90_000).toBe(true)
  }
})

test('los chistes empiezan y terminan con él parado solo, para que el bucle no salte', () => {
  const solo = JSON.stringify(cuadro('idle-breathe', 0))
  for (const id of Object.keys(GAGS))
    for (let t = 0; t < duraDe(id); t += 1) for (const [x, , w] of cuadro(id, t)) if (x < 0 || x + w > 96) throw new Error(`${id} se sale del cuadro en ${t}: ${x} + ${w}`)
  for (const id of Object.keys(GAGS)) expect(JSON.stringify(cuadro(id, 0))).toBe(solo)
})
