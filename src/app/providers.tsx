"use client"

import type { ReactNode } from "react"
import { TRPCProvider } from "@/lib/trpc/provider"
import { Toaster } from "@/components/ui/toast"

interface ProvidersProps {
  readonly children: ReactNode
}

export function Providers({ children }: ProvidersProps) {
  return (
    <TRPCProvider>
      {children}
      <Toaster />
    </TRPCProvider>
  )
}
