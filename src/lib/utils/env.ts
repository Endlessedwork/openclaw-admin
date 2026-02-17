function getRequiredEnv(key: string): string {
  const value = process.env[key]
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`)
  }
  return value
}

function getOptionalEnv(key: string, fallback: string): string {
  return process.env[key] ?? fallback
}

export function getGatewayUrl(): string {
  return getOptionalEnv("GATEWAY_URL", "ws://127.0.0.1:18789")
}

export function getGatewayToken(): string {
  return getRequiredEnv("GATEWAY_TOKEN")
}

export function getManagerAuthToken(): string {
  return getRequiredEnv("MANAGER_AUTH_TOKEN")
}

export function getDatabaseUrl(): string {
  return getOptionalEnv("DATABASE_URL", "file:./data/manager.db")
}

export function getEncryptionKey(): string | undefined {
  return process.env.ENCRYPTION_KEY
}
