"use client"

import { toast } from "sonner"
import { trpc } from "@/lib/trpc/client"

interface MutationToastOptions {
  readonly successMessage: string
  readonly errorMessage?: string
}

/**
 * Returns tRPC utils for cache invalidation after mutations.
 * Usage:
 *   const utils = useTRPCUtils()
 *   const mutation = trpc.xxx.create.useMutation({
 *     onSuccess: () => {
 *       toast.success("Created!")
 *       utils.xxx.list.invalidate()
 *     },
 *     onError: (err) => toast.error(err.message),
 *   })
 */
export function useTRPCUtils() {
  return trpc.useUtils()
}

/**
 * Standard mutation callbacks with toast notifications.
 * Usage:
 *   const mutation = trpc.xxx.create.useMutation(
 *     mutationToast({ successMessage: "Created!", onSuccess: () => utils.xxx.list.invalidate() })
 *   )
 */
export function mutationToast({ successMessage, errorMessage }: MutationToastOptions, onSuccess?: () => void) {
  return {
    onSuccess: () => {
      toast.success(successMessage)
      onSuccess?.()
    },
    onError: (err: { message: string }) => {
      toast.error(errorMessage ?? err.message)
    },
  }
}
