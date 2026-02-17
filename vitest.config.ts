import { defineConfig } from "vitest/config"
import path from "path"

export default defineConfig({
  test: {
    globals: true,
    environment: "happy-dom",
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "istanbul",
      reporter: ["text", "text-summary", "json-summary"],
      include: [
        "src/validators/**",
        "src/stores/**",
        "src/lib/**",
        "src/hooks/**",
        "src/components/**",
        "src/server/**",
        "src/types/**",
      ],
      exclude: [
        "src/test/**",
        "src/**/*.test.*",
        "src/app/api/**",
        "src/app/**",
        "src/lib/trpc/client.ts",
        "src/lib/trpc/provider.tsx",
        "src/components/layout/**",
        "src/components/charts/**",
        "src/components/ui/input.tsx",
        "src/components/ui/scroll-area.tsx",
        "src/types/**",
        "src/server/db/index.ts",
        "src/server/db/schema.ts",
        "src/components/ui/**",
      ],
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
})
