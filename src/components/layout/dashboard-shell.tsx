"use client"

import { cn } from "@/lib/utils/cn"
import { useUIStore } from "@/stores/ui-store"
import { Sidebar } from "./sidebar"
import { CommandPalette } from "@/components/shared/command-palette"

interface DashboardShellProps {
  readonly children: React.ReactNode
}

export function DashboardShell({ children }: DashboardShellProps) {
  const sidebarCollapsed = useUIStore((s) => s.sidebarCollapsed)

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <div
        className={cn(
          "transition-all duration-200",
          sidebarCollapsed
            ? "ml-[var(--sidebar-collapsed-width)]"
            : "ml-[var(--sidebar-width)]"
        )}
      >
        {children}
      </div>
      <CommandPalette />
    </div>
  )
}
