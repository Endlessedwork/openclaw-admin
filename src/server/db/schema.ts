import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core"
import { createId } from "@/lib/utils/id"

/**
 * Manager-specific database schema.
 * Gateway state (agents, sessions, channels) is always fetched live.
 * This DB stores only dashboard features: alerts, audit, preferences, views.
 */

export const gatewayProfiles = sqliteTable("gateway_profiles", {
  id: text("id").primaryKey().$defaultFn(createId),
  name: text("name").notNull(),
  url: text("url").notNull(),
  token: text("token").notNull(),
  isDefault: integer("is_default", { mode: "boolean" }).default(false),
  lastConnected: text("last_connected"),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text("updated_at").notNull().$defaultFn(() => new Date().toISOString()),
})

export const userPreferences = sqliteTable("user_preferences", {
  id: text("id").primaryKey().$defaultFn(createId),
  key: text("key").notNull().unique(),
  value: text("value", { mode: "json" }).notNull(),
  updatedAt: text("updated_at").notNull().$defaultFn(() => new Date().toISOString()),
})

export const alertRules = sqliteTable("alert_rules", {
  id: text("id").primaryKey().$defaultFn(createId),
  name: text("name").notNull(),
  description: text("description"),
  condition: text("condition", { mode: "json" }).notNull(),
  actions: text("actions", { mode: "json" }).notNull(),
  enabled: integer("enabled", { mode: "boolean" }).default(true),
  cooldownMinutes: integer("cooldown_minutes").default(5),
  lastTriggered: text("last_triggered"),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text("updated_at").notNull().$defaultFn(() => new Date().toISOString()),
})

export const alertHistory = sqliteTable("alert_history", {
  id: text("id").primaryKey().$defaultFn(createId),
  ruleId: text("rule_id").notNull().references(() => alertRules.id, { onDelete: "cascade" }),
  triggeredAt: text("triggered_at").notNull().$defaultFn(() => new Date().toISOString()),
  condition: text("condition", { mode: "json" }).notNull(),
  resolved: integer("resolved", { mode: "boolean" }).default(false),
  resolvedAt: text("resolved_at"),
})

export const auditLogs = sqliteTable("audit_logs", {
  id: text("id").primaryKey().$defaultFn(createId),
  action: text("action").notNull(),
  target: text("target"),
  details: text("details", { mode: "json" }),
  status: text("status").notNull(),
  errorMessage: text("error_message"),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
})

export const savedViews = sqliteTable("saved_views", {
  id: text("id").primaryKey().$defaultFn(createId),
  name: text("name").notNull(),
  type: text("type").notNull(),
  config: text("config", { mode: "json" }).notNull(),
  isDefault: integer("is_default", { mode: "boolean" }).default(false),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text("updated_at").notNull().$defaultFn(() => new Date().toISOString()),
})

export const quickCommands = sqliteTable("quick_commands", {
  id: text("id").primaryKey().$defaultFn(createId),
  name: text("name").notNull(),
  agentId: text("agent_id"),
  command: text("command").notNull(),
  description: text("description"),
  sortOrder: integer("sort_order").default(0),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
})
