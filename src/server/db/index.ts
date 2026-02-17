import { drizzle } from "drizzle-orm/better-sqlite3"
import Database from "better-sqlite3"
import * as schema from "./schema"

function createDatabase() {
  const dbPath = process.env.DATABASE_URL?.replace("file:", "") ?? "./data/manager.db"
  const sqlite = new Database(dbPath)

  // Enable WAL mode for better concurrent read performance
  sqlite.pragma("journal_mode = WAL")
  sqlite.pragma("foreign_keys = ON")

  return drizzle(sqlite, { schema })
}

// Singleton database instance
let db: ReturnType<typeof createDatabase> | null = null

export function getDb() {
  if (!db) {
    db = createDatabase()
  }
  return db
}

export type Database = ReturnType<typeof getDb>
