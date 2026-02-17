export type ChannelType =
  | "whatsapp"
  | "telegram"
  | "discord"
  | "slack"
  | "signal"
  | "line"
  | "msteams"
  | "googlechat"
  | "imessage"
  | "irc"
  | "mattermost"
  | "matrix"
  | "feishu"
  | "zalo"
  | "nostr"
  | "webchat"
  | "email"
  | "sms"
  | "twitter"
  | "instagram"
  | "messenger"
  | "viber"
  | "wechat"

export interface ChannelStatus {
  readonly channel: ChannelType
  readonly accountId: string
  readonly displayName: string
  readonly connected: boolean
  readonly lastSeen?: string
  readonly error?: string
  readonly metadata?: Record<string, unknown>
}

export interface ChannelConfig {
  readonly channel: ChannelType
  readonly enabled: boolean
  readonly config: Record<string, unknown>
}
