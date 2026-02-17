/**
 * Internal types for the Gateway client layer.
 */

export interface PendingRpc {
  readonly resolve: (value: unknown) => void
  readonly reject: (reason: Error) => void
  readonly timer: ReturnType<typeof setTimeout>
}

export type EventHandler = (payload: unknown) => void

export interface EventSubscription {
  readonly event: string
  readonly handler: EventHandler
}
