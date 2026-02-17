import { vi } from "vitest"
import type { TRPCContext } from "@/server/api/trpc"

export function createMockGateway() {
  return {
    call: vi.fn(),
    isConnected: vi.fn().mockReturnValue(true),
    getStatus: vi.fn().mockReturnValue("connected"),
    connect: vi.fn(),
    disconnect: vi.fn(),
    on: vi.fn(),
  }
}

export function createMockAudit() {
  return {
    log: vi.fn().mockResolvedValue(undefined),
  }
}

export function createMockDb() {
  const returning = vi.fn().mockResolvedValue([])
  const where = vi.fn().mockReturnValue({ returning })
  const set = vi.fn().mockReturnValue({ where, returning })
  const limit = vi.fn().mockReturnValue({ where })
  const orderBy = vi.fn().mockReturnValue({ limit, where })
  const from = vi.fn().mockReturnValue({ where, orderBy })
  const values = vi.fn().mockReturnValue({ returning, onConflictDoUpdate: vi.fn() })

  return {
    select: vi.fn().mockReturnValue({ from }),
    insert: vi.fn().mockReturnValue({ values }),
    update: vi.fn().mockReturnValue({ set }),
    delete: vi.fn().mockReturnValue({ where }),
    _from: from,
    _values: values,
    _returning: returning,
    _where: where,
    _orderBy: orderBy,
    _limit: limit,
    _set: set,
  }
}

export function createMockContext(): TRPCContext {
  return {
    gateway: createMockGateway(),
    db: createMockDb() as unknown as TRPCContext["db"],
    audit: createMockAudit(),
  } as unknown as TRPCContext
}
