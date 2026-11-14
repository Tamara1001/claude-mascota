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
      theme: string
      paused: boolean
      recent: string[]
      collapsed: Record<string, boolean>
    }
  }
}
