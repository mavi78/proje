/**
 * WebSocket Provider
 * WebSocket bağlantısını uygulama genelinde yönetir
 */
"use client";

import React, { createContext, useContext, ReactNode } from "react";
import { useWebSocket } from "@/hooks/use-websocket";

interface WebSocketContextType {
  connectionStatus: string;
  lastMessage: any;
  isConnected: boolean;
  connect: () => void;
  disconnect: () => void;
  emit: (event: string, data?: any) => void;
  on: (event: string, handler: (data: any) => void) => void;
  off: (event: string, handler?: (data: any) => void) => void;
}

const WebSocketContext = createContext<WebSocketContextType | null>(null);

interface WebSocketProviderProps {
  children: ReactNode;
}

/**
 * WebSocket Provider Component
 * WebSocket hook'unu context olarak sağlar
 */
export function WebSocketProvider({ children }: WebSocketProviderProps) {
  const webSocket = useWebSocket();

  return (
    <WebSocketContext.Provider value={webSocket}>
      {children}
    </WebSocketContext.Provider>
  );
}

/**
 * WebSocket context hook'u
 * Component'lerde WebSocket'e erişim sağlar
 */
export function useWebSocketContext() {
  const context = useContext(WebSocketContext);
  if (!context) {
    throw new Error("useWebSocketContext must be used within WebSocketProvider");
  }
  return context;
}

export default WebSocketProvider;