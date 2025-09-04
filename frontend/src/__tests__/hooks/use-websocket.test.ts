/**
 * WebSocket Hook Unit Tests
 * useWebSocket hook'unun test'leri
 */
import { renderHook, act } from "@testing-library/react";
import { useWebSocket } from "@/hooks/use-websocket";

// Mock socket.io-client
jest.mock("socket.io-client", () => ({
  io: jest.fn(() => ({
    on: jest.fn(),
    off: jest.fn(),
    emit: jest.fn(),
    connect: jest.fn(),
    disconnect: jest.fn(),
    connected: false,
  })),
}));

// Mock useAuthStore
jest.mock("@/stores/auth-store", () => ({
  useAuthStore: jest.fn(() => ({
    accessToken: "mock-token",
    isAuthenticated: true,
  })),
}));

import { io } from "socket.io-client";
import { useAuthStore } from "@/stores/auth-store";

describe("useWebSocket", () => {
  let mockSocket: {
    on: jest.Mock;
    off: jest.Mock;
    emit: jest.Mock;
    connect: jest.Mock;
    disconnect: jest.Mock;
    connected: boolean;
  };

  beforeEach(() => {
    jest.clearAllMocks();

    mockSocket = {
      on: jest.fn(),
      off: jest.fn(),
      emit: jest.fn(),
      connect: jest.fn(),
      disconnect: jest.fn(),
      connected: false,
    };

    (io as jest.Mock).mockReturnValue(mockSocket);
    (useAuthStore as jest.Mock).mockReturnValue({
      accessToken: "mock-token",
      isAuthenticated: true,
    });
  });

  it("should initialize with disconnected state", () => {
    const { result } = renderHook(() => useWebSocket());

    expect(result.current.connectionStatus).toBe("disconnected");
    expect(result.current.isConnected).toBe(false);
    expect(result.current.lastMessage).toBeNull();
  });

  it("should connect when authenticated", () => {
    renderHook(() => useWebSocket());

    expect(io).toHaveBeenCalledWith("http://localhost:3001", {
      auth: {
        token: "mock-token",
      },
      transports: ["websocket"],
      timeout: 10000,
      reconnection: false,
    });
  });

  it("should not connect when not authenticated", () => {
    (useAuthStore as jest.Mock).mockReturnValue({
      accessToken: null,
      isAuthenticated: false,
    });

    renderHook(() => useWebSocket());

    expect(io).not.toHaveBeenCalled();
  });

  it("should handle connection events", () => {
    mockSocket.connected = true;

    const { result } = renderHook(() => useWebSocket());

    // Simulate connect event
    act(() => {
      const connectHandler = mockSocket.on.mock.calls.find(
        (call: [string, (...args: unknown[]) => void]) => call[0] === "connect"
      )[1];
      connectHandler();
    });

    expect(result.current.connectionStatus).toBe("connected");
    expect(result.current.isConnected).toBe(true);
  });

  it("should handle disconnection events", () => {
    const { result } = renderHook(() => useWebSocket());

    // Simulate disconnect event
    act(() => {
      const disconnectHandler = mockSocket.on.mock.calls.find(
        (call: [string, (...args: unknown[]) => void]) => call[0] === "disconnect"
      )[1];
      disconnectHandler("io server disconnect");
    });

    expect(result.current.connectionStatus).toBe("disconnected");
    expect(result.current.isConnected).toBe(false);
  });

  it("should handle business events", () => {
    const { result } = renderHook(() => useWebSocket());

    const appointmentData = {
      id: 1,
      serviceId: 1,
      customerId: 1,
      staffId: 1,
      appointmentDate: "2024-01-01",
      status: "CONFIRMED",
    };

    // Simulate appointment-created event
    act(() => {
      const eventHandler = mockSocket.on.mock.calls.find(
        (call: [string, (...args: unknown[]) => void]) => call[0] === "appointment-created"
      )[1];
      eventHandler(appointmentData);
    });

    expect(result.current.lastMessage).toEqual({
      type: "appointment-created",
      data: appointmentData,
    });
  });

  it("should emit events when connected", () => {
    mockSocket.connected = true;
    const { result } = renderHook(() => useWebSocket());

    act(() => {
      result.current.emit("test-event", { data: "test" });
    });

    expect(mockSocket.emit).toHaveBeenCalledWith("test-event", { data: "test" });
  });

  it("should not emit events when not connected", () => {
    mockSocket.connected = false;
    const { result } = renderHook(() => useWebSocket());

    act(() => {
      result.current.emit("test-event", { data: "test" });
    });

    expect(mockSocket.emit).not.toHaveBeenCalled();
  });

  it("should handle custom event listeners", () => {
    const { result } = renderHook(() => useWebSocket());

    const mockHandler = jest.fn();

    act(() => {
      result.current.on("custom-event", mockHandler);
    });

    expect(mockSocket.on).toHaveBeenCalledWith("custom-event", mockHandler);
  });

  it("should handle event listener removal", () => {
    const { result } = renderHook(() => useWebSocket());

    const mockHandler = jest.fn();

    act(() => {
      result.current.off("custom-event", mockHandler);
    });

    expect(mockSocket.off).toHaveBeenCalledWith("custom-event", mockHandler);
  });

  it("should disconnect on unmount", () => {
    const { unmount } = renderHook(() => useWebSocket());

    unmount();

    expect(mockSocket.disconnect).toHaveBeenCalled();
  });

  it("should handle connection errors", () => {
    const { result } = renderHook(() => useWebSocket());

    // Simulate connect_error event
    act(() => {
      const errorHandler = mockSocket.on.mock.calls.find(
        (call: [string, (...args: unknown[]) => void]) => call[0] === "connect_error"
      )[1];
      errorHandler(new Error("Connection failed"));
    });

    expect(result.current.connectionStatus).toBe("error");
  });

  it("should handle authentication token changes", () => {
    let currentToken = "mock-token";

    (useAuthStore as jest.Mock).mockImplementation(() => ({
      accessToken: currentToken,
      isAuthenticated: true,
    }));

    const { rerender } = renderHook(() => useWebSocket());

    // Change token
    currentToken = "new-token";
    rerender();

    // Should create new connection with new token
    expect(io).toHaveBeenCalledTimes(2);
  });
});