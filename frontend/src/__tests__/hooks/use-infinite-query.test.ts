/**
 * Infinite Query Hook Unit Tests
 * useInfiniteAppointments ve useInfiniteServices hook'larının test'leri
 */
import { renderHook, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useInfiniteAppointments, useInfiniteServices, useFlattenInfiniteData } from "@/hooks/use-infinite-query";

// Mock API
jest.mock("@/lib/api", () => ({
  api: {
    appointments: {
      getAll: jest.fn(),
    },
    services: {
      getAll: jest.fn(),
    },
  },
}));

// Mock IntersectionObserver
global.IntersectionObserver = jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}));

import { api } from "@/lib/api";

const createTestQueryClient = () => new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
    },
  },
});

const wrapper = ({ children }: { children: React.ReactNode }) => (
  QueryClientProvider({ client: createTestQueryClient(), children })
);

describe("useInfiniteAppointments", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should fetch first page of appointments", async () => {
    const mockData = [
      { id: 1, serviceId: 1, customerId: 1, staffId: 1, appointmentDate: "2024-01-01", status: "PENDING" },
      { id: 2, serviceId: 2, customerId: 2, staffId: 2, appointmentDate: "2024-01-02", status: "CONFIRMED" },
    ];

    (api.appointments.getAll as jest.Mock).mockResolvedValue({
      data: {
        data: mockData,
        _metadata: { version: "1.0", timestamp: new Date().toISOString() },
      },
    });

    const { result } = renderHook(() => useInfiniteAppointments(), { wrapper });

    await act(async () => {
      // Wait for the query to resolve
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(result.current.data?.pages[0].data).toEqual(mockData);
    expect(result.current.data?.pages[0].pagination.page).toBe(1);
    expect(result.current.data?.pages[0].pagination.hasNext).toBe(false);
  });

  it("should handle pagination parameters", async () => {
    const params = { page: 1, limit: 5, search: "test" };

    (api.appointments.getAll as jest.Mock).mockResolvedValue({
      data: {
        data: [],
        _metadata: { version: "1.0", timestamp: new Date().toISOString() },
      },
    });

    const { result } = renderHook(() => useInfiniteAppointments(params), { wrapper });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(api.appointments.getAll).toHaveBeenCalled();
  });

  it("should provide next page function", async () => {
    const mockData = Array.from({ length: 15 }, (_, i) => ({
      id: i + 1,
      serviceId: 1,
      customerId: 1,
      staffId: 1,
      appointmentDate: "2024-01-01",
      status: "PENDING",
    }));

    (api.appointments.getAll as jest.Mock).mockResolvedValue({
      data: {
        data: mockData.slice(0, 10),
        _metadata: { version: "1.0", timestamp: new Date().toISOString() },
      },
    });

    const { result } = renderHook(() => useInfiniteAppointments({ limit: 10 }), { wrapper });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(result.current.hasNextPage).toBe(true);
    expect(typeof result.current.fetchNextPage).toBe("function");
  });
});

describe("useInfiniteServices", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should fetch first page of services", async () => {
    const mockData = [
      { id: 1, name: "Hair Cut", description: "Professional hair cut", price: 50, duration: 60, categoryId: 1, isActive: true },
      { id: 2, name: "Hair Color", description: "Hair coloring service", price: 100, duration: 120, categoryId: 1, isActive: true },
    ];

    (api.services.getAll as jest.Mock).mockResolvedValue({
      data: {
        data: mockData,
        _metadata: { version: "1.0", timestamp: new Date().toISOString() },
      },
    });

    const { result } = renderHook(() => useInfiniteServices(), { wrapper });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(result.current.data?.pages[0].data).toEqual(mockData);
    expect(result.current.data?.pages[0].pagination.page).toBe(1);
  });

  it("should handle service filtering parameters", async () => {
    const params = { limit: 8, search: "hair" };

    (api.services.getAll as jest.Mock).mockResolvedValue({
      data: {
        data: [],
        _metadata: { version: "1.0", timestamp: new Date().toISOString() },
      },
    });

    const { result } = renderHook(() => useInfiniteServices(params), { wrapper });

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(api.services.getAll).toHaveBeenCalled();
  });
});

describe("useFlattenInfiniteData", () => {
  it("should flatten paginated data", () => {
    const mockData = {
      pages: [
        {
          data: [
            { id: 1, name: "Item 1" },
            { id: 2, name: "Item 2" },
          ],
          pagination: { total: 5, page: 1, limit: 2, hasNext: true, hasPrev: false, totalPages: 3 },
        },
        {
          data: [
            { id: 3, name: "Item 3" },
            { id: 4, name: "Item 4" },
          ],
          pagination: { total: 5, page: 2, limit: 2, hasNext: true, hasPrev: true, totalPages: 3 },
        },
        {
          data: [
            { id: 5, name: "Item 5" },
          ],
          pagination: { total: 5, page: 3, limit: 2, hasNext: false, hasPrev: true, totalPages: 3 },
        },
      ],
    };

    const { result } = renderHook(() => useFlattenInfiniteData(mockData));

    expect(result.current.data).toEqual([
      { id: 1, name: "Item 1" },
      { id: 2, name: "Item 2" },
      { id: 3, name: "Item 3" },
      { id: 4, name: "Item 4" },
      { id: 5, name: "Item 5" },
    ]);
    expect(result.current.totalCount).toBe(5);
  });

  it("should handle empty data", () => {
    const { result } = renderHook(() => useFlattenInfiniteData(undefined));

    expect(result.current.data).toEqual([]);
    expect(result.current.totalCount).toBe(0);
  });

  it("should handle empty pages array", () => {
    const mockData = { pages: [] };
    const { result } = renderHook(() => useFlattenInfiniteData(mockData));

    expect(result.current.data).toEqual([]);
    expect(result.current.totalCount).toBe(0);
  });
});