"use client"

import { useState } from "react"
import { Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { trpc } from "@/lib/trpc/client"
import { toast } from "sonner"

export function MessageComposer() {
  const [agentId, setAgentId] = useState("")
  const [message, setMessage] = useState("")
  const [sessionKey, setSessionKey] = useState("")

  const agentsQuery = trpc.agents.list.useQuery()

  const sendMutation = trpc.agents.sendMessage.useMutation({
    onSuccess: () => {
      toast.success("ส่งข้อความสำเร็จค่ะ")
      setMessage("")
      setSessionKey("")
    },
    onError: (error) => {
      toast.error(`ส่งข้อความไม่สำเร็จ: ${error.message}`)
    },
  })

  const handleSend = () => {
    if (!message.trim()) {
      toast.error("กรุณาพิมพ์ข้อความค่ะ")
      return
    }

    sendMutation.mutate({
      message: message.trim(),
      ...(agentId ? { agentId } : {}),
      ...(sessionKey.trim() ? { sessionKey: sessionKey.trim() } : {}),
    })
  }

  const agents = agentsQuery.data ?? []

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Agent</Label>
        {agentsQuery.isLoading ? (
          <Skeleton className="h-9" />
        ) : (
          <Select value={agentId} onValueChange={setAgentId}>
            <SelectTrigger>
              <SelectValue placeholder="Select agent (optional)" />
            </SelectTrigger>
            <SelectContent>
              {agents.map((agent) => (
                <SelectItem key={agent.id} value={agent.id}>
                  {agent.name ?? agent.id}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      <div className="space-y-2">
        <Label>Session Key (optional)</Label>
        <Input
          value={sessionKey}
          onChange={(e) => setSessionKey(e.target.value)}
          placeholder="e.g. my-session-123"
        />
      </div>

      <div className="space-y-2">
        <Label>Message</Label>
        <Textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Type your message here..."
          rows={5}
        />
      </div>

      <Button
        onClick={handleSend}
        disabled={!message.trim() || sendMutation.isPending}
        className="gap-2"
      >
        <Send className="h-4 w-4" />
        {sendMutation.isPending ? "Sending..." : "Send Message"}
      </Button>
    </div>
  )
}
