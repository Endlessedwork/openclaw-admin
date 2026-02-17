"use client"

import { cn } from "@/lib/utils/cn"
import { Header } from "./header"

interface PageContainerProps {
  readonly title: string
  readonly description?: string
  readonly actions?: React.ReactNode
  readonly children: React.ReactNode
  readonly className?: string
  readonly fullWidth?: boolean
}

export function PageContainer({
  title,
  description,
  actions,
  children,
  className,
  fullWidth = false,
}: PageContainerProps) {
  return (
    <div className="flex flex-col min-h-screen">
      <Header title={title} description={description} actions={actions} />
      <main className={cn(
        "flex-1 p-6",
        !fullWidth && "max-w-7xl",
        className
      )}>
        {children}
      </main>
    </div>
  )
}
