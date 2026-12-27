// Genera los SVG animados de Clawd fuera de la app, para mirarlos o usarlos en otro lado (un README, una web, un video).
//
//   deno run -A tools/generar.ts <carpeta de salida> [tema] [computadora 0-4]
//
// Deja un .svg por animación y un `index.html` con todas juntas. Las animaciones se escriben en
// hooks/companero/repertorio.ts; el tema es neon, violeta, bosque o cálido.
declare const Deno: { args: string[]; mkdir: (p: string, o: { recursive: boolean }) => Promise<void>; writeTextFile: (p: string, s: string) => Promise<void> }

const { NOMBRES, svgDe } = await import('../hooks/companero/actuaciones.ts')
const [salida, tema = 'neon', computadora = '0'] = Deno.args
if (salida === undefined) throw new Error('Falta la carpeta de salida')
await Deno.mkdir(salida, { recursive: true })
let hoja = '<!doctype html><meta charset="utf-8"><body style="margin:0;padding:16px;background:#0c1020;color:#bcc6e0;font:13px system-ui;display:flex;flex-wrap:wrap;gap:16px">'
for (const id of NOMBRES) {
  const svg = svgDe(id, tema, { computer: Number(computadora) })
  await Deno.writeTextFile(`${salida}/${id}.svg`, svg)
  hoja += `<figure style="margin:0"><img src="${id}.svg" width="288" height="144"><figcaption>${id} (${Math.round(svg.length / 1024)} KB)</figcaption></figure>`
}
await Deno.writeTextFile(`${salida}/index.html`, hoja)
