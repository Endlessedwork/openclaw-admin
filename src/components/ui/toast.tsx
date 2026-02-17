"use client"

import { Toaster as SonnerToaster } from "sonner"

export function Toaster() {
  return (
    <SonnerToaster
      position="bottom-right"
      toastOptions={{
        classNames: {
          toast: "bg-surface border-border text-text shadow-lg rounded-xl",
          title: "text-sm font-semibold",
          description: "text-xs text-text-muted",
          actionButton: "bg-primary text-white text-xs rounded-md px-3 py-1",
          cancelButton: "bg-surface-hover text-text-muted text-xs rounded-md px-3 py-1",
          error: "border-error/50 bg-surface",
          success: "border-success/50 bg-surface",
        },
      }}
    />
  )
}
