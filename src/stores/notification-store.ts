import { create } from "zustand"

export type NotificationType = "success" | "error" | "warning" | "info"

export interface Notification {
  readonly id: string
  readonly type: NotificationType
  readonly title: string
  readonly description?: string
  readonly timestamp: string
  readonly read: boolean
}

interface NotificationState {
  readonly notifications: readonly Notification[]
  readonly unreadCount: number
}

interface NotificationActions {
  readonly addNotification: (notification: Omit<Notification, "id" | "timestamp" | "read">) => void
  readonly markAsRead: (id: string) => void
  readonly markAllAsRead: () => void
  readonly removeNotification: (id: string) => void
  readonly clearAll: () => void
}

type NotificationStore = NotificationState & NotificationActions

let notificationCounter = 0

export const useNotificationStore = create<NotificationStore>((set) => ({
  notifications: [],
  unreadCount: 0,

  addNotification: (notification) => {
    const id = `notification-${++notificationCounter}`
    const newNotification: Notification = {
      ...notification,
      id,
      timestamp: new Date().toISOString(),
      read: false,
    }
    set((state) => ({
      notifications: [newNotification, ...state.notifications].slice(0, 50),
      unreadCount: state.unreadCount + 1,
    }))
  },

  markAsRead: (id) =>
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
      unreadCount: Math.max(0, state.unreadCount - 1),
    })),

  markAllAsRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
      unreadCount: 0,
    })),

  removeNotification: (id) =>
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id),
      unreadCount: state.notifications.find((n) => n.id === id && !n.read)
        ? state.unreadCount - 1
        : state.unreadCount,
    })),

  clearAll: () => set({ notifications: [], unreadCount: 0 }),
}))
