import { type HTMLAttributes } from "react"
import { cn } from "@/lib/utils/cn"

const badgeVariants = {
  default: "bg-primary-muted text-primary border-primary/20",
  success: "bg-success-muted text-success border-success/20",
  warning: "bg-warning-muted text-warning border-warning/20",
  error: "bg-error-muted text-error border-error/20",
  info: "bg-info-muted text-info border-info/20",
  secondary: "bg-surface-hover text-text-muted border-border",
} as const

type BadgeVariant = keyof typeof badgeVariants

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  readonly variant?: BadgeVariant
}

function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium transition-colors",
        badgeVariants[variant],
        className
      )}
      {...props}
    />
  )
}

export { Badge, type BadgeProps, type BadgeVariant }
