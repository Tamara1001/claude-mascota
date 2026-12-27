import { atom, read, update } from 'claude-code'
import type { EngineInterface, On } from 'claude-code'

import type { Act, Cut, Doing, Mail, OwnWork, ScreenAct, Shell, Stage } from '../../types'
import { actForTool, FOLLOWED, TO_SESSION } from './acts'
import { nextArrival } from './arrivals'
import { lookAfterReload, lookAgain, wornNow } from './closet'
import { LOOKS, nextLook, PAUSE_FOR } from './motion'
import { COMPUTERS, HEIGHT, HELPER_WIDTH, isScreenAct, MOST_HELPERS, PER_COLUMN, PER_ROW, WIDTH } from './scenes'
import { hangWardrobe, openWardrobe } from './window'

// Adaptado de busy-clawd (samyin999, MIT): ver LICENSE-busy-clawd. Sigue lo que hace Claude y se lo cuenta al compañero
// que está parado sobre el cuadro de mensaje. Los colores salen del tema elegido en el panel de la mascota.

const theme = atom({ plugin: 'mascota', key: 'theme' } as const, 'neon', { shape: 'm-3' })
/** Si el compañero está encendido. Se recuerda para todas las sesiones. */
const companero = atom({ plugin: 'mascota', key: 'companero' } as const, true)
const GUARDADO = 'companero'
export async function encender($: EngineInterface, isOn: boolean): Promise<void> {
  await update($, companero, () => isOn)
  await $.store.set(GUARDADO, isOn).catch(() => undefined)
}
/** Si está a la vista ahora mismo: entonces la banda no repite el dibujo chico. */
export async function seVe($: EngineInterface): Promise<boolean> {
  return (await read($, companero)) && (await read($, isHere)) && !(await read($, stage)).isOff
}

const START: Doing = { act: 'idle', task: null, computer: 0, helpers: [], born: 0 }
const crew = atom({ plugin: 'mascota', key: 'crew' } as const, START)
const FIRST: Stage = { take: 0, isOff: false }
const stage = atom({ plugin: 'mascota', key: 'stage' } as const, FIRST)

/** En cuál de las cinco computadoras está trabajando, para que el del panel use la misma. */
export async function computadora($: EngineInterface): Promise<number> {
  return (await read($, crew)).computer
}

/** Columns kept free at the message box's left end, where the app says `5 subagents working`. */
const WORDS = 30
/** How many helpers fit to his left without coming near those words. */
const roomFor = (floatColumns: number, gutter: number): number => {
  const messageBox = floatColumns - 2 * gutter - 3
  const free = messageBox - WORDS - WIDTH / PER_COLUMN - 2

  return Math.max(0, Math.min(MOST_HELPERS, Math.floor(free / (HELPER_WIDTH / PER_COLUMN))))
}

/** What the main conversation is doing; `team` only while it waits on its agents with nothing of its own to do. */
let main: Act = 'idle'
let isInTurn = false
/** Whether he has sat down to work yet in this response. Until then he thinks on his feet. */
let isAtDesk = false
/** Whether the next response only carries on after an agent reported back, rather than answering a new message. */
let isCarryingOn = false
/** When the last response ended, and whether it was cut short. */
let endedAt = Number.NEGATIVE_INFINITY
let wasCutShort = false
/** A new response this soon after the last one was already waiting to cut in, in milliseconds: nobody types that fast. */
const CUTS_IN = 2500
/** Whether a new message interrupts what he was doing, or follows an interruption he is still sitting at his desk after. */
const isInterrupting = (now: number): boolean => now - endedAt < (wasCutShort ? PAUSE_FOR * 100 : CUTS_IN)
const thinking = (): Act => (isAtDesk ? 'think' : 'ponder')
/** The last work he did himself, kept from one response to the next. Watching his agents isn't any. */
let task: OwnWork | null = START.task
let computer = START.computer
let born = START.born
/** The main conversation's tools that are still running, as far as he knows, oldest first, and what it is writing or thinking meanwhile. */
const running = new Map<string, Act>()
let streaming: Act | undefined
/** What is left for him when something ends: a tool of his own first, then what he is writing, and only then his agents. */
const whatIsLeft = (): Act => {
  const tools = [...running.values()]

  return tools.findLast(act => act !== 'team') ?? streaming ?? tools.at(-1) ?? (isInTurn ? thinking() : working.size > 0 ? 'team' : 'idle')
}
/** The agents now working, and the number each was given, which it keeps if it is woken again. */
const working = new Set<string>()
const numbers = new Map<string, number>()
/** Which of the five looks each agent goes by, by its number, and those whose helper may still be there though they have no work. */
const looks = new Map<number, number>()
const lingering = new Map<number, Timer>()
/** About how long a helper takes to leave: one that is done, one whose work came to nothing, and one that only came for a message. In milliseconds. */
const LEAVES = 1700
const GIVES_OUT = 3200
const VISITS = 6000
/** Gives an agent the look it had, or else the first that nobody there has. It keeps it for as long as it is there. */
const giveLook = (number: number): void => {
  const atWork = [...working].map(id => numbers.get(id) ?? 0)
  const had = looks.get(number)
  if (had !== undefined && (atWork.includes(number) || lingering.has(number))) return
  const looksOf = (all: readonly number[]): number[] => all.map(other => looks.get(other) ?? 0)
  // The latest last, and those that are long gone are forgotten.
  looks.delete(number)
  looks.set(number, nextLook(looksOf(atWork), looksOf([...lingering.keys()].filter(other => !atWork.includes(other))), had))
  const gone = [...looks.keys()].filter(other => other !== number && !lingering.has(other) && !atWork.includes(other))
  gone.slice(0, Math.max(0, gone.length - REMEMBERED)).forEach(other => looks.delete(other))
}
const stopLingering = (number: number): void => {
  lingering.get(number)?.cancel()
  lingering.delete(number)
}
/** Its helper is still there for a while, and so its look is taken. Only the last few can matter. */
function linger($: EngineInterface, number: number, ms: number): void {
  stopLingering(number)
  lingering.set(number, $.clock.after(ms, () => lingering.delete(number)))
  if (lingering.size > LOOKS) stopLingering([...lingering.keys()][0] ?? number)
}
/** How many starts and ends of each were heard. */
const heard = new Map<string, number>()
const hears = (id: string): void => void heard.set(id, (heard.get(id) ?? 0) + 1)
/** The latest of them that didn't finish, by number, and how each ended. The older ones are long out of sight. */
const cut = new Map<number, Cut>()
const REMEMBERED = 24
const HOW_CUT: Readonly<Record<string, Cut>> = { error: 'failed', refusal: 'failed', failed: 'failed', aborted: 'stopped', killed: 'stopped' }

/** The latest messages, and how many of them are kept. */
let mail: readonly Mail[] = []
const KEPT = 8
/** How many messages are on their way out, and the agents that began to work meanwhile: one of them may bring back a mini that only comes with it. */
let sending = 0
const woken = new Set<string>()
/** Whether the next response answers a letter from another session. */
let isByLetter = false
/**
 * What Claude Code puts around a message that another session's Claude wrote. A note from an agent of his own comes in the
 * same way but for this first word, which is all that is looked at.
 */
const LETTER = /^[^<]*<cross-session-message\b/
/** What `TO_SESSION` says at the end of its answer when the message didn't get there. */
const NOT_THERE = /\(delivery: undelivered\b/

/** Set while a wait goes on: for a failed request to go through after all, or to be sure that something has arrived. */
type Timer = ReturnType<EngineInterface['clock']['after']>
let failing: Timer | undefined
let arriving: Timer | undefined
/** Whether a request of his is out, whether he can't get through with it, and what Claude Code said ended the response. */
let isAsking = false
let isStuck = false
let failure: string | undefined
/** One failed try is often put right by the next, so he only minds a second in a row, or when nothing has arrived this much later. */
const HICCUP = 8000
/** A new try and an answer look the same as they start, but a try that failed is reported within this time. */
const REPORTED = 500
/** Whether his account's usage has run out, until the next message. */
let isSpent = false
/** The compactions of his own conversation now going on, and whether the last one worked. */
const compactions = new Set<object>()
let isCompacted: boolean | undefined
/** How full a window of it is when it has run out, in percent, give or take the rounding. */
const FULL = 99

/** His commands still running in the background, by id, and how the last of them went once none is. */
const shells = new Set<string>()
let shell: Shell | undefined
/** Forgets a command that never said it was over, this long after it was last known to be running. */
let forgetting: Timer | undefined
const SURE_FOR = 2 * 60 * 60_000
/** How long the note about one that is no longer listed may take, in milliseconds. */
const NOTED = 10_000
/**
 * What Claude Code notes when something in the background ends: its id and its status are all that is read, and they
 * come before anything that anyone wrote.
 */
const ENDED = /<task-id>([\w-]+)<\/task-id>(?:\s*<([\w-]+)>[^<]*<\/\2>)*?\s*<status>(\w+)<\/status>/g

/**
 * The app takes his drawing away when it is too slow to load or to answer, such as on a very busy computer, and leaves an
 * error in its place. He steps out instead, and comes back after this long, in milliseconds: longer each time it goes wrong
 * again, up to the last of these. After so many times in a row he waits for the next message.
 */
const COMES_BACK = [1500, 4000, 10_000, 30_000, 60_000] as const
const MOST_FALLS = 15
/** After this long without any trouble, the next time counts as the first again. */
const WELL = 3 * 60_000
let falls = 0
let fellAt = Number.NEGATIVE_INFINITY
let comingBack: Timer | undefined
/** Whether he is away until then. More than one window may say that he failed, all at once. */
let isAway = false
const nameOf = ({ take }: Stage): string => `clawd-${take}`

/** Before any agent has started, he is still writing out what they should do. */
const actNow = (): Act => {
  if (compactions.size > 0) return 'compact'
  if (isSpent && working.size === 0) return 'spent'
  if (isStuck) return 'stuck'

  return main === 'team' && working.size === 0 ? 'reply' : main
}
const now = (): Doing => ({
  act: actNow(),
  task,
  computer,
  helpers: [...working].filter(id => !woken.has(id)).map(id => numbers.get(id) ?? 0),
  born,
  ...(cut.size > 0 && { cut: [...cut].map(([id, how]) => ({ id, how })) }),
  ...(shell !== undefined && { shell }),
  ...(isCompacted !== undefined && { isCompacted }),
  ...(mail.length > 0 && { mail }),
  ...(looks.size > 0 && { looks: [...looks].map(([id, look]) => ({ id, look })) }),
})
/** Tells him what is going on. It is never waited on, so it can't hold up a reply, a tool or an agent. */
let told = ''
function tell($: EngineInterface): void {
  const act = actNow()
  if (isScreenAct(act)) {
    if (act !== 'team' && act !== 'stuck') task = act
    isAtDesk = true
  } else if (act === 'lost') isAtDesk = true
  else if (act === 'spent') isAtDesk = false
  const news = JSON.stringify(now())
  if (news === told) return
  told = news
  // Read as it is written, so whichever write lands last holds the latest.
  void update($, crew, () => now()).catch(() => {
    told = ''
    $.clock.after(1000, () => tell($))
  })
}
function show($: EngineInterface, act: Act | undefined): void {
  if (act === undefined) return
  main = act
  tell($)
}

const numberOf = (id: string): number => {
  const number = numbers.get(id) ?? born++
  numbers.set(id, number)

  return number
}
const join = (id: string): void => {
  const number = numberOf(id)
  if (sending > 0 && !working.has(id)) woken.add(id)
  giveLook(number)
  working.add(id)
  stopLingering(number)
  cut.delete(numbers.get(id) ?? -1)
  // With anyone working for him he is at his desk, whatever he was doing when they started.
  isAtDesk = true
  if (!isInTurn || (running.size > 0 && whatIsLeft() === 'team')) main = 'team'
  else if (main === 'ponder') main = 'think'
}
function leave($: EngineInterface, id: string, how?: Cut): void {
  if (!working.delete(id)) return
  linger($, numbers.get(id) ?? 0, how === undefined ? LEAVES : GIVES_OUT)
  if (how !== undefined) cut.set(numbers.get(id) ?? 0, how)
  if (cut.size > REMEMBERED) cut.delete([...cut.keys()][0] ?? 0)
  if (working.size > 0 || main !== 'team') return
  main = isInTurn ? thinking() : how === 'stopped' && wasCutShort ? 'pause' : 'idle'
}
/** Checks the count against the session's own list, for an agent that ended without a word or was already running. */
async function recount($: EngineInterface): Promise<void> {
  const before = new Map(heard)
  for (const { id, status } of await $.agent.list()) {
    // What was heard of it since is newer than the list, and an end that was heard is an end, whatever is listed.
    if (heard.get(id) !== before.get(id)) continue
    // One that waits, such as for an agent of its own, is still in the middle of its turn.
    if (status === 'running' || status === 'waiting') {
      if (!heard.has(id)) join(id)
    } else if (status !== 'pending') leave($, id, HOW_CUT[status])
  }
  tell($)
}

/** Another conversation has taken this one's place: nothing of the last one goes on, but for agents that are on its list as well. */
function startOver($: EngineInterface): void {
  running.clear()
  working.clear()
  ;[...lingering.keys()].forEach(stopLingering)
  heard.clear()
  cut.clear()
  compactions.clear()
  stopWaiting()
  streaming = failure = undefined
  isInTurn = isAtDesk = isStuck = isAsking = isCarryingOn = isByLetter = wasCutShort = false
  main = 'idle'
  // What was told is kept with the last conversation.
  told = ''
  void comeBack($).catch(() => undefined)
  void lookAgain($).catch(() => undefined)
  void recount($).catch(() => tell($))
}

/** A message has gone out or come in. He sits down to it, and from then on he thinks at his desk. */
function post($: EngineInterface, way: Mail['way'], to?: number): void {
  if (isInTurn) {
    mail = [...mail, { id: (mail.at(-1)?.id ?? 0) + 1, way, ...(to !== undefined && { to }) }].slice(-KEPT)
    isAtDesk = true
    if (main === 'ponder') main = 'think'
  }
  tell($)
}
/** A message of his went through: to one of his own agents or, if none goes by that id or name, to another session. Without `to` it didn't. */
async function sent($: EngineInterface, to?: string): Promise<void> {
  const agents = to === undefined ? [] : await $.agent.list().catch(() => [])
  const mine = agents.find(({ id }) => id === to) ?? agents.findLast(({ name }) => name === to)
  sending -= 1
  if (sending === 0) woken.clear()
  if (to === undefined) return tell($)
  const number = mine && numberOf(mine.id)
  // One that has no work comes back for a moment, to read it.
  if (number !== undefined && !working.has(mine?.id ?? '')) {
    giveLook(number)
    linger($, number, VISITS)
  }
  post($, 'out', number)
}

/** Nothing more to wait for: something has arrived, or the response is over. */
const stopWaiting = (): void => {
  failing?.cancel()
  arriving?.cancel()
  failing = arriving = undefined
}
/** He can't get through. He sits down to it, and from then on he thinks at his desk. */
function getStuck($: EngineInterface): void {
  stopWaiting()
  isStuck = true
  if (main === 'ponder') main = 'think'
  tell($)
}
/** A request of his has failed, and Claude Code is going to try again. */
function tryAgain($: EngineInterface): void {
  arriving?.cancel()
  arriving = undefined
  if (failing !== undefined) getStuck($)
  else if (!isStuck) failing = $.clock.after(HICCUP, () => getStuck($))
}
/** Something has arrived, so he can get through and there is usage left. */
function getThrough($: EngineInterface): void {
  stopWaiting()
  if (!isStuck && !isSpent) return
  isStuck = isSpent = false
  tell($)
}
/** Whether the account really is out of usage: too many requests at once are turned away in the same words. */
async function checkUsage($: EngineInterface): Promise<void> {
  const { rateLimits } = await $.session.usage()
  const at = await $.clock.now()
  const isOut = rateLimits.some(({ percentUsed, resetsAt }) => percentUsed >= FULL && !(resetsAt !== undefined && Date.parse(resetsAt) <= at))
  if (!isOut || isInTurn) return
  isSpent = true
  tell($)
}

/** A command of his is known to be running in the background. */
function leaveRunning($: EngineInterface, ids: readonly string[]): void {
  ids.forEach(id => shells.add(id))
  forgetting?.cancel()
  forgetting = undefined
  if (shells.size === 0) return
  shell = 'running'
  forgetting = $.clock.after(SURE_FOR, () => {
    ;[...shells].forEach(id => end($, id, 'stopped'))
  })
  tell($)
}
/** One of them is over. Only the last one shows how it went. */
function end($: EngineInterface, id: string, how: Shell): void {
  if (!shells.delete(id) || shells.size > 0) return
  forgetting?.cancel()
  forgetting = undefined
  shell = how
  tell($)
}

/** Puts him back, in a new frame. */
async function comeBack($: EngineInterface): Promise<void> {
  comingBack?.cancel()
  comingBack = undefined
  isAway = false
  if (!(await read($, stage)).isOff) return
  await update($, stage, ({ take }) => ({ take: take + 1, isOff: false }))
}
/** Takes him out of the picture, and brings him back in a while. */
async function stepOut($: EngineInterface): Promise<void> {
  isAway = true
  const at = await $.clock.now()
  if (at - fellAt > WELL) falls = 0
  fellAt = at
  const wait = falls < MOST_FALLS ? (COMES_BACK[falls] ?? COMES_BACK[4]) : undefined
  falls += 1
  comingBack?.cancel()
  comingBack = wait === undefined ? undefined : $.clock.after(wait, () => void comeBack($).catch(() => undefined))
  await update($, stage, ({ take }) => ({ take, isOff: true }))
}

/** Whether he has turned up in this session since its process started. It goes when that does, but not when he is reloaded. */
const isHere = atom({ plugin: 'mascota', key: 'isHere' } as const, false)
/** The way he turned up last, in any session, kept so that the next is another. He never waits for it. */
const LAST_ARRIVAL = 'arrival'
let lastArrival: unknown
/** For how long after he is first drawn, in milliseconds, drawing him afresh still has him arrive. */
const ARRIVES_FOR = 2000
let arrival: number | undefined
/** How he is to turn up, if he hasn't yet. */
async function arrives($: EngineInterface): Promise<number | undefined> {
  if (await read($, isHere)) return undefined
  if (arrival === undefined) {
    arrival = nextArrival(lastArrival)
    void $.store.set(LAST_ARRIVAL, arrival).catch(() => undefined)
    // What was drawn is kept and shown again, so it is drawn once more without this.
    $.clock.after(ARRIVES_FOR, () => void update($, isHere, () => true).catch(() => undefined))
  }

  return arrival
}

// Un mod registra cada evento una sola vez: estos cuatro los llama `register.tsx` desde los suyos, antes de seguir.

export async function alIniciar($: EngineInterface): Promise<void> {
  // First of all, as he may be drawn any moment now.
  void $.store.get(LAST_ARRIVAL).then(last => { lastArrival = last }).catch(() => undefined)
  // After a reload he picks up where he was, but counts his helpers afresh.
  void $.store
    .get(GUARDADO)
    .then(isOn => (typeof isOn === 'boolean' ? update($, companero, () => isOn) : undefined))
    .catch(() => undefined)
  const last = await read($, crew)
  computer = last.computer
  mail = last.mail ?? []
  // What an older version left there may still be the bars, which are no work of his.
  task ??= (last.task as ScreenAct | null) === 'team' ? null : last.task
  born = Math.max(born, last.born)
  await recount($).catch(() => undefined)
  // Nothing is left waiting to bring him back after a reload.
  await comeBack($).catch(() => undefined)
  await lookAfterReload($).catch(() => undefined)
  // Whatever he was in the middle of then, such as waiting to get through, is over or will soon be heard of again.
  tell($)
}

/**
 * Comes just before the response it starts. Only who sent it matters here, not what it says. Answers whether it is a letter
 * that cuts into a response, for `llegaCarta` once it has gone through.
 */
export async function alMensaje($: EngineInterface, e: { origin: { kind: string }; text: string; turnId?: string }): Promise<boolean> {
  const isReport = e.origin.kind === 'task-notification'
  // Out of usage, or with the conversation being compacted, he has no hands free for a letter.
  const isFromSession = e.origin.kind === 'peer-send-message' || (e.origin.kind === 'peer' && LETTER.test(e.text))
  const isLetter = isFromSession && !isSpent && compactions.size === 0
  // A note from an agent of his own is still the same job, however it was handed in.
  if (e.turnId === undefined) [isCarryingOn, isByLetter] = [isReport || (e.origin.kind === 'peer' && !isFromSession), isLetter]
  if (isReport) for (const [, id = '', , status = ''] of e.text.matchAll(ENDED)) end($, id, status === 'completed' || status === 'failed' ? status : 'stopped')

  return isLetter && e.turnId !== undefined
}
export function llegaCarta($: EngineInterface): void {
  post($, 'in')
}

export async function alEmpezarTurno($: EngineInterface, e: { agentId?: string }): Promise<void> {
  if (e.agentId === undefined) {
    running.clear()
    streaming = undefined
    isInTurn = true
    // Written whatever was told before: his old copy may have written since, if he was reloaded.
    told = ''
    stopWaiting()
    isStuck = false
    failure = undefined
    compactions.clear()
    // The next message takes his nightcap off, but an agent reporting back doesn't: not before Claude has answered it.
    if (!isCarryingOn) isSpent = false
    const hasLetter = isByLetter
    isByLetter = false
    // One computer for the whole response, and never the one he had last. But he stays at his desk while anyone is
    // working for him, new message or not, when an agent reports back, and when he is interrupted there: it is still the
    // same job.
    if (working.size > 0) isAtDesk = true
    else if (!isCarryingOn && !(isAtDesk && isInterrupting(await $.clock.now()))) {
      isAtDesk = false
      computer = (computer + 1 + Math.floor(Math.random() * (COMPUTERS - 1))) % COMPUTERS
    }
    isCarryingOn = false
    if (comingBack === undefined) void comeBack($).catch(() => undefined)
    // Someone may have picked something else for him in another session.
    void lookAgain($).catch(() => undefined)
    main = thinking()
    // A letter he reads at that computer, rather than think about it on his feet.
    if (hasLetter) post($, 'in')
    else tell($)
    void recount($).catch(() => undefined)
  } else {
    hears(e.agentId)
    join(e.agentId)
    tell($)
  }
}

export async function alTerminarTurno($: EngineInterface, e: { agentId?: string; reason: string }): Promise<void> {
  if (e.agentId === undefined) {
    running.clear()
    streaming = undefined
    isInTurn = false
    told = ''
    stopWaiting()
    compactions.clear()
    const isLost = e.reason === 'error' && (isStuck || failure === 'overloaded' || failure === 'server_error')
    wasCutShort = e.reason !== 'answer'
    isStuck = false
    // With agents still at work he stays to keep an eye on them.
    show($, working.size > 0 ? 'team' : !wasCutShort ? 'done' : isLost ? 'lost' : isAtDesk ? 'pause' : 'idle')
    endedAt = await $.clock.now()
    if (failure === 'rate_limit' || failure === 'billing_error') void checkUsage($).catch(() => undefined)
    void recount($).catch(() => undefined)
  } else {
    hears(e.agentId)
    leave($, e.agentId, HOW_CUT[e.reason])
    tell($)
  }
}

export function hangCompanero(on: On): void {
  // `/clear`, `/resume`, a rewind and the like put another conversation in this one's place, and nothing says that it starts.
  on('session.load', async ($, e, next) => {
    const done = await next(e)
    if (done.skip === undefined) startOver($)

    return done
  })

  // Only the main conversation's own, and only once it has gone through. Nothing here is waited on before it goes, or after.
  on('session.send', async ($, e, next) => {
    if (e.agentId !== undefined || e.origin.kind !== 'model') return next(e)
    sending += 1
    let isSent = false
    try {
      const done = await next(e)
      isSent = done.isDelivered
      return done
    } finally {
      void sent($, isSent ? e.to : undefined)
    }
  })

  // Claude Code keeps an empty row for every request that failed and is about to be tried again. No other row comes here.
  on('session.append', { door: 'notice', message: { name: 'api_error' } }, ($, e, next) => {
    if (e.agentId === undefined && isAsking) tryAgain($)

    return next(e)
  })

  // Goes round every compaction, which may well fail, be cancelled or have nothing to do. What it goes over is passed on
  // unread. A `precompute` only prepares a summary while he carries on with something else, so it is left out.
  on('session.compact', { trigger: ['manual', 'auto', 'plugin'] }, async ($, e, next) => {
    if (e.agentId !== undefined) return next(e)
    const mine = {}
    compactions.add(mine)
    isCompacted = false
    // Whatever the last response left him with is over by now, so that he doesn't celebrate it again afterwards.
    if (!isInTurn && main !== 'team') main = 'idle'
    tell($)

    try {
      const done = await next(e)
      isCompacted = done.skip === undefined
      return done
    } finally {
      compactions.delete(mine)
      tell($)
    }
  })

  // Says what kind of error ended a response, just before it is over.
  on('classic.StopFailure', ($, e, next) => {
    if (e.agent_id === undefined) failure = e.error

    return next(e)
  })

  // Lists what still runs in the background at the end of a response, in case one was missed, or ended without a word.
  on('classic.Stop', ($, e, next) => {
    if (e.background_tasks !== undefined) {
      const still = e.background_tasks.filter(({ type, status }) => type === 'shell' && (status === 'running' || status === 'pending')).map(({ id }) => id)
      // The note that says how one ended may only come after this.
      const gone = [...shells].filter(id => !still.includes(id))
      if (gone.length > 0) $.clock.after(NOTED, () => gone.forEach(id => end($, id, 'stopped')))
      leaveRunning($, still)
    }

    return next(e)
  })

  // Watches the kind of each piece as it streams, never its words, and passes every piece on unchanged.
  on('turn.step', async function* ($, e, next) {
    const isHis = e.agentId === undefined
    // Known already, unless he was reloaded partway through a response.
    if (isHis) {
      isInTurn = isAsking = true
      // Every tool Claude called has answered by now, or it couldn't go on.
      running.clear()
      streaming = undefined
      show($, whatIsLeft())
    }
    try {
      for await (const piece of next(e)) {
        if (isHis && isInTurn) {
          if (piece.kind !== 'engine') getThrough($)
          else if (isStuck || isSpent || failing !== undefined) arriving ??= $.clock.after(REPORTED, () => getThrough($))
          const act = piece.kind === 'thinking' ? thinking() : piece.kind === 'text' ? 'reply' : piece.kind === 'tool' ? actForTool(piece.name) : undefined
          if (act !== undefined) {
            // Calling an agent starts with writing out what it should do, whoever else is at work already.
            streaming = act === 'team' ? 'reply' : act
            show($, streaming)
            // One he doesn't follow counts as running until Claude goes on, in case it takes longer than the others.
            if (piece.kind === 'tool' && /^(Web|mcp__)/.test(piece.name) && !FOLLOWED.test(piece.name)) running.set(piece.id, act)
          }
        }
        yield piece
      }
    } finally {
      if (isHis) {
        streaming = undefined
        isAsking = false
        stopWaiting()
        // A tool can start before he has finished writing, and then it is all that is left.
        if (running.size > 0) show($, whatIsLeft())
      }
    }
  })

  on('tool.call', { tool: FOLLOWED }, async ($, e, next) => {
    const doing = e.agentId === undefined ? actForTool(e.tool) : undefined

    if (doing === undefined) return next(e)
    running.set(e.tool_use_id, doing)
    // Waiting on an agent never comes before something he is doing himself.
    show($, doing === 'team' ? whatIsLeft() : doing)

    try {
      const done = await next(e)
      // All that is looked at in what a tool answers: whether it is still running in the background, or was stopped there.
      const { backgroundTaskId, backgroundEndsWithFinalResponse, task_id } = Object(done.result) as { [key: string]: unknown }
      if (typeof backgroundTaskId === 'string' && backgroundEndsWithFinalResponse !== true) leaveRunning($, [backgroundTaskId])
      if (e.tool === 'TaskStop' && typeof task_id === 'string') end($, task_id, 'stopped')
      if (e.tool === TO_SESSION && done.deny === undefined && done.isError !== true && !NOT_THERE.test(done.text ?? '')) post($, 'out')

      return done
    } finally {
      // One that only ends after its response was stopped changes nothing any more.
      if (running.delete(e.tool_use_id)) show($, whatIsLeft())
    }
  })

  hangWardrobe(on)

  // Comes from his own drawing, on a right-click on him, and only ever says this one thing.
  on('ui.message', ($, e, next) => {
    if (JSON.stringify(e.data) === '{"wardrobe":true}') void openWardrobe($).catch(() => undefined)

    return next(e)
  })

  // Only says that a drawing of his failed. The app then draws this spot again by itself, without him.
  on('ui.fault', async ($, e, next) => {
    const now = await read($, stage)
    if (!isAway && !now.isOff && e.element === nameOf(now)) await stepOut($)

    return next(e)
  })

  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    // The terminal draws whole cells only, too coarse for him.
    if (e.surface !== 'desktop') {
      return next(e)
    }

    const now = await read($, stage)
    if (now.isOff || !(await read($, companero))) return next(e)
    const { Box, Client } = $.ui.resolve(e)
    const room = roomFor(e.props.floatColumns, e.props.maxColumns)
    const everyone = await wornNow($)
    const way = await arrives($)
    const columns = (WIDTH + room * HELPER_WIDTH) / PER_COLUMN
    const rows = HEIGHT / PER_ROW

    // He stands on the message box's top edge, near its right end, at every window size.
    return (
      <Box width={0} height={0}>
        <Box position="absolute" anchor="above" right={3} bottom={0} width={columns} height={rows}>
          <Client key={nameOf(now)} module="./clawd.tsx" width={columns} height={rows} props={{ ...(await read($, crew)), room, everyone, tema: await read($, theme), ...(way !== undefined && { arrives: way }) }} />
        </Box>
      </Box>
    )
  })
}
