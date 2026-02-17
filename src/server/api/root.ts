import { createTRPCRouter } from "./trpc"

// Gateway proxy routers
import { agentsRouter } from "./routers/agents"
import { channelsRouter } from "./routers/channels"
import { sessionsRouter } from "./routers/sessions"
import { gatewayRouter } from "./routers/gateway"
import { cronRouter } from "./routers/cron"
import { modelsRouter } from "./routers/models"
import { skillsRouter } from "./routers/skills"
import { hooksRouter } from "./routers/hooks"
import { nodesRouter } from "./routers/nodes"
import { pluginsRouter } from "./routers/plugins"
import { memoryRouter } from "./routers/memory"
import { logsRouter } from "./routers/logs"
import { configRouter } from "./routers/config"
import { devicesRouter } from "./routers/devices"

// Local data routers
import { alertsRouter } from "./routers/alerts"
import { auditRouter } from "./routers/audit"
import { preferencesRouter } from "./routers/preferences"
import { viewsRouter } from "./routers/views"
import { quickCommandsRouter } from "./routers/quick-commands"
import { gatewayProfilesRouter } from "./routers/profiles"

export const appRouter = createTRPCRouter({
  // Gateway proxy routers (fetch from Gateway via RPC)
  agents: agentsRouter,
  channels: channelsRouter,
  sessions: sessionsRouter,
  gateway: gatewayRouter,
  cron: cronRouter,
  models: modelsRouter,
  skills: skillsRouter,
  hooks: hooksRouter,
  nodes: nodesRouter,
  plugins: pluginsRouter,
  memory: memoryRouter,
  logs: logsRouter,
  config: configRouter,
  devices: devicesRouter,

  // Local data routers (read/write local DB)
  alerts: alertsRouter,
  audit: auditRouter,
  preferences: preferencesRouter,
  views: viewsRouter,
  commands: quickCommandsRouter,
  profiles: gatewayProfilesRouter,
})

export type AppRouter = typeof appRouter
