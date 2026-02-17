import { createTRPCReact } from "@trpc/react-query"
import type { AppRouter } from "@/server/api/root"

/**
 * tRPC React client — provides type-safe hooks for calling backend procedures.
 * Usage: trpc.agents.list.useQuery(), trpc.cron.create.useMutation(), etc.
 */
export const trpc = createTRPCReact<AppRouter>()
