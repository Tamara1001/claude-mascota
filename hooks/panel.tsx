// El panel lateral. Está hecho con cajas y texto de la app, no con imágenes: se acomoda solo al ancho que tenga,
// y a partir de cierto ancho pasa a dos columnas.

import type { Look } from '../types'

export type Tema = {
  name: string
  bg: string
  card: string
  edge: string
  title: string
  num: string
  bar1: string
  bar2: string
  text: string
  sub: string
  muted: string
  accent: string
  danger: string
  warning: string
  success: string
  pro: string
}
export type Uso = {
  ctx: { percent: number; tokens: number; window: number } | null
  limits: { label: string; percent: number }[]
  cacheLeftMs: number | null
  cacheTtlMs: number
}
type Opcion = { value: string; label: string }
export type Datos = {
  columnas: number
  esWidget: boolean
  esDesktop: boolean
  tema: Tema
  heroe: string
  /** Alto de la escena, en filas. */
  filas: number
  /** El Clawd en vivo, si se puede; si no, ya viene dibujado en `heroe`. */
  clawd: { id: string; computer: number; look: Look; tema: string; escala: number; piso: { base: string; borde: string } | null } | null
  estado: string
  punto: 'quieto' | 'activo' | 'listo' | 'error'
  proyecto: string
  rama: string
  mensajes: number
  acciones: number
  tiempo: string
  racha: { streak: number; total: number }
  uso: Uso
  archivos: string[]
  cambios: Record<string, { add: number; del: number }>
  recientes: string[]
  herramientas: [string, number][]
  plegadas: Record<string, boolean>
  ediciones: number
  comandos: { c: string; l: string }[]
  armado: string
  hayCompanero: boolean
  enPausa: boolean
  escenas: Opcion[]
  escena: string
  temas: Opcion[]
  estilos: Opcion[]
  estilo: string
}
export type Al = {
  plegar: (id: string) => void
  repasar: () => void
  archivos: () => void
  agentes: () => void
  sorpresa: () => void
  dormir: () => void
  ropero: () => void
  companero: () => void
  comando: (c: string) => void
  escena: (v: string) => void
  tema: (v: string) => void
  estilo: (v: string) => void
  pausa: () => void
}

/** Desde cuántas columnas entra cada disposición. */
const ANGOSTO = 38
const ANCHO = 84
/** Cuántas filas ocupa la escena y cuánto se agranda a Clawd: de a medios, para que sus píxeles queden parejos. */
export const medidas = (columnas: number, esWidget: boolean): { filas: number; escala: number } =>
  esWidget ? { filas: 7, escala: 1 } : columnas < ANGOSTO ? { filas: 9, escala: 1.5 } : columnas < ANCHO ? { filas: 11, escala: 2 } : { filas: 13, escala: 2.5 }

const fmtTok = (n: number): string =>
  n >= 1_000_000 ? `${+(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : `${n}`
const reloj = (ms: number): string => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
const plural = (n: number, uno: string, varios: string): string => (n === 1 ? uno : varios)
/** "mcp__obrero__generar" -> "generar". */
const nombreCorto = (t: string): string => /^mcp__.+?__(.+)$/.exec(t)?.[1] ?? t

const TIPOS: Record<string, string> = {
  t: 'Mensajes',
  e: 'Ediciones',
  r: 'Comandos',
  s: 'Lecturas',
  a: 'Agentes',
  p: 'Plan',
  o: 'Otros',
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const dibujarPanel = (elementos: any, d: Datos, al: Al) => {
  const { Box, Text, Svg, Button, Select, Client } = elementos
  const T = d.tema
  const esAngosto = d.columnas < ANGOSTO
  const esAncho = d.columnas >= ANCHO
  const colorDe: Record<string, string> = { t: T.accent, e: T.pro, r: T.success, s: T.bar1, a: T.warning, p: T.sub, o: T.muted }
  const tono = (p: number): string => (p >= 80 ? T.danger : p >= 50 ? T.warning : T.bar1)

  /** Barra de bloques, como la vida de un videojuego. Cada bloque crece por igual hasta llenar el ancho. */
  const bloques = (id: string, parte: number, color: string, cuantos: number) => {
    const llenos = parte <= 0 ? 0 : Math.max(1, Math.round(Math.min(1, parte) * cuantos))
    return (
      <Box key={id} flexDirection="row" columnGap="xs" width="100%">
        {Array.from({ length: cuantos }, (_, i) => (
          <Box key={`${id}-${i}`} flexGrow={1} width={0} height={0.5} backgroundColor={i < llenos ? color : T.edge} />
        ))}
      </Box>
    )
  }

  const seccion = (id: string, titulo: string, nota: string, cuerpo: unknown) => {
    const abierta = d.plegadas[id] !== true
    return (
      <Box key={`s-${id}`} flexDirection="column" rowGap="sm" width="100%">
        <Box key={`h-${id}`} flexDirection="row" justifyContent="space-between" alignItems="center">
          <Button key={`t-${id}`} plain label={`${titulo}: ${abierta ? 'plegar' : 'desplegar'}`} onPress={() => al.plegar(id)}>
            <Box flexDirection="row" columnGap="sm" alignItems="center">
              <Text color={T.accent}>{abierta ? '▾' : '▸'}</Text>
              <Text weight="semibold" color={T.title}>
                {titulo}
              </Text>
            </Box>
          </Button>
          {nota !== '' && (
            <Text size="footnote" color={T.muted} tabular>
              {nota}
            </Text>
          )}
        </Box>
        {abierta && cuerpo}
      </Box>
    )
  }
  const vacio = (t: string) => (
    <Text size="footnote" color={T.muted}>
      {t}
    </Text>
  )

  // ---- Encabezado ----

  const punto = { quieto: T.muted, activo: T.warning, listo: T.success, error: T.danger }[d.punto]
  const dato = (id: string, n: string, que: string) => (
    <Text key={id} size="footnote" color={T.muted} tabular>
      <Text color={T.text} weight="semibold">
        {n}
      </Text>
      {` ${que}`}
    </Text>
  )
  const encabezado = (
    <Box key="estado" flexDirection="column" rowGap="xs" width="100%">
      <Box flexDirection="row" columnGap="sm" alignItems="center">
        <Box width={1} height={0.5} flexShrink={0} backgroundColor={punto} />
        <Text size={esAngosto ? 'body' : 'heading'} weight="semibold" color={T.text} maxLines={2}>
          {d.estado}
        </Text>
      </Box>
      {d.proyecto !== '' && (
        <Text size="footnote" color={T.sub} wrap="truncate-end">
          {d.rama === '' ? d.proyecto : `${d.proyecto} en ${d.rama}`}
        </Text>
      )}
      {!d.esWidget && (
        <Box flexDirection="row" flexWrap="wrap" columnGap="md" rowGap="xs">
          {dato('n-msj', `${d.mensajes}`, plural(d.mensajes, 'mensaje', 'mensajes'))}
          {dato('n-acc', `${d.acciones}`, plural(d.acciones, 'acción', 'acciones'))}
          {dato('n-min', d.tiempo, 'activo')}
          {d.racha.streak > 1 && dato('n-dias', `${d.racha.streak}`, 'días seguidos')}
        </Box>
      )}
    </Box>
  )
  // Sin `width`, la app lo estira hasta el borde. El alto va fijo para que el panel no salte al redibujar.
  const heroe = (
    <Box key="escena" flexDirection="column" width="100%" height={d.filas} overflow="hidden">
      <Svg key="hero" source={d.heroe} alt={d.estado} height={d.filas * 16} />
      {d.clawd !== null && (
        <Box position="absolute" left={0} right={0} top={0} height={d.filas}>
          <Client key="clawd" module="./companero/enpanel.tsx" width="100%" height={d.filas} props={d.clawd} />
        </Box>
      )}
    </Box>
  )

  if (d.esWidget)
    return (
      <Box flexDirection="column" backgroundColor={T.bg}>
        {heroe}
        <Box paddingX={1} paddingY="sm">
          {encabezado}
        </Box>
      </Box>
    )

  // ---- Uso ----

  const N = esAngosto ? 12 : 20
  const medidor = (id: string, titulo: string, valor: string, parte: number, color: string, nota = '') => (
    <Box key={id} flexDirection="column" rowGap="xs" width="100%">
      <Box flexDirection="row" justifyContent="space-between" columnGap="sm">
        <Text size="footnote" color={T.sub}>
          {titulo}
        </Text>
        <Text size="footnote" weight="semibold" color={color} tabular>
          {valor}
        </Text>
      </Box>
      {bloques(`b-${id}`, parte, color, N)}
      {nota !== '' && (
        <Text size="caption" color={T.muted} tabular>
          {nota}
        </Text>
      )}
    </Box>
  )
  const { ctx, limits, cacheLeftMs, cacheTtlMs } = d.uso
  const hayUso = ctx !== null || limits.length > 0 || cacheLeftMs !== null
  const uso = seccion(
    'uso',
    'Uso',
    '',
    hayUso ? (
      <Box flexDirection="column" rowGap="md">
        {ctx !== null &&
          medidor(
            'ctx',
            'Contexto',
            `${Math.round(ctx.percent)} %`,
            ctx.percent / 100,
            tono(ctx.percent),
            `${fmtTok(ctx.tokens)} de ${fmtTok(ctx.window)} tokens${ctx.percent >= 80 ? ', conviene compactar' : ''}`,
          )}
        {limits.map((l, i) => medidor(`lim${i}`, `Límite ${l.label}`, `${Math.round(l.percent)} %`, l.percent / 100, tono(l.percent)))}
        {cacheLeftMs !== null &&
          medidor(
            'cache',
            'Caché del prompt',
            cacheLeftMs <= 0 ? 'vencida' : reloj(cacheLeftMs),
            cacheLeftMs / cacheTtlMs,
            cacheLeftMs <= 0 ? T.muted : cacheLeftMs < 60_000 ? T.warning : T.success,
          )}
      </Box>
    ) : (
      vacio('Aparece después del primer turno.')
    ),
  )

  // ---- Actividad: un carril por tipo, lo más nuevo a la derecha ----

  const largo = esAngosto ? 24 : 40
  const ultimas = d.recientes.slice(-largo)
  const tramos = (tipo: string): { n: number; si: boolean }[] => {
    const celdas = [...Array.from({ length: largo - ultimas.length }, () => false), ...ultimas.map(c => c === tipo)]
    const out: { n: number; si: boolean }[] = []
    for (const si of celdas) {
      const last = out[out.length - 1]
      if (last !== undefined && last.si === si) last.n++
      else out.push({ n: 1, si })
    }
    return out
  }
  const carriles = Object.keys(TIPOS).filter(c => ultimas.includes(c))
  const actividad = seccion(
    'act',
    'Actividad',
    ultimas.length > 0 ? `últimas ${ultimas.length}` : '',
    carriles.length === 0 ? (
      vacio('Sin actividad todavía.')
    ) : (
      <Box flexDirection="column" rowGap="xs">
        {carriles.map(c => (
          <Box key={`c-${c}`} flexDirection="row" alignItems="center" columnGap="sm">
            <Box width={9} flexShrink={0}>
              <Text size="caption" color={T.sub}>
                {TIPOS[c]}
              </Text>
            </Box>
            <Box flexDirection="row" flexGrow={1} width={0} height={0.6} backgroundColor={T.card}>
              {tramos(c).map((s, i) => (
                <Box key={`c-${c}-${i}`} flexGrow={s.n} width={0} height={0.6} backgroundColor={s.si ? colorDe[c] : undefined} />
              ))}
            </Box>
            <Box width={3} flexShrink={0} justifyContent="flex-end">
              <Text size="caption" color={T.muted} tabular>
                {`${ultimas.filter(v => v === c).length}`}
              </Text>
            </Box>
          </Box>
        ))}
      </Box>
    ),
  )

  const mayor = Math.max(1, ...d.herramientas.map(h => h[1]))
  const herramientas =
    d.herramientas.length > 0 &&
    seccion(
      'her',
      'Herramientas',
      '',
      <Box flexDirection="column" rowGap="xs">
        {d.herramientas.map(([nombre, n]) => (
          <Box key={`her-${nombre}`} flexDirection="row" alignItems="center" columnGap="sm">
            <Box width="38%" flexShrink={0}>
              <Text size="footnote" color={T.text} wrap="truncate-end">
                {nombreCorto(nombre)}
              </Text>
            </Box>
            <Box flexDirection="row" flexGrow={1} width={0}>
              <Box width={`${Math.max(3, Math.round((n / mayor) * 100))}%`} height={0.5} backgroundColor={T.bar1} />
            </Box>
            <Box width={4} flexShrink={0} justifyContent="flex-end">
              <Text size="footnote" color={T.num} weight="semibold" tabular>
                {`${n}`}
              </Text>
            </Box>
          </Box>
        ))}
      </Box>,
    )

  // ---- Archivos ----

  const tope = esAncho ? 10 : 6
  const archivos = seccion(
    'arch',
    'Archivos editados',
    d.archivos.length > 0 ? `${d.archivos.length}` : '',
    d.archivos.length === 0 ? (
      vacio('Todavía no se editó ninguno.')
    ) : (
      <Box flexDirection="column" rowGap="sm">
        {d.archivos.slice(0, tope).map(f => {
          const partes = f.split(/[\\/]/)
          const base = partes.pop() ?? f
          const carpeta = partes.pop() ?? ''
          const c = d.cambios[base]
          return (
            <Box key={`f-${f}`} flexDirection="row" columnGap="sm" justifyContent="space-between">
              <Box flexDirection={esAngosto ? 'column' : 'row'} columnGap="sm" flexGrow={1} flexShrink={1} width={0} alignItems={esAngosto ? 'stretch' : 'center'}>
                <Text size="footnote" weight="medium" color={T.text} wrap="truncate-end">
                  {base}
                </Text>
                {carpeta !== '' && (
                  <Text size="caption" color={T.muted} wrap="truncate-end">
                    {carpeta}
                  </Text>
                )}
              </Box>
              {c !== undefined && (
                <Box flexDirection="row" columnGap="xs" flexShrink={0}>
                  {c.add > 0 && <Text size="footnote" color={T.success} tabular>{`+${c.add}`}</Text>}
                  {c.del > 0 && <Text size="footnote" color={T.danger} tabular>{`−${c.del}`}</Text>}
                </Box>
              )}
            </Box>
          )
        })}
        {d.archivos.length > tope && vacio(`y ${d.archivos.length - tope} más`)}
      </Box>
    ),
  )

  // ---- Acciones ----

  const grupo = (id: string, titulo: string, botones: unknown) => (
    <Box key={id} flexDirection="column" rowGap="xs">
      <Text size="caption" color={T.muted}>
        {titulo}
      </Text>
      <Box flexDirection="row" flexWrap="wrap" columnGap="xs" rowGap="xs">
        {botones}
      </Box>
    </Box>
  )
  const acciones = seccion(
    'acc',
    'Acciones',
    '',
    <Box key="acc-body" flexDirection="column" rowGap="md">
      {d.ediciones > 0 && (
        <Box flexDirection="row">
          <Button key="replay" variant="primary" label={`Repasar ${d.ediciones} ${plural(d.ediciones, 'edición', 'ediciones')}`} onPress={al.repasar} />
        </Box>
      )}
      {grupo('g-clawd', 'Clawd', [
        d.esDesktop && <Button key="ropero" label="Ropero" onPress={al.ropero} />,
        d.esDesktop && <Button key="companero" label={d.hayCompanero ? 'Ocultar del chat' : 'Mostrar en el chat'} onPress={al.companero} />,
        <Button key="gag" label="Sorpresa" onPress={al.sorpresa} />,
        <Button key="sleep" label="Dormir" onPress={al.dormir} />,
      ])}
      {grupo('g-abrir', 'Abrir', [
        <Button key="files" label="Archivos" onPress={al.archivos} />,
        <Button key="agents" label="Agentes" onPress={al.agentes} />,
      ])}
      {d.comandos.length > 0 &&
        grupo(
          'g-cmd',
          'Comandos',
          d.comandos.map(x => (
            <Button key={`cmd-${x.c}`} label={d.armado === x.c ? '¿Seguro?' : x.l} onPress={() => al.comando(x.c)} />
          )),
        )}
    </Box>,
  )
  const ajustes = seccion(
    'aju',
    'Ajustes',
    '',
    <Box key="controls" flexDirection="row" flexWrap="wrap" columnGap="sm" rowGap="sm" alignItems="center">
      <Select key="scene" label="Escena" options={d.escenas} value={d.escena} onSelect={al.escena} />
      <Select key="theme" label="Tema" options={d.temas} value={T.name} onSelect={al.tema} />
      <Select key="estilo" label="Mascota" options={d.estilos} value={d.estilo} onSelect={al.estilo} />
      <Button key="pause" label={d.enPausa ? 'Seguir' : 'Pausar'} onPress={al.pausa} />
    </Box>,
  )

  const columna = (id: string, partes: unknown[]) => (
    <Box key={id} flexDirection="column" rowGap="xl" flexGrow={1} width={esAncho ? 0 : '100%'}>
      {partes}
    </Box>
  )
  return (
    <Box flexDirection="column" width="100%" minHeight="100%" backgroundColor={T.bg}>
      {heroe}
      <Box flexDirection="column" rowGap="xl" paddingX={esAngosto ? 1 : 2} paddingTop="md" paddingBottom="xl" width="100%">
        {encabezado}
        {esAncho ? (
          <Box key="cuerpo" flexDirection="row" columnGap={4} alignItems="flex-start" width="100%">
            {columna('izq', [uso, archivos, ajustes])}
            {columna('der', [actividad, herramientas, acciones])}
          </Box>
        ) : (
          columna('una', [uso, actividad, archivos, herramientas, acciones, ajustes])
        )}
      </Box>
    </Box>
  )
}
