/**
 * useLocalStorage hook tests
 */
import { renderHook, act } from "@testing-library/react";
import { useLocalStorage } from "@/hooks/use-local-storage";

// Mock localStorage
const mockLocalStorage = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};

Object.defineProperty(window, "localStorage", {
  value: mockLocalStorage,
});

// Mock console.error
const mockConsoleError = jest.spyOn(console, "error").mockImplementation();

describe("useLocalStorage", () => {
  beforeEach(() => {
    mockLocalStorage.getItem.mockClear();
    mockLocalStorage.setItem.mockClear();
    mockLocalStorage.removeItem.mockClear();
    mockConsoleError.mockClear();
  });

  afterAll(() => {
    mockConsoleError.mockRestore();
  });

  it("should return initial value when localStorage is empty", () => {
    mockLocalStorage.getItem.mockReturnValue(null);

    const { result } = renderHook(() => useLocalStorage("test-key", "initial"));

    expect(result.current[0]).toBe("initial");
    expect(mockLocalStorage.getItem).toHaveBeenCalledWith("test-key");
  });

  it("should return stored value from localStorage", () => {
    mockLocalStorage.getItem.mockReturnValue(JSON.stringify("stored-value"));

    const { result } = renderHook(() => useLocalStorage("test-key", "initial"));

    expect(result.current[0]).toBe("stored-value");
  });

  it("should set value in localStorage", () => {
    mockLocalStorage.getItem.mockReturnValue(null);

    const { result } = renderHook(() => useLocalStorage("test-key", "initial"));

    act(() => {
      result.current[1]("new-value");
    });

    expect(result.current[0]).toBe("new-value");
    expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
      "test-key",
      JSON.stringify("new-value")
    );
  });

  it("should handle function updater", () => {
    mockLocalStorage.getItem.mockReturnValue(JSON.stringify("initial"));

    const { result } = renderHook(() => useLocalStorage("test-key", ""));

    act(() => {
      result.current[1](prev => prev + "-updated");
    });

    expect(result.current[0]).toBe("initial-updated");
    expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
      "test-key",
      JSON.stringify("initial-updated")
    );
  });

  it("should remove value from localStorage", () => {
    mockLocalStorage.getItem.mockReturnValue(JSON.stringify("stored"));

    const { result } = renderHook(() => useLocalStorage("test-key", "initial"));

    act(() => {
      result.current[2](); // removeValue
    });

    expect(result.current[0]).toBe("initial");
    expect(mockLocalStorage.removeItem).toHaveBeenCalledWith("test-key");
  });

  it("should handle localStorage errors gracefully", () => {
    mockLocalStorage.getItem.mockImplementation(() => {
      throw new Error("localStorage error");
    });

    const { result } = renderHook(() =>
      useLocalStorage("test-key", "fallback")
    );

    expect(result.current[0]).toBe("fallback");
    expect(mockConsoleError).toHaveBeenCalled();
  });

  it("should handle setItem errors gracefully", () => {
    mockLocalStorage.getItem.mockReturnValue(null);
    mockLocalStorage.setItem.mockImplementation(() => {
      throw new Error("setItem error");
    });

    const { result } = renderHook(() => useLocalStorage("test-key", "initial"));

    act(() => {
      result.current[1]("new-value");
    });

    expect(mockConsoleError).toHaveBeenCalled();
  });

  it("should work with complex objects", () => {
    const complexObject = { id: 1, name: "test", nested: { value: true } };
    mockLocalStorage.getItem.mockReturnValue(JSON.stringify(complexObject));

    const { result } = renderHook(() => useLocalStorage("test-key", {}));

    expect(result.current[0]).toEqual(complexObject);

    const updatedObject = { ...complexObject, id: 2 };
    act(() => {
      result.current[1](updatedObject);
    });

    expect(result.current[0]).toEqual(updatedObject);
    expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
      "test-key",
      JSON.stringify(updatedObject)
    );
  });

  it("should handle storage events from other tabs", () => {
    mockLocalStorage.getItem.mockReturnValue(JSON.stringify("initial"));

    const { result } = renderHook(() => useLocalStorage("test-key", ""));

    // Simulate storage event from another tab
    const storageEvent = new StorageEvent("storage", {
      key: "test-key",
      newValue: JSON.stringify("updated-from-other-tab"),
    });

    act(() => {
      window.dispatchEvent(storageEvent);
    });

    expect(result.current[0]).toBe("updated-from-other-tab");
  });

  it("should ignore storage events for different keys", () => {
    mockLocalStorage.getItem.mockReturnValue(JSON.stringify("initial"));

    const { result } = renderHook(() => useLocalStorage("test-key", ""));

    const storageEvent = new StorageEvent("storage", {
      key: "different-key",
      newValue: JSON.stringify("should-not-update"),
    });

    act(() => {
      window.dispatchEvent(storageEvent);
    });

    expect(result.current[0]).toBe("initial");
  });
});
