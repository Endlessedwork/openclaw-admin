"use client"

import { useState, useEffect } from "react"
import { Save } from "lucide-react"
import { trpc } from "@/lib/trpc/client"
import { toast } from "sonner"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"

interface ConfigEditorProps {
  readonly initialValue: string
}

export function ConfigEditor({ initialValue }: ConfigEditorProps) {
  const [value, setValue] = useState(initialValue)
  const [parseError, setParseError] = useState<string | null>(null)
  const utils = trpc.useUtils()

  useEffect(() => {
    setValue(initialValue)
  }, [initialValue])

  const patch = trpc.config.patch.useMutation({
    onSuccess: () => {
      toast.success("Configuration saved")
      utils.config.get.invalidate()
      setParseError(null)
    },
    onError: (err) => {
      toast.error(`Failed to save: ${err.message}`)
    },
  })

  const handleSave = () => {
    try {
      const parsed = JSON.parse(value)
      setParseError(null)
      patch.mutate({ patch: parsed })
    } catch {
      setParseError("Invalid JSON. Please fix syntax errors before saving.")
    }
  }

  const isDirty = value !== initialValue

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label>Configuration (JSON)</Label>
        <Button
          size="sm"
          className="gap-1.5"
          onClick={handleSave}
          disabled={patch.isPending || !isDirty}
        >
          <Save className="h-3.5 w-3.5" />
          {patch.isPending ? "Saving..." : "Save Changes"}
        </Button>
      </div>
      <Textarea
        value={value}
        onChange={(e) => {
          setValue(e.target.value)
          setParseError(null)
        }}
        rows={20}
        className="font-mono text-xs resize-y"
        placeholder="{}"
      />
      {parseError && (
        <p className="text-xs text-error">{parseError}</p>
      )}
      {isDirty && !parseError && (
        <p className="text-xs text-warning">Unsaved changes</p>
      )}
    </div>
  )
}
