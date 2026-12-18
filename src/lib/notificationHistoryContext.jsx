import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY_PREFIX = 'kinetra_notif_history_v1:';
const MAX_HISTORY_ITEMS = 60;

const NotificationHistoryContext = createContext({
  notifications: [],
  unreadCount: 0,
  addNotification: () => {},
  markAsRead: () => {},
  markAllAsRead: () => {},
  clearAllNotifications: () => {},
  setActiveUserId: () => {},
});

function readStoredHistory(storageKey) {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredHistory(storageKey, items) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(items));
  } catch {

  }
}

export function NotificationHistoryProvider({ children }) {
  const [activeUserId, setActiveUserId] = useState(null);
  const storageKey = `${STORAGE_KEY_PREFIX}${activeUserId || 'guest'}`;
  const [notifications, setNotifications] = useState(() => readStoredHistory(storageKey));

  useEffect(() => {
    setNotifications(readStoredHistory(storageKey));
  }, [storageKey]);

  const addNotification = useCallback(
    (item) => {
      if (!item || !item.message) return;
      setNotifications((prev) => {
        const entry = {
          id: item.id || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          type: item.type || 'info',
          title: item.title || 'Notifikasi',
          message: item.message,
          createdAt: item.createdAt || new Date().toISOString(),
          read: false,
        };
        const next = [entry, ...prev].slice(0, MAX_HISTORY_ITEMS);
        writeStoredHistory(storageKey, next);
        return next;
      });
    },
    [storageKey]
  );

  const markAsRead = useCallback(
    (id) => {
      setNotifications((prev) => {
        const next = prev.map((n) => (n.id === id ? { ...n, read: true } : n));
        writeStoredHistory(storageKey, next);
        return next;
      });
    },
    [storageKey]
  );

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => {
      const next = prev.map((n) => (n.read ? n : { ...n, read: true }));
      writeStoredHistory(storageKey, next);
      return next;
    });
  }, [storageKey]);

  const clearAllNotifications = useCallback(() => {
    setNotifications([]);
    writeStoredHistory(storageKey, []);
  }, [storageKey]);

  const unreadCount = useMemo(
    () => notifications.reduce((acc, n) => acc + (n.read ? 0 : 1), 0),
    [notifications]
  );

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      addNotification,
      markAsRead,
      markAllAsRead,
      clearAllNotifications,
      setActiveUserId,
    }),
    [notifications, unreadCount, addNotification, markAsRead, markAllAsRead, clearAllNotifications]
  );

  return (
    <NotificationHistoryContext.Provider value={value}>
      {children}
    </NotificationHistoryContext.Provider>
  );
}

export function useNotificationHistory() {
  return useContext(NotificationHistoryContext);
}
