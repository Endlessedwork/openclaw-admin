/**
 * HTTP client for Gateway REST endpoints.
 * Handles OpenAI-compatible completions, tool invocation, and webhooks.
 */

interface HttpClientConfig {
  readonly baseUrl: string
  readonly token: string
}

function buildHttpConfig(): HttpClientConfig {
  const wsUrl = process.env.GATEWAY_URL ?? "ws://127.0.0.1:18789"
  const httpUrl = wsUrl.replace(/^ws/, "http")
  const token = process.env.GATEWAY_TOKEN ?? ""
  return { baseUrl: httpUrl, token }
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const config = buildHttpConfig()
  const url = `${config.baseUrl}${path}`

  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.token}`,
      ...options.headers,
    },
  })

  if (!response.ok) {
    const errorText = await response.text().catch(() => "Unknown error")
    throw new Error(
      `Gateway HTTP error ${response.status}: ${errorText}`
    )
  }

  return response.json() as Promise<T>
}

export interface ChatCompletionRequest {
  readonly model?: string
  readonly messages: readonly {
    readonly role: string
    readonly content: string
  }[]
  readonly stream?: boolean
  readonly agentId?: string
}

export interface ChatCompletionResponse {
  readonly id: string
  readonly choices: readonly {
    readonly message: {
      readonly role: string
      readonly content: string
    }
    readonly finish_reason: string
  }[]
  readonly usage?: {
    readonly prompt_tokens: number
    readonly completion_tokens: number
    readonly total_tokens: number
  }
}

export interface ToolInvokeRequest {
  readonly tool: string
  readonly action?: string
  readonly args?: Record<string, unknown>
  readonly sessionKey?: string
  readonly dryRun?: boolean
}

export interface ToolInvokeResponse {
  readonly ok: boolean
  readonly result?: unknown
  readonly error?: string
}

export const gatewayHttp = {
  async chatCompletions(
    params: ChatCompletionRequest
  ): Promise<ChatCompletionResponse> {
    return request<ChatCompletionResponse>("/v1/chat/completions", {
      method: "POST",
      body: JSON.stringify(params),
    })
  },

  async toolsInvoke(
    params: ToolInvokeRequest
  ): Promise<ToolInvokeResponse> {
    return request<ToolInvokeResponse>("/tools/invoke", {
      method: "POST",
      body: JSON.stringify(params),
    })
  },

  async hooksWake(params: {
    readonly message: string
    readonly name?: string
  }): Promise<void> {
    await request<void>("/hooks/wake", {
      method: "POST",
      body: JSON.stringify(params),
    })
  },

  async hooksAgent(params: {
    readonly message: string
    readonly name?: string
    readonly agentId?: string
    readonly deliver?: boolean
    readonly channel?: string
    readonly to?: string
  }): Promise<{ readonly runId: string }> {
    return request<{ readonly runId: string }>("/hooks/agent", {
      method: "POST",
      body: JSON.stringify(params),
    })
  },
}
