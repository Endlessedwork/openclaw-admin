"use client"

import { useState } from "react"
import { Brain, Search, FolderTree, FileText, RefreshCw, Loader2 } from "lucide-react"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { PageContainer } from "@/components/layout/page-container"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { StatCard } from "@/components/shared/stat-card"
import { trpc } from "@/lib/trpc/client"
import { toast } from "sonner"

export default function MemoryPage() {
  const [search, setSearch] = useState("")
  const [debouncedQuery, setDebouncedQuery] = useState("")
  const [selectedAgent, setSelectedAgent] = useState<string | undefined>(undefined)
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null)
  const utils = trpc.useUtils()

  // Queries
  const statusQuery = trpc.memory.status.useQuery()
  const agentsQuery = trpc.agents.list.useQuery()
  const searchQuery = trpc.memory.search.useQuery(
    { query: debouncedQuery, agentId: selectedAgent },
    { enabled: debouncedQuery.length > 0 }
  )

  // Mutations
  const reindexMutation = trpc.memory.reindex.useMutation({
    onSuccess: () => {
      toast.success("Reindex started successfully")
      utils.memory.status.invalidate()
    },
    onError: (err) => toast.error(`Reindex failed: ${err.message}`),
  })

  const handleSearchChange = (value: string) => {
    setSearch(value)
    if (debounceTimer) clearTimeout(debounceTimer)
    const timer = setTimeout(() => {
      setDebouncedQuery(value.trim())
    }, 400)
    setDebounceTimer(timer)
  }

  const handleAgentSelect = (agentId: string | undefined) => {
    setSelectedAgent(agentId)
    if (debouncedQuery) {
      utils.memory.search.invalidate()
    }
  }

  const memoryStatus = statusQuery.data as {
    indexed?: number
    size?: number
    lastIndexed?: string
  } | null

  const formatTimeAgo = (isoDate: string): string => {
    const diff = Date.now() - new Date(isoDate).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return "just now"
    if (mins < 60) return `${mins}m ago`
    const hours = Math.floor(mins / 60)
    if (hours < 24) return `${hours}h ago`
    return `${Math.floor(hours / 24)}d ago`
  }

  const searchResults = searchQuery.data as
    | readonly { content: string; source: string; score: number }[]
    | undefined

  return (
    <DashboardShell>
      <PageContainer
        title="Memory"
        description="Agent memory browser and search"
        actions={
          <Button
            variant="secondary"
            size="sm"
            className="gap-1.5"
            onClick={() => reindexMutation.mutate()}
            disabled={reindexMutation.isPending}
          >
            {reindexMutation.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            Reindex
          </Button>
        }
      >
        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          {statusQuery.isLoading ? (
            <>
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
            </>
          ) : (
            <>
              <StatCard
                title="Indexed Documents"
                value={memoryStatus?.indexed ?? 0}
                icon={FileText}
              />
              <StatCard
                title="Memory Size"
                value={
                  memoryStatus?.size
                    ? `${(memoryStatus.size / (1024 * 1024)).toFixed(1)} MB`
                    : "—"
                }
                icon={Brain}
              />
              <StatCard
                title="Last Indexed"
                value={
                  memoryStatus?.lastIndexed
                    ? formatTimeAgo(memoryStatus.lastIndexed)
                    : "Never"
                }
                icon={RefreshCw}
              />
            </>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Search */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2">
                  <Search className="h-4 w-4 text-primary" />
                  Semantic Search
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="relative mb-4">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-text-dim" />
                  <Input
                    placeholder="Search memories..."
                    value={search}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    className="pl-9"
                  />
                </div>

                {searchQuery.isLoading && (
                  <div className="space-y-2">
                    <Skeleton className="h-16" />
                    <Skeleton className="h-16" />
                    <Skeleton className="h-16" />
                  </div>
                )}

                {searchQuery.isError && (
                  <div className="text-center py-4">
                    <p className="text-sm text-text-muted mb-2">Search failed</p>
                    <p className="text-xs text-text-dim mb-3">
                      {searchQuery.error.message}
                    </p>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => searchQuery.refetch()}
                      className="gap-1.5"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Retry
                    </Button>
                  </div>
                )}

                {debouncedQuery && searchResults && searchResults.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs text-text-muted">
                      {searchResults.length} results for &quot;{debouncedQuery}&quot;
                    </p>
                    {searchResults.map((result, i) => (
                      <div
                        key={i}
                        className="rounded-lg border border-border p-3 hover:bg-surface-hover transition-colors"
                      >
                        <p className="text-sm mb-1">{result.content}</p>
                        <p className="text-xs text-text-muted">
                          From {result.source} - Relevance:{" "}
                          {result.score.toFixed(2)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {debouncedQuery &&
                  searchResults &&
                  searchResults.length === 0 &&
                  !searchQuery.isLoading && (
                    <p className="text-xs text-text-dim text-center py-8">
                      No results found for &quot;{debouncedQuery}&quot;
                    </p>
                  )}

                {!debouncedQuery && !searchQuery.isLoading && (
                  <p className="text-xs text-text-dim text-center py-8">
                    Enter a query to search agent memories
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Agent Filter */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2">
                <FolderTree className="h-4 w-4 text-primary" />
                Agents
              </CardTitle>
            </CardHeader>
            <CardContent>
              {agentsQuery.isLoading ? (
                <div className="space-y-1">
                  <Skeleton className="h-7 w-16" />
                  <Skeleton className="h-7 w-20" />
                  <Skeleton className="h-7 w-14" />
                </div>
              ) : (
                <div className="flex flex-wrap gap-1 mb-3">
                  <Badge
                    variant={selectedAgent === undefined ? "default" : "secondary"}
                    className="cursor-pointer text-[10px]"
                    onClick={() => handleAgentSelect(undefined)}
                  >
                    All
                  </Badge>
                  {agentsQuery.data?.map((agent) => (
                    <Badge
                      key={agent.id}
                      variant={selectedAgent === agent.id ? "default" : "secondary"}
                      className="cursor-pointer text-[10px]"
                      onClick={() => handleAgentSelect(agent.id)}
                    >
                      {agent.identity?.emoji ?? ""} {agent.name}
                    </Badge>
                  ))}
                </div>
              )}

              {agentsQuery.isError && (
                <div className="text-center py-2">
                  <p className="text-xs text-text-muted mb-2">Failed to load agents</p>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => agentsQuery.refetch()}
                    className="gap-1.5"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Retry
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </PageContainer>
    </DashboardShell>
  )
}
