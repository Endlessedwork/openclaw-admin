"use client"

import { useEffect } from "react"
import { Search, Bell, Command } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useUIStore } from "@/stores/ui-store"
import { useNotificationStore } from "@/stores/notification-store"
import { cn } from "@/lib/utils/cn"

interface HeaderProps {
  readonly title: string
  readonly description?: string
  readonly actions?: React.ReactNode
}

export function Header({ title, description, actions }: HeaderProps) {
  const { toggleCommandPalette } = useUIStore()
  const unreadCount = useNotificationStore((s) => s.unreadCount)

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault()
        toggleCommandPalette()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [toggleCommandPalette])

  return (
    <header className="sticky top-0 z-30 flex h-[var(--header-height)] items-center justify-between border-b border-border bg-background/80 backdrop-blur-sm px-6">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">{title}</h1>
        {description && (
          <p className="text-xs text-text-muted">{description}</p>
        )}
      </div>

      <div className="flex items-center gap-2">
        {/* Search / Command Palette Trigger */}
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleCommandPalette}
          className="hidden sm:flex gap-2 text-text-muted"
        >
          <Search className="h-3.5 w-3.5" />
          <span className="text-xs">Search</span>
          <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border border-border bg-surface px-1.5 text-[10px] font-mono text-text-dim">
            <Command className="h-2.5 w-2.5" />K
          </kbd>
        </Button>

        {/* Notifications */}
        <Button variant="ghost" size="icon-sm" className="relative" aria-label="Notifications">
          <Bell className="h-4 w-4 text-text-muted" />
          {unreadCount > 0 && (
            <span className={cn(
              "absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-error px-1 text-[10px] font-bold text-white"
            )}>
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Button>

        {actions}
      </div>
    </header>
  )
}
