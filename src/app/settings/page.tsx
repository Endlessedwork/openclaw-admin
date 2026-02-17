"use client"

import { useState } from "react"
import {
  Settings,
  Moon,
  Sun,
  Monitor,
  Globe,
  Database,
  Shield,
  Plus,
  Pencil,
  Trash2,
  Wifi,
  RefreshCw,
  Check,
} from "lucide-react"
import { DashboardShell } from "@/components/layout/dashboard-shell"
import { PageContainer } from "@/components/layout/page-container"
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { FormDialog } from "@/components/shared/form-dialog"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { useUIStore } from "@/stores/ui-store"
import { trpc } from "@/lib/trpc/client"
import { toast } from "sonner"
import { cn } from "@/lib/utils/cn"

interface ProfileFormState {
  readonly name: string
  readonly url: string
  readonly token: string
  readonly isDefault: boolean
}

const emptyProfile: ProfileFormState = {
  name: "",
  url: "ws://127.0.0.1:18789",
  token: "",
  isDefault: false,
}

export default function SettingsPage() {
  const { theme, setTheme } = useUIStore()
  const utils = trpc.useUtils()

  // Profile dialog state
  const [profileDialogOpen, setProfileDialogOpen] = useState(false)
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null)
  const [profileForm, setProfileForm] = useState<ProfileFormState>(emptyProfile)

  // Delete dialog state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deletingProfileId, setDeletingProfileId] = useState<string | null>(null)

  // Test connection state
  const [testingProfileUrl, setTestingProfileUrl] = useState<string | null>(null)

  // Queries
  const profilesQuery = trpc.profiles.list.useQuery()

  // Mutations
  const createProfile = trpc.profiles.create.useMutation({
    onSuccess: () => {
      toast.success("Profile created successfully")
      utils.profiles.list.invalidate()
      setProfileDialogOpen(false)
    },
    onError: (err) => toast.error(`Failed to create profile: ${err.message}`),
  })

  const updateProfile = trpc.profiles.update.useMutation({
    onSuccess: () => {
      toast.success("Profile updated successfully")
      utils.profiles.list.invalidate()
      setProfileDialogOpen(false)
      setEditingProfileId(null)
    },
    onError: (err) => toast.error(`Failed to update profile: ${err.message}`),
  })

  const deleteProfile = trpc.profiles.delete.useMutation({
    onSuccess: () => {
      toast.success("Profile deleted")
      utils.profiles.list.invalidate()
      setDeleteDialogOpen(false)
      setDeletingProfileId(null)
    },
    onError: (err) => toast.error(`Failed to delete profile: ${err.message}`),
  })

  // Theme persistence
  const setPreference = trpc.preferences.set.useMutation({
    onError: (err) => toast.error(`Failed to save preference: ${err.message}`),
  })

  const handleThemeChange = (newTheme: "dark" | "light" | "system") => {
    setTheme(newTheme)
    setPreference.mutate({ key: "theme", value: newTheme })
  }

  const handleOpenCreateDialog = () => {
    setEditingProfileId(null)
    setProfileForm(emptyProfile)
    setProfileDialogOpen(true)
  }

  const handleOpenEditDialog = (profile: { id: string; name: string; url: string }) => {
    setEditingProfileId(profile.id)
    setProfileForm({
      name: profile.name,
      url: profile.url,
      token: "",
      isDefault: false,
    })
    setProfileDialogOpen(true)
  }

  const handleSubmitProfile = () => {
    if (editingProfileId) {
      updateProfile.mutate({
        id: editingProfileId,
        name: profileForm.name || undefined,
        url: profileForm.url || undefined,
        token: profileForm.token || undefined,
        isDefault: profileForm.isDefault || undefined,
      })
    } else {
      createProfile.mutate({
        name: profileForm.name,
        url: profileForm.url,
        token: profileForm.token,
        isDefault: profileForm.isDefault,
      })
    }
  }

  const handleDeleteProfile = (id: string) => {
    setDeletingProfileId(id)
    setDeleteDialogOpen(true)
  }

  const handleTestConnection = async () => {
    setTestingProfileUrl("testing")
    try {
      await utils.gateway.status.fetch()
      toast.success("Connection successful!")
    } catch {
      toast.error("Connection failed. Check URL and token.")
    } finally {
      setTestingProfileUrl(null)
    }
  }

  const updateFormField = (field: keyof ProfileFormState, value: string | boolean) => {
    setProfileForm((prev) => ({ ...prev, [field]: value }))
  }

  const isMutating = createProfile.isPending || updateProfile.isPending

  return (
    <DashboardShell>
      <PageContainer title="Settings" description="Manager dashboard settings">
        <div className="space-y-6 max-w-2xl">
          {/* Gateway Profiles */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Globe className="h-4 w-4 text-primary" />
                    Gateway Profiles
                  </CardTitle>
                  <CardDescription>Manage gateway connection profiles</CardDescription>
                </div>
                <Button size="sm" className="gap-1.5" onClick={handleOpenCreateDialog}>
                  <Plus className="h-3.5 w-3.5" />
                  Add Profile
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {profilesQuery.isLoading && (
                <div className="space-y-2">
                  <Skeleton className="h-14" />
                  <Skeleton className="h-14" />
                </div>
              )}

              {profilesQuery.isError && (
                <div className="text-center py-4">
                  <p className="text-sm text-text-muted mb-2">Failed to load profiles</p>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => profilesQuery.refetch()}
                    className="gap-1.5"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Retry
                  </Button>
                </div>
              )}

              {profilesQuery.data?.length === 0 && (
                <p className="text-sm text-text-dim text-center py-4">
                  No profiles configured. Add one to connect to a gateway.
                </p>
              )}

              {profilesQuery.data?.map((profile) => (
                <div
                  key={profile.id}
                  className="flex items-center justify-between rounded-lg border border-border px-4 py-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{profile.name}</span>
                      {profile.isDefault && (
                        <Badge variant="info" className="text-[10px]">
                          Default
                        </Badge>
                      )}
                    </div>
                    <span className="text-xs text-text-muted font-mono">{profile.url}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleOpenEditDialog(profile)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteProfile(profile.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-error" />
                    </Button>
                  </div>
                </div>
              ))}

              <Button
                variant="secondary"
                size="sm"
                className="gap-1.5 mt-2"
                onClick={handleTestConnection}
                disabled={testingProfileUrl !== null}
              >
                <Wifi className="h-3.5 w-3.5" />
                {testingProfileUrl ? "Testing..." : "Test Connection"}
              </Button>
            </CardContent>
          </Card>

          {/* Appearance */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Moon className="h-4 w-4 text-primary" />
                Appearance
              </CardTitle>
              <CardDescription>Customize the dashboard appearance</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                {([
                  { id: "dark" as const, icon: Moon, label: "Dark" },
                  { id: "light" as const, icon: Sun, label: "Light" },
                  { id: "system" as const, icon: Monitor, label: "System" },
                ]).map((option) => (
                  <button
                    key={option.id}
                    onClick={() => handleThemeChange(option.id)}
                    className={cn(
                      "flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm transition-colors",
                      theme === option.id
                        ? "border-primary bg-primary-muted text-primary"
                        : "border-border text-text-muted hover:border-border-hover"
                    )}
                  >
                    <option.icon className="h-4 w-4" />
                    {option.label}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Database */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-4 w-4 text-primary" />
                Database
              </CardTitle>
              <CardDescription>Local database configuration</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between rounded-lg border border-border px-4 py-2.5">
                <span className="text-sm">Database Type</span>
                <Badge variant="secondary">SQLite</Badge>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border px-4 py-2.5">
                <span className="text-sm">Location</span>
                <span className="text-xs font-mono text-text-muted">./data/manager.db</span>
              </div>
            </CardContent>
          </Card>

          {/* Security */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-primary" />
                Security
              </CardTitle>
              <CardDescription>Dashboard security settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-xs font-medium text-text-muted block mb-1.5">
                  Dashboard Auth Token
                </label>
                <Input type="password" defaultValue="configured" disabled />
                <p className="text-xs text-text-dim mt-1">
                  Required to access the Manager dashboard
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Profile Create/Edit Dialog */}
        <FormDialog
          open={profileDialogOpen}
          onOpenChange={setProfileDialogOpen}
          title={editingProfileId ? "Edit Profile" : "New Gateway Profile"}
          description={
            editingProfileId
              ? "Update the connection profile settings"
              : "Add a new gateway connection profile"
          }
          onSubmit={handleSubmitProfile}
          submitLabel={editingProfileId ? "Update" : "Create"}
          isPending={isMutating}
        >
          <div className="space-y-3">
            <div>
              <Label className="text-xs">Profile Name</Label>
              <Input
                placeholder="e.g. Local Dev"
                value={profileForm.name}
                onChange={(e) => updateFormField("name", e.target.value)}
              />
            </div>
            <div>
              <Label className="text-xs">Gateway URL</Label>
              <Input
                placeholder="ws://127.0.0.1:18789"
                value={profileForm.url}
                onChange={(e) => updateFormField("url", e.target.value)}
              />
            </div>
            <div>
              <Label className="text-xs">Auth Token</Label>
              <Input
                type="password"
                placeholder={editingProfileId ? "Leave blank to keep current" : "Enter token"}
                value={profileForm.token}
                onChange={(e) => updateFormField("token", e.target.value)}
              />
            </div>
          </div>
        </FormDialog>

        {/* Delete Confirmation */}
        <ConfirmDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          title="Delete Profile"
          description="Are you sure you want to delete this gateway profile? This action cannot be undone."
          onConfirm={() => {
            if (deletingProfileId) {
              deleteProfile.mutate({ id: deletingProfileId })
            }
          }}
          isPending={deleteProfile.isPending}
        />
      </PageContainer>
    </DashboardShell>
  )
}
