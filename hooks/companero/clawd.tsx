import type { ClientModule } from 'claude-code'

import type { Doing, Everyone } from '../../types'
import { greet, isGreeting, press, step, typing } from './clicks'
import { begin, betweenOf, dropOf, FRAME_MS, FRAMES_PER_TICK, hear, idleOf, isMoving, move, putsOffArriving, stillOf, tick, timekeeper, timeOf } from './motion'
import type { Live } from './motion'
import { deliver } from './post'
import { frame, HEIGHT, HELPER_WIDTH, JUMP, PER_COLUMN, PER_ROW, WIDTH } from './scenes'
import type { Part } from './scenes'
import { tenir } from './tintes'
import { everyoneFrom } from './wardrobe'

type Props = Doing & { room: number; everyone?: Everyone; arrives?: number; tema?: string }

const draw = (live: Live, room: number, isStill: boolean): Part[] => {
  const shown = isStill && live.shown !== undefined ? { act: live.shown.act, t: 18 } : live.shown
  const helpers = isStill ? live.helpers.map(helper => ({ ...helper, age: 60, isBlinking: false, ...(helper.leaving !== undefined && { leaving: helper.cut === undefined ? JUMP : 3 }) })) : typing(live)
  greet(live, isStill)
  const between = isStill ? stillOf(live) : betweenOf(live)

  return frame(live.scene, isStill ? 18 : timeOf(live), live.computer, shown, { helpers, room }, dropOf(live), isStill ? undefined : idleOf(live), !isStill && live.lids.shut > 0, between)
}

/** Each drawn Clawd's own progress, kept beside its surface because a surface's state is read-only. */
const lives = new WeakMap<object, { live: Live; room: number }>()

/** What was last drawn, and for how many helpers there was room then. */
type Drawn = { parts: Part[]; room: number }

const Clawd: ClientModule<Props, Drawn> = ({ room, everyone: kept, arrives, tema = 'neon', ...doing }, surface) => {
  const { Box } = surface.elements
  const everyone = everyoneFrom(kept)
  let mine = lives.get(surface)

  if (mine === undefined) {
    const fresh = { live: begin(doing, everyone, arrives), room }
    const { live } = fresh
    mine = fresh
    lives.set(surface, fresh)
    let drawn = ''
    let frames = 0
    const isOnTime = timekeeper(performance.now())
    surface.every(FRAME_MS, () => {
      const isLate = !isOnTime(performance.now())
      if (isLate && putsOffArriving(live)) return
      frames = (frames + 1) % FRAMES_PER_TICK
      const isStill = surface.isMotionReduced
      // He only passes the time while there is someone to see it, and motion is welcome.
      if (frames === 0) tick(live, surface.isWindowFocused && !isStill)
      deliver(live, fresh.room, isStill)
      move(live, fresh.room, isStill)
      step(live, isStill)
      if (isLate) return
      // Between ticks there is only something new to draw while someone is on the move.
      if (frames !== 0 && !isMoving(live) && !isGreeting(live)) return
      const parts = draw(live, fresh.room, isStill)
      const key = JSON.stringify(parts)

      if (key !== drawn) {
        drawn = key
        surface.setState({ parts, room: fresh.room })
      }
    })
    surface.onPointer(event => press(live, fresh.room, event, () => draw(live, fresh.room, surface.isMotionReduced), () => surface.post({ wardrobe: true })))
  } else {
    mine.live.wants = everyone
    hear(mine.live, doing)
  }

  // A resize moves his own left edge, so what was drawn for the old width is no use.
  const parts = surface.state?.room === room ? surface.state.parts : draw(mine.live, room, surface.isMotionReduced)
  mine.room = room
  const width = WIDTH + room * HELPER_WIDTH

  return (
    <Box width={width / PER_COLUMN} height={HEIGHT / PER_ROW}>
      {parts.map(([x, y, across, down, color]) => (
        <Box
          position="absolute"
          left={x / PER_COLUMN}
          top={y / PER_ROW}
          width={across / PER_COLUMN}
          height={down / PER_ROW}
          backgroundColor={tenir(tema, color)}
        />
      ))}
    </Box>
  )
}

export default Clawd
