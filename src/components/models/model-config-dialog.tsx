"use client"

import { useState } from "react"
import { trpc } from "@/lib/trpc/client"
import { toast } from "sonner"
import { FormDialog } from "@/components/shared/form-dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"

interface ModelConfigDialogProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly currentDefault?: string
  readonly currentFallbacks?: readonly string[]
}

export function ModelConfigDialog({
  open,
  onOpenChange,
  currentDefault = "",
  currentFallbacks = [],
}: ModelConfigDialogProps) {
  const [tab, setTab] = useState<"default" | "fallbacks">("default")
  const [defaultModel, setDefaultModel] = useState(currentDefault)
  const [fallbacks, setFallbacks] = useState(currentFallbacks.join(", "))
  const utils = trpc.useUtils()

  const setDefaultMutation = trpc.models.setDefault.useMutation({
    onSuccess: () => {
      toast.success("Default model updated")
      utils.models.list.invalidate()
      utils.models.status.invalidate()
      onOpenChange(false)
    },
    onError: (err) => {
      toast.error(`Failed to set default: ${err.message}`)
    },
  })

  const setFallbacksMutation = trpc.models.setFallbacks.useMutation({
    onSuccess: () => {
      toast.success("Fallback chain updated")
      utils.models.list.invalidate()
      utils.models.status.invalidate()
      onOpenChange(false)
    },
    onError: (err) => {
      toast.error(`Failed to set fallbacks: ${err.message}`)
    },
  })

  const handleSubmit = () => {
    if (tab === "default") {
      if (!defaultModel.trim()) return
      setDefaultMutation.mutate({ path: "agents.defaults.model.primary", value: defaultModel.trim() })
    } else {
      const fallbackList = fallbacks
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
      setFallbacksMutation.mutate({ path: "agents.defaults.model.fallbacks", value: fallbackList })
    }
  }

  const isPending = setDefaultMutation.isPending || setFallbacksMutation.isPending

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Model Configuration"
      description="Set default model and fallback chain."
      onSubmit={handleSubmit}
      submitLabel="Save"
      isPending={isPending}
    >
      <Tabs value={tab} onValueChange={(v) => setTab(v as "default" | "fallbacks")}>
        <TabsList className="mb-4">
          <TabsTrigger value="default">Default Model</TabsTrigger>
          <TabsTrigger value="fallbacks">Fallback Chain</TabsTrigger>
        </TabsList>

        <TabsContent value="default">
          <div className="space-y-2">
            <Label htmlFor="defaultModel">Default Model ID</Label>
            <Input
              id="defaultModel"
              placeholder="e.g., anthropic/claude-opus-4-6"
              value={defaultModel}
              onChange={(e) => setDefaultModel(e.target.value)}
              className="font-mono"
            />
            <p className="text-[10px] text-text-dim">
              Format: provider/model-id (e.g., anthropic/claude-opus-4-6)
            </p>
          </div>
        </TabsContent>

        <TabsContent value="fallbacks">
          <div className="space-y-2">
            <Label htmlFor="fallbacks">Fallback Models (comma-separated)</Label>
            <Input
              id="fallbacks"
              placeholder="openai/gpt-5.2, google/gemini-3-pro-preview"
              value={fallbacks}
              onChange={(e) => setFallbacks(e.target.value)}
              className="font-mono"
            />
            <p className="text-[10px] text-text-dim">
              Models will be tried in order when the primary model is unavailable.
            </p>
          </div>
        </TabsContent>
      </Tabs>
    </FormDialog>
  )
}
