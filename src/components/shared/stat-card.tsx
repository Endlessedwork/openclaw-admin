"use client"

import { cn } from "@/lib/utils/cn"
import { Card } from "@/components/ui/card"
import type { LucideIcon } from "lucide-react"

interface StatCardProps {
  readonly title: string
  readonly value: string | number
  readonly description?: string
  readonly icon?: LucideIcon
  readonly trend?: {
    readonly value: number
    readonly positive: boolean
  }
  readonly className?: string
}

export function StatCard({
  title,
  value,
  description,
  icon: Icon,
  trend,
  className,
}: StatCardProps) {
  return (
    <Card className={cn("p-5", className)}>
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium text-text-muted">{title}</p>
          <p className="text-2xl font-bold tracking-tight">{value}</p>
          {description && (
            <p className="text-xs text-text-dim">{description}</p>
          )}
          {trend && (
            <p
              className={cn(
                "text-xs font-medium",
                trend.positive ? "text-success" : "text-error"
              )}
            >
              {trend.positive ? "+" : ""}{trend.value}%
            </p>
          )}
        </div>
        {Icon && (
          <div className="rounded-lg bg-primary-muted p-2.5">
            <Icon className="h-4 w-4 text-primary" />
          </div>
        )}
      </div>
    </Card>
  )
}
