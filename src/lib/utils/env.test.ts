import { describe, it, expect, beforeEach, afterEach } from "vitest"
import { getGatewayUrl, getGatewayToken, getManagerAuthToken, getDatabaseUrl, getEncryptionKey } from "./env"

describe("env utilities", () => {
  const originalEnv = { ...process.env }

  beforeEach(() => {
    delete process.env.GATEWAY_URL
    delete process.env.GATEWAY_TOKEN
    delete process.env.MANAGER_AUTH_TOKEN
    delete process.env.DATABASE_URL
    delete process.env.ENCRYPTION_KEY
  })

  afterEach(() => {
    process.env = { ...originalEnv }
  })

  describe("getGatewayUrl", () => {
    it("returns default when not set", () => {
      expect(getGatewayUrl()).toBe("ws://127.0.0.1:18789")
    })

    it("returns env value when set", () => {
      process.env.GATEWAY_URL = "ws://custom:9999"
      expect(getGatewayUrl()).toBe("ws://custom:9999")
    })
  })

  describe("getGatewayToken", () => {
    it("throws when not set", () => {
      expect(() => getGatewayToken()).toThrow("Missing required environment variable: GATEWAY_TOKEN")
    })

    it("returns value when set", () => {
      process.env.GATEWAY_TOKEN = "test-token"
      expect(getGatewayToken()).toBe("test-token")
    })
  })

  describe("getManagerAuthToken", () => {
    it("throws when not set", () => {
      expect(() => getManagerAuthToken()).toThrow("Missing required environment variable: MANAGER_AUTH_TOKEN")
    })

    it("returns value when set", () => {
      process.env.MANAGER_AUTH_TOKEN = "mgr-token"
      expect(getManagerAuthToken()).toBe("mgr-token")
    })
  })

  describe("getDatabaseUrl", () => {
    it("returns default when not set", () => {
      expect(getDatabaseUrl()).toBe("file:./data/manager.db")
    })

    it("returns env value when set", () => {
      process.env.DATABASE_URL = "file:/custom/path.db"
      expect(getDatabaseUrl()).toBe("file:/custom/path.db")
    })
  })

  describe("getEncryptionKey", () => {
    it("returns undefined when not set", () => {
      expect(getEncryptionKey()).toBeUndefined()
    })

    it("returns value when set", () => {
      process.env.ENCRYPTION_KEY = "secret-key"
      expect(getEncryptionKey()).toBe("secret-key")
    })
  })
})
