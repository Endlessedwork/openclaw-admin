"use client"

import { usePathname } from "next/navigation"
import Link from "next/link"
import {
  LayoutDashboard,
  Bot,
  Radio,
  ScrollText,
  Clock,
  Cpu,
  Settings,
  Activity,
  MessageSquare,
  Brain,
  ChevronLeft,
  ChevronRight,
  Zap,
  Sparkles,
  Puzzle,
  Webhook,
  Server,
  Send,
  Shield,
  Link2,
} from "lucide-react"
import { cn } from "@/lib/utils/cn"
import { useUIStore } from "@/stores/ui-store"
import { useGatewayStore } from "@/stores/gateway-store"
import { StatusIndicator } from "@/components/shared/status-indicator"
import type { LucideIcon } from "lucide-react"

interface NavItem {
  readonly href: string
  readonly label: string
  readonly icon: LucideIcon
}

interface NavGroup {
  readonly label?: string
  readonly items: readonly NavItem[]
}

const navGroups: readonly NavGroup[] = [
  {
    items: [
      { href: "/", label: "Dashboard", icon: LayoutDashboard },
      { href: "/agents", label: "Agents", icon: Bot },
      { href: "/channels", label: "Channels", icon: Radio },
      { href: "/sessions", label: "Sessions", icon: MessageSquare },
      { href: "/logs", label: "Logs", icon: ScrollText },
      { href: "/cron", label: "Cron Jobs", icon: Clock },
      { href: "/models", label: "Models", icon: Cpu },
      { href: "/memory", label: "Memory", icon: Brain },
      { href: "/health", label: "Health", icon: Activity },
      { href: "/config", label: "Config", icon: Settings },
    ],
  },
  {
    label: "Extensions",
    items: [
      { href: "/skills", label: "Skills", icon: Sparkles },
      { href: "/plugins", label: "Plugins", icon: Puzzle },
      { href: "/hooks", label: "Hooks", icon: Webhook },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/nodes", label: "Nodes", icon: Server },
      { href: "/messaging", label: "Messaging", icon: Send },
      { href: "/security", label: "Security", icon: Shield },
      { href: "/pairing", label: "Pairing", icon: Link2 },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
]

export function Sidebar() {
  const pathname = usePathname()
  const { sidebarCollapsed, toggleSidebar } = useUIStore()
  const connectionStatus = useGatewayStore((s) => s.connectionStatus)

  const statusColor = connectionStatus === "connected"
    ? "success" as const
    : connectionStatus === "connecting"
      ? "warning" as const
      : "error" as const

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 flex h-screen flex-col border-r border-border bg-surface transition-all duration-200",
        sidebarCollapsed ? "w-[var(--sidebar-collapsed-width)]" : "w-[var(--sidebar-width)]"
      )}
    >
      {/* Logo */}
      <div className="flex h-[var(--header-height)] items-center gap-3 border-b border-border px-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
          <Zap className="h-4 w-4 text-white" />
        </div>
        {!sidebarCollapsed && (
          <div className="flex flex-col">
            <span className="text-sm font-bold tracking-tight">OpenClaw</span>
            <span className="text-[10px] text-text-muted">Manager</span>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-2 py-3 overflow-y-auto">
        {navGroups.map((group, groupIndex) => (
          <div key={group.label ?? groupIndex}>
            {group.label && (
              <>
                {groupIndex > 0 && <div className="my-2" />}
                {!sidebarCollapsed && (
                  <p className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-text-dim">
                    {group.label}
                  </p>
                )}
                {sidebarCollapsed && <div className="mx-3 my-2 h-px bg-border" />}
              </>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isActive = item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href)

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-primary-muted text-primary"
                        : "text-text-muted hover:bg-surface-hover hover:text-text"
                    )}
                    title={sidebarCollapsed ? item.label : undefined}
                  >
                    <item.icon className="h-4 w-4 shrink-0" />
                    {!sidebarCollapsed && <span>{item.label}</span>}
                  </Link>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="border-t border-border px-3 py-3 space-y-2">
        {/* Connection Status */}
        <div className={cn(
          "flex items-center gap-2 rounded-lg px-3 py-2 text-xs",
          sidebarCollapsed && "justify-center px-0"
        )}>
          <StatusIndicator status={statusColor} pulse={connectionStatus === "connecting"} />
          {!sidebarCollapsed && (
            <span className="text-text-muted capitalize">{connectionStatus}</span>
          )}
        </div>

        {/* Collapse Button */}
        <button
          onClick={toggleSidebar}
          className="flex w-full items-center justify-center rounded-lg p-2 text-text-muted hover:bg-surface-hover hover:text-text transition-colors"
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {sidebarCollapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>
    </aside>
  )
}
