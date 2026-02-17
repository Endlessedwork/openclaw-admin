"use client"

import {
  MessageCircle,
  Send,
  Hash,
  Slack,
  Shield,
  Globe,
  Mail,
  Phone,
  Radio,
  MessageSquare,
  type LucideIcon,
} from "lucide-react"
import { cn } from "@/lib/utils/cn"
import type { ChannelType } from "@/types/channel"

const channelConfig: Record<ChannelType, { icon: LucideIcon; label: string; color: string }> = {
  whatsapp: { icon: MessageCircle, label: "WhatsApp", color: "text-green-500" },
  telegram: { icon: Send, label: "Telegram", color: "text-blue-400" },
  discord: { icon: Hash, label: "Discord", color: "text-indigo-400" },
  slack: { icon: Slack, label: "Slack", color: "text-purple-400" },
  signal: { icon: Shield, label: "Signal", color: "text-blue-500" },
  line: { icon: MessageSquare, label: "LINE", color: "text-green-400" },
  msteams: { icon: MessageSquare, label: "MS Teams", color: "text-blue-600" },
  googlechat: { icon: MessageSquare, label: "Google Chat", color: "text-green-600" },
  imessage: { icon: MessageCircle, label: "iMessage", color: "text-blue-500" },
  irc: { icon: Hash, label: "IRC", color: "text-gray-400" },
  mattermost: { icon: MessageSquare, label: "Mattermost", color: "text-blue-400" },
  matrix: { icon: Globe, label: "Matrix", color: "text-teal-400" },
  feishu: { icon: MessageSquare, label: "Feishu", color: "text-blue-400" },
  zalo: { icon: MessageCircle, label: "Zalo", color: "text-blue-500" },
  nostr: { icon: Globe, label: "Nostr", color: "text-purple-500" },
  webchat: { icon: Globe, label: "WebChat", color: "text-primary" },
  email: { icon: Mail, label: "Email", color: "text-yellow-500" },
  sms: { icon: Phone, label: "SMS", color: "text-green-500" },
  twitter: { icon: MessageCircle, label: "Twitter", color: "text-sky-400" },
  instagram: { icon: MessageCircle, label: "Instagram", color: "text-pink-500" },
  messenger: { icon: MessageCircle, label: "Messenger", color: "text-blue-500" },
  viber: { icon: Phone, label: "Viber", color: "text-purple-600" },
  wechat: { icon: MessageCircle, label: "WeChat", color: "text-green-500" },
}

interface ChannelIconProps {
  readonly channel: ChannelType
  readonly size?: "sm" | "md" | "lg"
  readonly showLabel?: boolean
  readonly className?: string
}

export function ChannelIcon({ channel, size = "md", showLabel = false, className }: ChannelIconProps) {
  const config = channelConfig[channel] ?? { icon: Radio, label: channel, color: "text-text-muted" }
  const Icon = config.icon

  const sizeClasses = {
    sm: "h-3.5 w-3.5",
    md: "h-4 w-4",
    lg: "h-5 w-5",
  }

  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <Icon className={cn(sizeClasses[size], config.color)} />
      {showLabel && <span className="text-xs">{config.label}</span>}
    </span>
  )
}

export function getChannelLabel(channel: ChannelType): string {
  return channelConfig[channel]?.label ?? channel
}
