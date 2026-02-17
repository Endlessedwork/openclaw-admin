"use client"

import { useState } from "react"
import { trpc } from "@/lib/trpc/client"
import { toast } from "sonner"
import { FormDialog } from "@/components/shared/form-dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

type ScheduleKind = "cron" | "every" | "at"
type DeliveryType = "announce" | "webhook" | "none"

interface CronCreateDialogProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
}

const initialState = {
  name: "",
  scheduleKind: "cron" as ScheduleKind,
  expression: "0 * * * *",
  intervalMs: "300000",
  timestamp: "",
  message: "",
  delivery: "announce" as DeliveryType,
  agentId: "",
}

export function CronCreateDialog({ open, onOpenChange }: CronCreateDialogProps) {
  const [form, setForm] = useState(initialState)
  const utils = trpc.useUtils()

  const create = trpc.cron.create.useMutation({
    onSuccess: () => {
      toast.success(`Cron job "${form.name}" created`)
      utils.cron.list.invalidate()
      setForm(initialState)
      onOpenChange(false)
    },
    onError: (error) => {
      toast.error(`Failed to create cron job: ${error.message}`)
    },
  })

  const updateField = <K extends keyof typeof initialState>(
    key: K,
    value: typeof initialState[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const buildSchedule = () => {
    if (form.scheduleKind === "cron") {
      return { kind: "cron" as const, expression: form.expression }
    }
    if (form.scheduleKind === "every") {
      return { kind: "every" as const, intervalMs: Number(form.intervalMs) }
    }
    return { kind: "at" as const, timestamp: form.timestamp }
  }

  const handleSubmit = () => {
    if (!form.name.trim() || !form.message.trim()) return
    create.mutate({
      name: form.name.trim(),
      schedule: buildSchedule(),
      message: form.message.trim(),
      delivery: form.delivery,
      ...(form.agentId.trim() ? { agentId: form.agentId.trim() } : {}),
    })
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) setForm(initialState)
        onOpenChange(isOpen)
      }}
      title="Create Cron Job"
      description="Schedule an automated task."
      onSubmit={handleSubmit}
      submitLabel="Create"
      isPending={create.isPending}
    >
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="name">Name</Label>
          <Input
            id="name"
            placeholder="e.g., Morning Brief"
            value={form.name}
            onChange={(e) => updateField("name", e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label>Schedule Type</Label>
          <Select
            value={form.scheduleKind}
            onValueChange={(val) => updateField("scheduleKind", val as ScheduleKind)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="cron">Cron Expression</SelectItem>
              <SelectItem value="every">Interval (ms)</SelectItem>
              <SelectItem value="at">One-time (timestamp)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {form.scheduleKind === "cron" && (
          <div className="space-y-2">
            <Label htmlFor="expression">Cron Expression</Label>
            <Input
              id="expression"
              placeholder="0 7 * * *"
              value={form.expression}
              onChange={(e) => updateField("expression", e.target.value)}
              className="font-mono"
            />
          </div>
        )}

        {form.scheduleKind === "every" && (
          <div className="space-y-2">
            <Label htmlFor="intervalMs">Interval (milliseconds)</Label>
            <Input
              id="intervalMs"
              type="number"
              placeholder="300000"
              value={form.intervalMs}
              onChange={(e) => updateField("intervalMs", e.target.value)}
            />
            <p className="text-[10px] text-text-dim">
              {Number(form.intervalMs) >= 60000
                ? `= ${Math.floor(Number(form.intervalMs) / 60000)} minute(s)`
                : `= ${Number(form.intervalMs) / 1000} second(s)`}
            </p>
          </div>
        )}

        {form.scheduleKind === "at" && (
          <div className="space-y-2">
            <Label htmlFor="timestamp">Date & Time</Label>
            <Input
              id="timestamp"
              type="datetime-local"
              value={form.timestamp}
              onChange={(e) => updateField("timestamp", e.target.value)}
            />
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="message">Message</Label>
          <Textarea
            id="message"
            placeholder="Task description for the agent..."
            value={form.message}
            onChange={(e) => updateField("message", e.target.value)}
            rows={3}
            className="resize-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Delivery</Label>
            <Select
              value={form.delivery}
              onValueChange={(val) => updateField("delivery", val as DeliveryType)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="announce">Announce</SelectItem>
                <SelectItem value="webhook">Webhook</SelectItem>
                <SelectItem value="none">None</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="agentId">Agent ID (optional)</Label>
            <Input
              id="agentId"
              placeholder="e.g., home"
              value={form.agentId}
              onChange={(e) => updateField("agentId", e.target.value)}
            />
          </div>
        </div>
      </div>
    </FormDialog>
  )
}
