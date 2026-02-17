export interface PaginatedResult<T> {
  readonly items: readonly T[]
  readonly total: number
  readonly offset: number
  readonly limit: number
}

export interface ApiResponse<T> {
  readonly ok: boolean
  readonly data?: T
  readonly error?: string
}

export type ConnectionStatus = 'connected' | 'connecting' | 'disconnected' | 'error'

export interface TimestampFields {
  readonly createdAt: string
  readonly updatedAt: string
}
