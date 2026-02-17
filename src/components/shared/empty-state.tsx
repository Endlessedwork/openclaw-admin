"use client"

import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils/cn"

interface EmptyStateProps {
  readonly icon: LucideIcon
  readonly title: string
  readonly description: string
  readonly action?: React.ReactNode
  readonly className?: string
}

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center py-16 text-center", className)}>
      <div className="rounded-xl bg-surface-hover p-4 mb-4">
        <Icon className="h-8 w-8 text-text-dim" />
      </div>
      <h3 className="text-sm font-semibold text-text mb-1">{title}</h3>
      <p className="text-xs text-text-muted max-w-sm mb-4">{description}</p>
      {action}
    </div>
  )
}
