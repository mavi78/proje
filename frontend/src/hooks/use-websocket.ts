/**
 * WebSocket hooks
 * Real-time communication için Socket.io client
 */
import { useEffect, useRef, useState, useCallback } from "react";
import { useAuthStore } from "@/stores/auth-store";
import { queryClient } from "@/lib/query-client";

import { io, Socket } from "socket.io-client";

/**
 * WebSocket connection status
 */
export type ConnectionStatus =
  | "connecting"
  | "connected"
  | "disconnected"
  | "error";

/**
 * WebSocket event types
 */
export interface WebSocketEvents {
  "appointment-created": (data: any) => void;
  "appointment-updated": (data: any) => void;
  "appointment-status-changed": (data: any) => void;
  "staff-availability-changed": (data: any) => void;
  notification: (data: any) => void;
}

/**
 * WebSocket hook
 * Socket.io client connection ve event handling
 */
export const useWebSocket = () => {
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>("disconnected");
  const [lastMessage, setLastMessage] = useState<any>(null);
  const socketRef = useRef<Socket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 5;

  const accessToken = useAuthStore(state => state.token);
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);

  /**
   * WebSocket bağlantısını başlat
   */
  const connect = useCallback(() => {
    if (socketRef.current?.connected) {
      return;
    }

    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || "http://localhost:3001";

    setConnectionStatus("connecting");

    socketRef.current = io(wsUrl, {
      auth: {
        token: accessToken,
      },
      transports: ["websocket"],
      timeout: 10000,
      reconnection: false, // Manuel reconnection yapacağız
    });

    const socket = socketRef.current;

    // Connection events
    socket.on("connect", () => {
      console.log("✅ WebSocket connected");
      setConnectionStatus("connected");
      reconnectAttempts.current = 0;
    });

    socket.on("disconnect", reason => {
      console.log("❌ WebSocket disconnected:", reason);
      setConnectionStatus("disconnected");

      // Otomatik reconnect (eğer server tarafından disconnect edilmediyse)
      if (reason !== "io server disconnect" && isAuthenticated) {
        scheduleReconnect();
      }
    });

    socket.on("connect_error", error => {
      console.error("❌ WebSocket connection error:", error);
      setConnectionStatus("error");

      if (isAuthenticated) {
        scheduleReconnect();
      }
    });

    // Business events
    socket.on("appointment-created", data => {
      console.log("📅 New appointment created:", data);
      setLastMessage({ type: "appointment-created", data });

      // Cache'i invalidate et
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
    });

    socket.on("appointment-updated", data => {
      console.log("📅 Appointment updated:", data);
      setLastMessage({ type: "appointment-updated", data });

      // Specific appointment cache'ini güncelle
      queryClient.setQueryData(["appointments", data.id], data);
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
    });

    socket.on("appointment-status-changed", data => {
      console.log("📅 Appointment status changed:", data);
      setLastMessage({ type: "appointment-status-changed", data });

      // Cache'i invalidate et
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
    });

    socket.on("staff-availability-changed", data => {
      console.log("👥 Staff availability changed:", data);
      setLastMessage({ type: "staff-availability-changed", data });

      // Available slots cache'ini invalidate et
      queryClient.invalidateQueries({ queryKey: ["appointments", "slots"] });
    });

    socket.on("notification", data => {
      console.log("🔔 Notification received:", data);
      setLastMessage({ type: "notification", data });

      // TODO: Toast notification göster
    });
  }, [accessToken, isAuthenticated]);

  /**
   * Reconnection scheduler
   */
  const scheduleReconnect = useCallback(() => {
    if (reconnectAttempts.current >= maxReconnectAttempts) {
      console.log("❌ Max reconnect attempts reached");
      return;
    }

    const delay = Math.min(
      1000 * Math.pow(2, reconnectAttempts.current),
      30000
    );
    reconnectAttempts.current++;

    console.log(
      `🔄 Scheduling reconnect attempt ${reconnectAttempts.current} in ${delay}ms`
    );

    reconnectTimeoutRef.current = setTimeout(() => {
      if (isAuthenticated && !socketRef.current?.connected) {
        connect();
      }
    }, delay);
  }, [connect, isAuthenticated]);

  /**
   * WebSocket bağlantısını kapat
   */
  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }

    setConnectionStatus("disconnected");
    reconnectAttempts.current = 0;
  }, []);

  /**
   * Event emit
   */
  const emit = useCallback((event: string, data?: any) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit(event, data);
    } else {
      console.warn("⚠️ Cannot emit event, WebSocket not connected");
    }
  }, []);

  /**
   * Custom event listener
   */
  const on = useCallback((event: string, handler: (data: any) => void) => {
    if (socketRef.current) {
      socketRef.current.on(event, handler);
    }
  }, []);

  /**
   * Remove event listener
   */
  const off = useCallback((event: string, handler?: (data: any) => void) => {
    if (socketRef.current) {
      socketRef.current.off(event, handler);
    }
  }, []);

  // Authentication durumu değiştiğinde bağlantıyı yönet
  useEffect(() => {
    if (isAuthenticated && accessToken) {
      connect();
    } else {
      disconnect();
    }

    return () => {
      disconnect();
    };
  }, [isAuthenticated, accessToken, connect, disconnect]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    connectionStatus,
    lastMessage,
    isConnected: connectionStatus === "connected",
    connect,
    disconnect,
    emit,
    on,
    off,
  };
};

/**
 * Appointment events hook
 * Randevu ile ilgili WebSocket event'lerini dinler
 */
export const useAppointmentEvents = () => {
  const { on, off, isConnected } = useWebSocket();
  const [appointmentUpdates, setAppointmentUpdates] = useState<any[]>([]);

  useEffect(() => {
    if (!isConnected) return;

    const handleAppointmentCreated = (data: any) => {
      setAppointmentUpdates(prev => [
        ...prev,
        { type: "created", data, timestamp: Date.now() },
      ]);
    };

    const handleAppointmentUpdated = (data: any) => {
      setAppointmentUpdates(prev => [
        ...prev,
        { type: "updated", data, timestamp: Date.now() },
      ]);
    };

    const handleAppointmentStatusChanged = (data: unknown) => {
      setAppointmentUpdates(prev => [
        ...prev,
        { type: "status-changed", data, timestamp: Date.now() },
      ]);
    };

    on("appointment-created", handleAppointmentCreated);
    on("appointment-updated", handleAppointmentUpdated);
    on("appointment-status-changed", handleAppointmentStatusChanged);

    return () => {
      off("appointment-created", handleAppointmentCreated);
      off("appointment-updated", handleAppointmentUpdated);
      off("appointment-status-changed", handleAppointmentStatusChanged);
    };
  }, [isConnected, on, off]);

  const clearUpdates = useCallback(() => {
    setAppointmentUpdates([]);
  }, []);

  return {
    appointmentUpdates,
    clearUpdates,
    hasUpdates: appointmentUpdates.length > 0,
  };
};

/**
 * Notification events hook
 * Bildirim event'lerini dinler
 */
export const useNotificationEvents = () => {
  const { on, off, isConnected } = useWebSocket();
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    if (!isConnected) return;

    const handleNotification = (data: any) => {
      setNotifications(prev => [
        ...prev,
        { ...(data || {}), timestamp: Date.now(), read: false },
      ]);
    };

    on("notification", handleNotification);

    return () => {
      off("notification", handleNotification);
    };
  }, [isConnected, on, off]);

  const markAsRead = useCallback((notificationId: string) => {
    setNotifications(prev =>
      prev.map((notification: any) =>
        notification?.id === notificationId
          ? { ...notification, read: true }
          : notification
      )
    );
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const unreadCount = notifications.filter((n: any) => !n?.read).length;

  return {
    notifications,
    unreadCount,
    markAsRead,
    clearNotifications,
  };
};

export default useWebSocket;
