import { describe, it, expect, beforeEach } from "vitest"
import { useNotificationStore } from "./notification-store"

describe("useNotificationStore", () => {
  beforeEach(() => {
    useNotificationStore.setState({
      notifications: [],
      unreadCount: 0,
    })
  })

  describe("initial state", () => {
    it("has empty notifications", () => {
      expect(useNotificationStore.getState().notifications).toEqual([])
    })

    it("has zero unread count", () => {
      expect(useNotificationStore.getState().unreadCount).toBe(0)
    })
  })

  describe("addNotification", () => {
    it("adds notification to front of list", () => {
      useNotificationStore.getState().addNotification({
        type: "info",
        title: "First",
      })
      useNotificationStore.getState().addNotification({
        type: "success",
        title: "Second",
      })

      const notifications = useNotificationStore.getState().notifications
      expect(notifications[0].title).toBe("Second")
      expect(notifications[1].title).toBe("First")
    })

    it("assigns unique ids", () => {
      useNotificationStore.getState().addNotification({ type: "info", title: "A" })
      useNotificationStore.getState().addNotification({ type: "info", title: "B" })

      const ids = useNotificationStore.getState().notifications.map((n) => n.id)
      expect(new Set(ids).size).toBe(2)
    })

    it("sets timestamp and read=false", () => {
      useNotificationStore.getState().addNotification({ type: "error", title: "Test" })

      const n = useNotificationStore.getState().notifications[0]
      expect(n.read).toBe(false)
      expect(n.timestamp).toBeTruthy()
    })

    it("increments unread count", () => {
      useNotificationStore.getState().addNotification({ type: "info", title: "A" })
      useNotificationStore.getState().addNotification({ type: "info", title: "B" })
      expect(useNotificationStore.getState().unreadCount).toBe(2)
    })

    it("caps at 50 notifications", () => {
      for (let i = 0; i < 55; i++) {
        useNotificationStore.getState().addNotification({ type: "info", title: `N${i}` })
      }
      expect(useNotificationStore.getState().notifications).toHaveLength(50)
    })

    it("includes optional description", () => {
      useNotificationStore.getState().addNotification({
        type: "warning",
        title: "Warning",
        description: "Something happened",
      })
      expect(useNotificationStore.getState().notifications[0].description).toBe(
        "Something happened"
      )
    })
  })

  describe("markAsRead", () => {
    it("marks specific notification as read", () => {
      useNotificationStore.getState().addNotification({ type: "info", title: "Test" })
      const id = useNotificationStore.getState().notifications[0].id

      useNotificationStore.getState().markAsRead(id)

      expect(useNotificationStore.getState().notifications[0].read).toBe(true)
      expect(useNotificationStore.getState().unreadCount).toBe(0)
    })

    it("does not affect other notifications", () => {
      useNotificationStore.getState().addNotification({ type: "info", title: "A" })
      useNotificationStore.getState().addNotification({ type: "info", title: "B" })

      const idB = useNotificationStore.getState().notifications[0].id
      useNotificationStore.getState().markAsRead(idB)

      expect(useNotificationStore.getState().notifications[1].read).toBe(false)
      expect(useNotificationStore.getState().unreadCount).toBe(1)
    })

    it("handles non-existent id gracefully", () => {
      useNotificationStore.getState().addNotification({ type: "info", title: "Test" })
      useNotificationStore.getState().markAsRead("non-existent")
      expect(useNotificationStore.getState().unreadCount).toBe(0)
    })
  })

  describe("markAllAsRead", () => {
    it("marks all as read and resets unread count", () => {
      useNotificationStore.getState().addNotification({ type: "info", title: "A" })
      useNotificationStore.getState().addNotification({ type: "info", title: "B" })

      useNotificationStore.getState().markAllAsRead()

      const state = useNotificationStore.getState()
      expect(state.unreadCount).toBe(0)
      expect(state.notifications.every((n) => n.read)).toBe(true)
    })
  })

  describe("removeNotification", () => {
    it("removes notification by id", () => {
      useNotificationStore.getState().addNotification({ type: "info", title: "A" })
      useNotificationStore.getState().addNotification({ type: "info", title: "B" })

      const id = useNotificationStore.getState().notifications[1].id
      useNotificationStore.getState().removeNotification(id)

      expect(useNotificationStore.getState().notifications).toHaveLength(1)
    })

    it("decrements unread count when removing unread notification", () => {
      useNotificationStore.getState().addNotification({ type: "info", title: "A" })
      const id = useNotificationStore.getState().notifications[0].id

      useNotificationStore.getState().removeNotification(id)
      expect(useNotificationStore.getState().unreadCount).toBe(0)
    })

    it("does not decrement unread count when removing read notification", () => {
      useNotificationStore.getState().addNotification({ type: "info", title: "A" })
      useNotificationStore.getState().addNotification({ type: "info", title: "B" })

      const id = useNotificationStore.getState().notifications[0].id
      useNotificationStore.getState().markAsRead(id)
      useNotificationStore.getState().removeNotification(id)

      expect(useNotificationStore.getState().unreadCount).toBe(1)
    })
  })

  describe("clearAll", () => {
    it("clears all notifications and unread count", () => {
      useNotificationStore.getState().addNotification({ type: "info", title: "A" })
      useNotificationStore.getState().addNotification({ type: "info", title: "B" })

      useNotificationStore.getState().clearAll()

      expect(useNotificationStore.getState().notifications).toHaveLength(0)
      expect(useNotificationStore.getState().unreadCount).toBe(0)
    })
  })
})
