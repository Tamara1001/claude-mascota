// Tipos del compañero: de busy-clawd (samyin999, MIT).

/** The kinds of work he does himself. */
export type OwnWork = 'command' | 'reply' | 'code' | 'read' | 'web'
/** What his screen can show: his own work, how his agents are getting on while he has none, or that he can't get through. */
export type ScreenAct = OwnWork | 'team' | 'stuck'
/** What Clawd is acting out. He ponders on his feet before the work starts, and thinks at his computer after that.
 * Interrupted there, he pauses where he is; `lost` is the same after he never got through. Out of usage, he is `spent`. */
export type Act = 'idle' | 'ponder' | 'think' | 'pause' | 'lost' | 'spent' | 'compact' | 'done' | ScreenAct
/** How an agent ended that didn't finish: something went wrong, or it was stopped. */
export type Cut = 'failed' | 'stopped'
/** The commands he left running in the background, as one: still going, or how the last of them ended. */
export type Shell = 'running' | 'completed' | Cut
/** A message: to the agent of his own that has this number, or else a letter to or from another session. */
export type Mail = { id: number; way: 'out' | 'in'; to?: number }
/**
 * What he is doing, the last work he did himself (which is what he thinks over), which of the five computers he has
 * for this response, and a number for each agent now working for him, oldest first. `born` counts every agent so far,
 * so no two ever share a number. `cut` has the latest agents that didn't finish, and `shell` is there once a command has
 * run in the background. `isCompacted` says whether the last compaction worked, and `mail` has the latest messages,
 * oldest first. `looks` says which of the five looks each of the latest agents goes by. An older version may have left them
 * out.
 */
export type Doing = {
  act: Act
  task: OwnWork | null
  computer: number
  helpers: readonly number[]
  born: number
  cut?: readonly { id: number; how: Cut }[]
  shell?: Shell
  isCompacted?: boolean
  mail?: readonly Mail[]
  looks?: readonly { id: number; look: number }[]
}

/** What someone has on: a thing in each slot, by the name it has in `wardrobe.ts`, or nothing in it. */
export type Look = { hat?: string; clothes?: string; accessory?: string }
/** What everyone has on: he himself, and the five looks his helpers go by. */
export type Everyone = { him: Look; minis: readonly [Look, Look, Look, Look, Look] }
/** A favourite that was saved, or taken out again. */
export type Change = { is: 'saved' | 'forgotten'; everyone: Everyone }
/** What was picked here and is not in the store yet: what everyone wears, and changes to the favourites, the oldest first. */
export type Unkept = { worn?: Everyone; changes: readonly Change[] }
/** What the wardrobe shows: which tab, who is being dressed (him, or a mini from 1), and whom a crew is for. */
export type Shown = {
  tab: 'favourites' | 'crews' | 'sets' | 'hat' | 'clothes' | 'accessory'
  who: number
  part: 'everyone' | 'him' | 'minis'
}
/** Which try at drawing him this is, and whether he is away because the last one failed. */
export type Stage = { take: number; isOff: boolean }

declare module 'claude-code' {
  interface PluginState {
    mascota: {
      activity: string
      label: string
      busy: boolean
      hour: number
      prompts: number
      actions: number
      activeSeconds: number
      files: string[]
      toolCounts: Record<string, number>
      sceneMode: string
      theme: Shaped<string>
      estilo: string
      paused: boolean
      recent: string[]
      collapsed: Record<string, boolean>
      // Compañero sobre el cuadro de mensaje (adaptado de busy-clawd)
      companero: boolean
      crew: Doing
      stage: Stage
      outfit: Everyone | null
      favourites: readonly Everyone[]
      unkept: Unkept | null
      window: Shown
      isHere: boolean
    }
  }
}
