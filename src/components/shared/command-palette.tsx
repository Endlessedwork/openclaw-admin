"use client"

import { useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Command } from "cmdk"
import {
  LayoutDashboard,
  Bot,
  Radio,
  MessageSquare,
  ScrollText,
  Clock,
  Cpu,
  Brain,
  Activity,
  Settings,
  Sparkles,
  Puzzle,
  Webhook,
  Server,
  Send,
  Shield,
  Link2,
} from "lucide-react"
import { useUIStore } from "@/stores/ui-store"

const pages = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, keywords: "home overview" },
  { href: "/agents", label: "Agents", icon: Bot, keywords: "bot ai" },
  { href: "/channels", label: "Channels", icon: Radio, keywords: "line discord telegram" },
  { href: "/sessions", label: "Sessions", icon: MessageSquare, keywords: "chat conversation" },
  { href: "/logs", label: "Logs", icon: ScrollText, keywords: "log debug error" },
  { href: "/cron", label: "Cron Jobs", icon: Clock, keywords: "schedule timer" },
  { href: "/models", label: "Models", icon: Cpu, keywords: "llm provider" },
  { href: "/memory", label: "Memory", icon: Brain, keywords: "search index" },
  { href: "/health", label: "Health", icon: Activity, keywords: "status monitor" },
  { href: "/config", label: "Config", icon: Settings, keywords: "configuration" },
  { href: "/skills", label: "Skills", icon: Sparkles, keywords: "ability capability" },
  { href: "/plugins", label: "Plugins", icon: Puzzle, keywords: "extension addon" },
  { href: "/hooks", label: "Hooks", icon: Webhook, keywords: "event trigger" },
  { href: "/nodes", label: "Nodes", icon: Server, keywords: "device connection" },
  { href: "/messaging", label: "Messaging", icon: Send, keywords: "send message" },
  { href: "/security", label: "Security", icon: Shield, keywords: "audit log" },
  { href: "/pairing", label: "Pairing", icon: Link2, keywords: "device approval" },
  { href: "/settings", label: "Settings", icon: Settings, keywords: "preferences profile" },
] as const

export function CommandPalette() {
  const router = useRouter()
  const { commandPaletteOpen, toggleCommandPalette } = useUIStore()

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault()
        toggleCommandPalette()
      }
    },
    [toggleCommandPalette]
  )

  useEffect(() => {
    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [handleKeyDown])

  const navigateTo = (href: string) => {
    router.push(href)
    toggleCommandPalette()
  }

  if (!commandPaletteOpen) return null

  return (
    <div className="fixed inset-0 z-[100]">
      <div
        className="fixed inset-0 bg-black/60"
        onClick={toggleCommandPalette}
      />
      <div className="fixed left-1/2 top-[20%] z-[101] w-full max-w-lg -translate-x-1/2">
        <Command
          className="rounded-xl border border-border bg-surface shadow-2xl overflow-hidden"
          loop
        >
          <Command.Input
            placeholder="Search pages..."
            className="w-full border-b border-border bg-transparent px-4 py-3 text-sm text-text outline-none placeholder:text-text-dim"
            autoFocus
          />
          <Command.List className="max-h-80 overflow-y-auto p-2">
            <Command.Empty className="py-6 text-center text-sm text-text-muted">
              No results found.
            </Command.Empty>

            <Command.Group heading="Navigation" className="text-xs text-text-dim px-2 py-1.5">
              {pages.map((page) => (
                <Command.Item
                  key={page.href}
                  value={`${page.label} ${page.keywords}`}
                  onSelect={() => navigateTo(page.href)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm cursor-pointer text-text-muted data-[selected=true]:bg-surface-hover data-[selected=true]:text-text transition-colors"
                >
                  <page.icon className="h-4 w-4 shrink-0" />
                  <span>{page.label}</span>
                </Command.Item>
              ))}
            </Command.Group>
          </Command.List>

          <div className="border-t border-border px-4 py-2 text-[10px] text-text-dim flex items-center gap-4">
            <span>
              <kbd className="rounded border border-border bg-surface-hover px-1.5 py-0.5 text-[10px] font-mono">
                ↑↓
              </kbd>{" "}
              Navigate
            </span>
            <span>
              <kbd className="rounded border border-border bg-surface-hover px-1.5 py-0.5 text-[10px] font-mono">
                ↵
              </kbd>{" "}
              Select
            </span>
            <span>
              <kbd className="rounded border border-border bg-surface-hover px-1.5 py-0.5 text-[10px] font-mono">
                Esc
              </kbd>{" "}
              Close
            </span>
          </div>
        </Command>
      </div>
    </div>
  )
}
