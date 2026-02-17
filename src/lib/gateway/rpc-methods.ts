/**
 * Gateway RPC method constants.
 * Maps domain operations to their Gateway wire-protocol method names.
 */
export const RPC = {
  // Agents
  AGENTS_LIST: "agents.list",
  AGENTS_GET: "agents.get",

  // Chat
  CHAT_SEND: "chat.send",
  CHAT_ABORT: "chat.abort",

  // Config
  CONFIG_GET: "config.get",
  CONFIG_PATCH: "config.patch",
  CONFIG_APPLY: "config.apply",

  // Channels
  CHANNELS_STATUS: "channels.status",
  CHANNELS_LOGIN: "channels.login",
  CHANNELS_LOGOUT: "channels.logout",

  // Sessions
  SESSIONS_LIST: "sessions.list",
  SESSIONS_GET: "sessions.get",
  SESSIONS_DELETE: "sessions.delete",
  SESSIONS_SEND: "sessions.send",

  // Cron
  CRON_LIST: "cron.list",
  CRON_ADD: "cron.add",
  CRON_EDIT: "cron.edit",
  CRON_REMOVE: "cron.remove",
  CRON_TOGGLE: "cron.toggle",
  CRON_RUN: "cron.run",
  CRON_RUNS: "cron.runs",

  // Gateway
  GATEWAY_HEALTH: "gateway.health",
  GATEWAY_RESTART: "gateway.restart",

  // Models
  MODELS_LIST: "models.list",
  MODELS_STATUS: "models.status",

  // Skills
  SKILLS_LIST: "skills.list",
  SKILLS_TOGGLE: "skills.toggle",

  // Hooks
  HOOKS_LIST: "hooks.list",
  HOOKS_TOGGLE: "hooks.toggle",

  // Nodes
  NODES_LIST: "nodes.list",

  // Plugins
  PLUGINS_LIST: "plugins.list",
  PLUGINS_TOGGLE: "plugins.toggle",

  // Memory
  MEMORY_SEARCH: "memory.search",
  MEMORY_STATUS: "memory.status",
  MEMORY_INDEX: "memory.index",

  // Logs
  LOGS_TAIL: "logs.tail",

  // Presence
  PRESENCE_LIST: "presence.list",

  // Devices
  DEVICES_LIST: "devices.list",
  DEVICES_APPROVE: "devices.approve",

  // Tools
  TOOLS_LIST: "tools.list",

  // Webhooks
  WEBHOOKS_LIST: "webhooks.list",
} as const
