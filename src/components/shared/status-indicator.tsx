"use client"

import { cn } from "@/lib/utils/cn"

type StatusColor = "success" | "warning" | "error" | "info" | "default"

interface StatusIndicatorProps {
  readonly status: StatusColor
  readonly pulse?: boolean
  readonly size?: "sm" | "md" | "lg"
  readonly label?: string
  readonly className?: string
}

const colorMap: Record<StatusColor, string> = {
  success: "bg-success",
  warning: "bg-warning",
  error: "bg-error",
  info: "bg-info",
  default: "bg-text-dim",
}

const sizeMap = {
  sm: "h-1.5 w-1.5",
  md: "h-2 w-2",
  lg: "h-2.5 w-2.5",
}

export function StatusIndicator({
  status,
  pulse = false,
  size = "md",
  label,
  className,
}: StatusIndicatorProps) {
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <span
        className={cn(
          "rounded-full",
          colorMap[status],
          sizeMap[size],
          pulse && "animate-pulse-dot"
        )}
        aria-hidden="true"
      />
      {label && <span className="text-xs text-text-muted">{label}</span>}
    </span>
  )
}
