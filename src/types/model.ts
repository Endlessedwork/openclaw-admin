export interface ModelProvider {
  readonly id: string
  readonly name: string
  readonly status: "online" | "degraded" | "offline"
  readonly models: readonly ModelInfo[]
  readonly isPrimary: boolean
}

export interface ModelInfo {
  readonly id: string
  readonly name: string
  readonly contextTokens: number
  readonly provider: string
  readonly isCurrent: boolean
}

export interface FailoverChain {
  readonly primary: string
  readonly fallbacks: readonly string[]
}
