import type { Act } from '../../types'

/** The desktop app's own tool for writing to another session. */
export const TO_SESSION = 'mcp__ccd_session_mgmt__send_message'
/**
 * The tools he follows from start to finish: the ones that can take long or leave something running, and that one.
 * Claude Code treats a tool that a mod listens to differently: a web search can't move to the background any more, for
 * one. So he leaves all others alone, and only goes by the name Claude calls them by.
 */
export const FOLLOWED = /^(Bash|PowerShell|TaskStop|Agent|Task|Workflow|mcp__ccd_session_mgmt__send_message)$/

/** Housekeeping that shows nothing worth acting out. */
const QUIET =
  /update_plan|mark_?chapter|AskUserQuestion|wrap_?up|^Todo|^Task(Create|Update|List|Get)$|show_pane|get_layout|dismiss_task|^(Yield|Poll|NoReplyNeeded|EndConversation|WaitForMcpServers|EnterPlanMode|ExitPlanMode)$/i
const BY_KIND: readonly (readonly [RegExp, Act])[] = [
  [/^Web|Claude_Browser|chrome|browser|web_?(search|fetch)/i, 'web'],
  [/^(Agent|Task|Workflow)$/, 'team'],
  // Over in a moment, so he is writing a message rather than waiting on anyone.
  [/SendMessage$|start_session|send_message/, 'reply'],
  [/^(Bash|PowerShell|Monitor|KillShell|TaskStop)$|terminal/, 'command'],
  [/^(Edit|MultiEdit|Write|NotebookEdit)$|show_widget|publish_|edit_version|(write|edit|create)_file/, 'code'],
  // Whole words only: there is a `read` in a thread and in a spreadsheet, and a `list` in a playlist.
  [/^(Read|Grep|Glob|LSP|ToolSearch|Skill)$|(?<![a-z])(read|search|list|get|find|query|fetch|view|status)|(Read|Search|List|Get|Find|Query|Fetch|View|Status)/, 'read'],
  [/(?<![a-z])(reply|comment)/, 'reply'],
]

/** What to act out for a tool, by its name alone; `undefined` to carry on as he was. */
export const actForTool = (tool: string): Act | undefined => {
  if (QUIET.test(tool)) return undefined

  return BY_KIND.find(([pattern]) => pattern.test(tool))?.[1] ?? 'command'
}
