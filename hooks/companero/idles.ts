import { BLUE, body, CLAY, dressed, ease, edge, eyes, GOLD, GRAY, GREEN, HAND, hand, INK, legs, LINE, paint, PALE, PAPER, pick, r, RED, stub, times, within } from './pixels'
import type { Look } from './pixels'

/**
 * Small ways to pass the time. Each is a few quiet seconds, close to him and no taller than his thoughts, and starts and
 * ends with him just standing there. When something comes up, `paint.into` falls from 1 to 0 and he puts it away.
 */
export type Pastime = { name: string; lasts: number; draw: (t: number) => void }

const PINK = '#ee8fb4'

/** Up over the first moments of a pastime, back down over its last. */
export const during = (t: number, from: number, to: number, soft = 4): number => ease(t, from, from + soft) - ease(t, to - soft, to)
const wave = (t: number, period: number): number => Math.sin((t / period) * Math.PI * 2)
export const isIn = (t: number, from: number, to: number): boolean => t >= from && t < to

type Pose = {
  look?: Look | 'none'
  /** Where he is looking, in pixels off straight ahead. */
  ex?: number
  ey?: number
  /** How high each arm is raised. */
  left?: number
  right?: number
  /** How much he gives, or, below zero, stretches. */
  squash?: number
  /** How far his body leans off his feet, and how far all of him has moved. */
  lean?: number
  dx?: number
  /** How far each foot is off the ground. */
  feet?: readonly [number, number, number, number]
  /** How far his mouth is open, and where the top of it is, if nothing is in its way there. */
  mouth?: readonly [size: number, y: number]
}
export const him = ({ look = 'open', ex = 0, ey = 0, left = 0, right = 0, squash = 0, lean = 0, dx = 0, feet = [0, 0, 0, 0], mouth }: Pose = {}): void => {
  const { into } = paint
  const at = (dx + lean) * into
  const give = Math.round(squash * into)
  ;([2, 6, 16, 20] as const).forEach((q, i) => r(12 + dx * into + q, 43, 2, 5 - Math.round((feet[i] ?? 0) * into), CLAY))
  stub(8 + at, 36 - left * into + give)
  stub(35 + at, 36 - right * into + give, true)
  body(12 + at, 28 + give, 16 - give)
  // It is under whatever is on his face.
  if (mouth !== undefined && dressed.isCovered !== true) {
    const [size, y] = mouth
    r(24 - size / 2, dressed.mouth === undefined ? y : 28 + give + dressed.mouth - size, size, size, INK)
  }
  if (look !== 'none') eyes(16 + at + ex * into, 32 + give + ey * into, into < 0.5 ? 'open' : look, 14)
}
/** Something he has with him, which goes down behind the message box as he puts it away, or off over the top. */
export const thing = (draw: () => void, away = 24): void => {
  const { drop } = paint
  paint.drop += away * (1 - paint.into)
  draw()
  paint.drop = drop
}
export const mug = (x: number, y: number, t: number): void => {
  times(2, i => {
    const u = (t + i * 8) % 16
    // No steam before there is a mug to see.
    if (u < 13 && y < 44) r(x + 1 + i * 2, y - 2 - u / 4, 1, 1, LINE)
  })
  const [left, top] = [Math.round(x), Math.round(y)]
  edge(left, top, 5, 5)
  edge(left + 5, top + 1, 1, 3)
  r(x, y, 5, 5, PAPER)
  r(x, y + 2, 5, 1, RED)
  r(x + 5, y + 1, 1, 3, PAPER)
}
/** Only its head, as it comes and goes. */
const note = (x: number, y: number, isWhole: boolean): void => {
  r(x, y + 4, 3, 2, LINE)
  if (!isWhole) return
  r(x + 2, y, 1, 5, LINE)
  r(x + 3, y, 2, 1, LINE)
}

export const IDLES: readonly Pastime[] = [
  { name: 'Looks around', lasts: 36, draw: t => him({ ex: isIn(t, 3, 13) ? -3 : isIn(t, 17, 30) ? 3 : 0, look: isIn(t, 14, 16) ? 'shut' : 'open' }) },
  { name: 'Looks at the message box', lasts: 30, draw: t => him({ ey: 3 * during(t, 2, 26), look: isIn(t, 13, 15) ? 'shut' : 'open' }) },
  {
    name: 'Yawns',
    lasts: 34,
    draw: t => {
      const open = during(t, 4, 26, 7)
      him({ look: open > 0.25 ? 'shut' : 'open', squash: -1.6 * open, left: 2 * open, right: 2 * open, mouth: [Math.round(open * paint.into * 5), 37 - open * 1.5] })
    },
  },
  {
    name: 'Stretches',
    lasts: 36,
    draw: t => {
      const up = during(t, 3, 30, 8)
      him({ look: up > 0.4 ? 'shut' : 'open', squash: -2.6 * up, left: 9 * up, right: 9 * up, lean: isIn(t, 13, 21) ? wave(t - 13, 8) : 0 })
    },
  },
  { name: 'Taps his foot', lasts: 40, draw: t => him({ feet: [0, 0, 0, isIn(t, 4, 36) && Math.floor(t / 2) % 2 === 1 ? 2 : 0], ex: isIn(t, 12, 28) ? 2 : 0 }) },
  { name: 'Sways', lasts: 48, draw: t => him({ lean: 2 * wave(t, 24), look: isIn(t, 6, 42) ? 'shut' : 'open' }) },
  {
    name: 'Hums a tune',
    lasts: 56,
    draw: t => {
      him({ look: isIn(t, 5, 50) ? 'shut' : 'open', squash: isIn(t, 4, 50) ? Math.max(0, wave(t, 6)) : 0 })
      ;[6, 20, 34].forEach((from, i) => {
        const u = t - from
        if (u > 0 && u < 20 && paint.into > 0.5) note(41 + i * 3 + wave(u, 12), 30 - u * 0.65, u > 1.5 && u < 18.5 && paint.into === 1)
      })
    },
  },
  { name: 'Waves', lasts: 30, draw: t => him({ look: isIn(t, 4, 26) ? 'happy' : 'open', right: 7 * during(t, 2, 27) + (isIn(t, 6, 23) ? 2 * wave(t, 5) : 0) }) },
  {
    name: 'Has a coffee',
    lasts: 80,
    draw: t => {
      const has = during(t, 0, 78, 5)
      const sip = during(t, 18, 34, 6) + during(t, 50, 64, 6)
      him({ look: sip > 0.7 ? 'shut' : 'open', right: sip - has })
      const x = 38 - sip * 14
      const y = 48 - has * 13 - sip
      thing(() => {
        mug(x, y, t)
        hand(x + 5, y + 1)
      })
    },
  },
  {
    name: 'Reads a little book',
    lasts: 100,
    draw: t => {
      const y = 49 - 9 * during(t, 0, 98, 6)
      him({ ey: isIn(t, 2, 96) ? 1 : 0, ex: isIn(t, 2, 96) ? Math.round(wave(t, 26) * 2) : 0 })
      thing(() => {
        r(15, y - 1, 18, 9, RED)
        r(16, y - 1, 7.6, 8, PAPER)
        r(25, y - 1, 8, 8, PAPER)
        times(3, i => {
          r(17, y + 1 + i * 2, 5, 1, LINE)
          r(26, y + 1 + i * 2, pick([5, 4, 5], i), 1, LINE)
        })
        // A page turns, twice.
        ;[34, 68].forEach(from => {
          const u = ease(t, from, from + 7)
          if (u > 0 && u < 1) r(24 + Math.min(0, 8 - u * 16), y - 2, Math.abs(8 - u * 16), 9, PALE)
        })
        hand(12, y + 2)
        hand(32, y + 2)
      })
    },
  },
  {
    name: 'Meets a butterfly',
    lasts: 100,
    draw: t => {
      const come = ease(t, 0, 34)
      const go = ease(t, 66, 98)
      // It comes in over the top, rests on his head or his hat, and goes out over the top again.
      const flutter = 2 * (1 - during(t, 30, 70))
      const tall = dressed.hat?.over(9, 14) ?? 0
      const x = 66 - come * 43 - go * 26 + wave(t, 13) * flutter
      const y = -7 + come * (31 - tall) - go * (33 - tall) + wave(t, 9) * flutter
      const isResting = come >= 1 && go <= 0 && paint.into === 1
      him({ ex: isIn(t, 1, 97) && x > 34 ? 3 : 0, ey: isIn(t, 1, 97) ? -2 : 0, look: isIn(t, 46, 60) ? 'happy' : 'open' })
      const wing = Math.floor((t + 9 * (1 - paint.into)) / (isResting ? 6 : 1.5)) % 2 === 0 ? 2 : 1
      thing(() => {
        r(x - wing, y, wing, 3, BLUE)
        r(x + 1, y, wing, 3, BLUE)
        r(x, y, 1, 4, PALE)
      }, -30)
    },
  },
  {
    name: 'Sits down for a bit',
    lasts: 96,
    draw: t => {
      const down = Math.round(4 * during(t, 2, 92, 7) * paint.into)
      if (down === 0) return him()
      // His body comes down over his legs, and then his toes poke out.
      legs(12, 44)
      stub(8, 35 + down)
      stub(35, 35 + down, true)
      body(12, Math.min(31, 28 + down), down === 4 ? 17 : 16)
      if (down === 4) {
        r(14, 46, 5, 2, HAND)
        r(29, 46, 5, 2, HAND)
      }
      eyes(16 + (isIn(t, 30, 50) ? -2 : isIn(t, 58, 74) ? 2 : 0) * paint.into, Math.min(35, 32 + down), 'open', 14)
    },
  },
  {
    name: 'Goes for a little stroll',
    lasts: 84,
    draw: t => {
      const dx = -12 * ease(t, 2, 28) + 12 * ease(t, 48, 74)
      const isWalking = isIn(t, 3, 27) || isIn(t, 49, 73)
      // Called away, he hurries back.
      const step = paint.into < 1 && dx !== 0 ? Math.floor(paint.into * 8) % 2 : isWalking ? Math.floor(t / 2) % 2 : -1
      const up = (side: number): number => (step === side ? 2 : 0)
      him({ dx, ex: isIn(t, 1, 30) ? -3 : isIn(t, 46, 75) ? 3 : 0, feet: [up(0), up(1), up(0), up(1)] })
    },
  },
  {
    name: 'Sneezes',
    lasts: 40,
    draw: t => {
      const breath = ease(t, 3, 17) - ease(t, 17.5, 18.5)
      const burst = ease(t, 17.5, 18.5) - ease(t, 19, 23)
      him({ look: isIn(t, 7, 23) || isIn(t, 28, 30) ? 'shut' : 'open', squash: -1.6 * breath + 3 * burst, lean: -2 * breath + 2 * burst })
      if (isIn(t, 18, 27) && paint.into > 0.5 && dressed.isSealed !== true) times(4, i => r(40 + (t - 18) * (1 + i * 0.35), 36 + (i - 1.5) * (t - 17) * 0.4, 1, 1, PALE))
    },
  },
  {
    name: 'Balances on one side',
    lasts: 56,
    draw: t => {
      const up = during(t, 3, 52, 6)
      him({ feet: [3 * up, 3 * up, 0, 0], lean: 2 * up + during(t, 9, 46) * wave(t - 11, 11), left: 3 * up + up * wave(t, 11), right: 3 * up - up * wave(t, 11), ey: up > 0.5 ? 1 : 0 })
    },
  },
  {
    name: 'Bounces a ball',
    lasts: 72,
    draw: t => {
      const p = (t % 9) / 9
      const has = during(t, 0, 72, 4)
      const y = 45 - 13 * 4 * p * (1 - p) * has
      const isAt = isIn(t, 1, 71)
      him({ ex: isAt ? 3 : 0, ey: isAt && y > 38 ? 2 : 0, right: (isIn(p, 0.3, 0.7) ? 1 : -2) * has })
      // It pops up from behind the message box, rolls to him, and goes back the same way.
      thing(() => {
        const at = 3.5 * (1 - during(t, 0, 72, 2))
        r(42 + 14 * (1 - has), y + at, 3, 3, RED)
        r(42 + 14 * (1 - has), y + at, 1, 1, PINK)
      })
    },
  },
  {
    name: 'Watches a sprout grow',
    lasts: 110,
    draw: t => {
      const tall = Math.round(9 * ease(t, 6, 60) * (1 - ease(t, 98, 109)) * paint.into)
      const isAt = isIn(t, 2, 108)
      him({ ex: isAt ? 3 : 0, ey: isIn(t, 10, 60) ? 2 : isAt ? 1 : 0, look: isIn(t, 66, 90) ? 'happy' : 'open' })
      r(46, 48 - tall, 1, tall, GREEN)
      if (tall > 3) r(47, 48 - tall + 2, 2, 1, GREEN)
      if (tall > 5) r(44, 48 - tall + 4, 2, 1, GREEN)
      if (tall > 7) {
        r(45, 47 - tall, 3, 3, GOLD)
        r(46, 48 - tall, 1, 1, HAND)
      }
    },
  },
  {
    name: 'Listens to music',
    lasts: 84,
    draw: t => {
      const on = during(t, 0, 83, 8) * paint.into
      const nod = isIn(t, 9, 74) ? Math.max(0, wave(t - 9, 7)) * 1.4 : 0
      const y = 27 + Math.round(nod * paint.into) + 23 * (1 - on)
      const headphones = (): void => {
        r(12, y - 1, 24, 2, GRAY)
        r(10, y, 2, 4, GRAY)
        r(36, y, 2, 4, GRAY)
        r(9, y + 3, 4, 6, PALE)
        r(35, y + 3, 4, 6, PALE)
      }
      // With something on his ears he only nods along.
      const { hat } = dressed
      const has = hat?.isOnEars !== true
      // They come up behind him and go down there again, so they never just appear on his head.
      if (has && on < 1) headphones()
      him({ look: isIn(t, 7, 77) ? 'shut' : 'open', squash: nod, feet: [0, 0, 0, nod > 0.7 ? 1 : 0] })
      if (!has || on < 1) return
      headphones()
      // They go under a hat.
      hat?.draw(hat.x, hat.y)
      dressed.over?.()
    },
  },
  {
    name: 'Catches a leaf on his head',
    lasts: 84,
    draw: t => {
      const fall = Math.min(1, t / 36)
      // Called away, he lets it slip off, wherever it had got to.
      const slip = Math.max(ease(t, 58, 72), 1 - paint.into)
      const isDown = fall >= 1
      // On a hat it lies higher, and slips off on the other side, where there may be less of it.
      const tall = dressed.hat?.over(11, 15) ?? 0
      const side = dressed.hat === undefined ? 1 : -1
      him({ ey: isIn(t, 1, 34) ? -2 : 0, ex: t < 34 ? Math.round(wave(t, 18) * 2) : isIn(t, 58, 80) ? 3 * side : 0, lean: isIn(t, 52, 60) ? wave(t, 4) : 0, look: isIn(t, 37, 40) ? 'shut' : 'open' })
      const x = 23 + slip * (side > 0 ? 18 : -20) + (isDown ? 0 : wave(t, 18) * 6 * (1 - slip))
      const high = -3 + fall * (29 - tall)
      const y = high + slip * slip * (46 - high) + 4 * Math.max(ease(t, 74, 82), ease(slip, 0.9, 1) * (paint.into < 1 ? 1 : 0))
      r(x, y, 4, 2, GOLD)
      r(x + 1, y - 1, 2, 1, GOLD)
    },
  },
  {
    name: 'Hides, then peeks',
    lasts: 60,
    draw: t => {
      // Right down out of sight, then up just far enough to see over the edge.
      const tall = dressed.hat?.tall ?? 0
      const under = ((19 + tall) * during(t, 2, 56, 6) - (9 + tall) * during(t, 14, 46, 6)) * paint.into
      paint.drop += under
      him({ ex: isIn(t, 18, 28) ? -3 : isIn(t, 31, 42) ? 3 : 0, look: isIn(t, 28, 31) ? 'shut' : 'open' })
      paint.drop -= under
    },
  },
  {
    name: 'Scratches his head',
    lasts: 36,
    draw: t => him({ right: 9 * during(t, 2, 32) + (isIn(t, 7, 27) ? 1.5 * wave(t, 3) : 0), ex: isIn(t, 5, 28) ? 2 : 0, ey: isIn(t, 5, 28) ? -2 : 0 }),
  },
  {
    name: 'Turns round',
    lasts: 60,
    draw: t => {
      // His eyes slide round one side, out of sight, and back from the other.
      const slide = (t < 8 ? ease(t, 2, 8) * 7 : t > 46 ? -7 * (1 - ease(t, 46, 53)) : 24) * paint.into
      paint.turned = Math.round(slide)
      him({ look: 'none', lean: isIn(t, 14, 40) ? wave(t, 13) : 0 })
      within(12, 0, 36, 48, () => dressed.face?.(16 + slide, 32, 14))
      paint.turned = 0
      const [from, to] = dressed.view ?? [0, 24]
      ;[16, 30].forEach(x => {
        const at = x + slide
        if (at >= 12 + Math.max(1, from) && at <= 10 + Math.min(23, to)) r(at, 32, 2, 4, INK)
      })
    },
  },
  {
    name: 'Blows a bubble',
    lasts: 60,
    draw: t => {
      const size = Math.round((1 + 8 * ease(t, 8, 40)) * paint.into)
      const isPopped = t >= 42
      const mouth = dressed.mouth === undefined ? 40 : 26 + dressed.mouth
      him({ ey: isIn(t, 14, 42) ? 1 : 0, look: isIn(t, 42, 46) || isIn(t, 50, 52) ? 'shut' : 'open' })
      if (dressed.isSealed === true) return
      if (isIn(t, 7, 42)) {
        r(24 - size / 2, mouth - size / 2, size, size, PINK)
        if (size > 4) r(24 - size / 2 + 1, mouth - size / 2 + 1, 1, 1, PAPER)
      } else if (isPopped && t < 47) times(4, i => r(23 + pick([-1, 1, -1, 1], i) * (t - 38), mouth - 1 + pick([-1, -1, 1, 1], i) * (t - 39) * 0.7, 1, 1, PINK))
    },
  },
  {
    name: 'Sweeps up',
    lasts: 80,
    draw: t => {
      const has = during(t, 0, 78, 6)
      const sweep = isIn(t, 10, 70) ? wave(t, 10) * 3 : 0
      const y = 48 - 21 * has
      const isAt = isIn(t, 2, 76)
      him({ ex: isAt ? 3 : 0, ey: isAt ? 2 : 0, right: has })
      thing(() => {
        r(42 + sweep * 0.4, y, 1, 16, HAND)
        r(40 + sweep, y + 16, 6, 2, GRAY)
        r(39 + sweep, y + 18, 8, 3, GOLD)
        hand(39 + sweep * 0.3, y + 8)
      })
      if (isIn(t, 10, 66) && paint.into > 0.5) times(3, i => r(50 + i * 3 + ((t + i * 5) % 10) * 0.6, 46 - ((t + i * 3) % 10) * 0.3, 1, 1, LINE))
    },
  },
]
