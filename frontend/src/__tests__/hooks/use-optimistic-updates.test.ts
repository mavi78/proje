/**
 * Optimistic Updates Hook Unit Tests
 * useOptimisticUpdates hook'unun test'leri
 */
import { renderHook, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useOptimisticUpdates } from "@/hooks/use-optimistic-updates";

// Mock QueryClient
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

describe("useOptimisticUpdates", () => {
  beforeEach(() => {
    const queryClient = createTestQueryClient();
    queryClient.clear();
  });

  describe("optimisticUpdate", () => {
    it("should update data optimistically and provide rollback", () => {
      const { result } = renderHook(() => useOptimisticUpdates(), { wrapper });

      const queryKey = ["test", "data"];
      const initialData = { id: 1, name: "Test" };
      const updatedData = { id: 1, name: "Updated Test" };

      // Set initial data
      const queryClient = createTestQueryClient();
      queryClient.setQueryData(queryKey, initialData);

      let rollback: (() => void) | undefined;

      act(() => {
        const { rollback: rb } = result.current.optimisticUpdate(
          queryKey,
          () => updatedData
        );
        rollback = rb;
      });

      // Check if data was updated
      expect(queryClient.getQueryData(queryKey)).toEqual(updatedData);

      // Rollback and check
      act(() => {
        rollback?.();
      });

      expect(queryClient.getQueryData(queryKey)).toEqual(initialData);
    });
  });

  describe("optimisticAdd", () => {
    it("should add item to the end of the list", () => {
      const { result } = renderHook(() => useOptimisticUpdates(), { wrapper });

      const queryKey = ["test", "list"];
      const initialData = [{ id: 1, name: "Item 1" }];
      const newItem = { id: 2, name: "Item 2" };

      const queryClient = createTestQueryClient();
      queryClient.setQueryData(queryKey, initialData);

      act(() => {
        result.current.optimisticAdd(queryKey, newItem);
      });

      const updatedData = queryClient.getQueryData(queryKey);
      expect(updatedData).toEqual([...initialData, newItem]);
    });

    it("should add item to the start of the list", () => {
      const { result } = renderHook(() => useOptimisticUpdates(), { wrapper });

      const queryKey = ["test", "list"];
      const initialData = [{ id: 1, name: "Item 1" }];
      const newItem = { id: 2, name: "Item 2" };

      const queryClient = createTestQueryClient();
      queryClient.setQueryData(queryKey, initialData);

      act(() => {
        result.current.optimisticAdd(queryKey, newItem, "start");
      });

      const updatedData = queryClient.getQueryData(queryKey);
      expect(updatedData).toEqual([newItem, ...initialData]);
    });
  });

  describe("optimisticRemove", () => {
    it("should remove item from list", () => {
      const { result } = renderHook(() => useOptimisticUpdates(), { wrapper });

      const queryKey = ["test", "list"];
      const initialData = [
        { id: 1, name: "Item 1" },
        { id: 2, name: "Item 2" },
        { id: 3, name: "Item 3" },
      ];

      const queryClient = createTestQueryClient();
      queryClient.setQueryData(queryKey, initialData);

      act(() => {
        result.current.optimisticRemove(queryKey, 2);
      });

      const updatedData = queryClient.getQueryData(queryKey);
      expect(updatedData).toEqual([
        { id: 1, name: "Item 1" },
        { id: 3, name: "Item 3" },
      ]);
    });
  });

  describe("optimisticUpdateItem", () => {
    it("should update specific item in list", () => {
      const { result } = renderHook(() => useOptimisticUpdates(), { wrapper });

      const queryKey = ["test", "list"];
      const initialData = [
        { id: 1, name: "Item 1", status: "active" },
        { id: 2, name: "Item 2", status: "active" },
      ];

      const queryClient = createTestQueryClient();
      queryClient.setQueryData(queryKey, initialData);

      act(() => {
        result.current.optimisticUpdateItem(queryKey, 2, (item) => ({
          ...item,
          status: "inactive",
        }));
      });

      const updatedData = queryClient.getQueryData(queryKey);
      expect(updatedData).toEqual([
        { id: 1, name: "Item 1", status: "active" },
        { id: 2, name: "Item 2", status: "inactive" },
      ]);
    });
  });

  describe("appointmentOptimistic", () => {
    it("should create appointment optimistically", () => {
      const { result } = renderHook(() => useOptimisticUpdates(), { wrapper });

      const queryKey = ["appointments"];
      const newAppointment = {
        serviceId: 1,
        staffId: 1,
        appointmentDate: "2024-01-01T10:00:00",
        notes: "Test appointment",
      };

      const queryClient = createTestQueryClient();
      queryClient.setQueryData(queryKey, []);

      act(() => {
        result.current.appointmentOptimistic.create(queryKey, newAppointment);
      });

      const updatedData = queryClient.getQueryData(queryKey) as Array<{ id: string; status: string; [key: string]: unknown }>;
      expect(updatedData).toHaveLength(1);
      expect(updatedData?.[0]).toMatchObject({
        ...newAppointment,
        status: "PENDING",
      });
      expect(updatedData?.[0].id).toMatch(/^temp-/);
    });

    it("should update appointment status optimistically", () => {
      const { result } = renderHook(() => useOptimisticUpdates(), { wrapper });

      const queryKey = ["appointments"];
      const initialData = [
        { id: 1, serviceId: 1, status: "PENDING", updatedAt: "2024-01-01T00:00:00" },
      ];

      const queryClient = createTestQueryClient();
      queryClient.setQueryData(queryKey, initialData);

      act(() => {
        result.current.appointmentOptimistic.updateStatus(queryKey, 1, "CONFIRMED");
      });

      const updatedData = queryClient.getQueryData(queryKey) as Array<{ status: string; updatedAt: string }>;
      expect(updatedData?.[0].status).toBe("CONFIRMED");
      expect(updatedData?.[0].updatedAt).not.toBe("2024-01-01T00:00:00");
    });
  });

  describe("profileOptimistic", () => {
    it("should update profile optimistically", () => {
      const { result } = renderHook(() => useOptimisticUpdates(), { wrapper });

      const queryKey = ["users", "profile"];
      const initialData = {
        id: 1,
        firstName: "John",
        lastName: "Doe",
        email: "john@example.com",
      };
      const updates = {
        firstName: "Jane",
        lastName: "Smith",
      };

      const queryClient = createTestQueryClient();
      queryClient.setQueryData(queryKey, initialData);

      act(() => {
        result.current.profileOptimistic.update(queryKey, updates);
      });

      const updatedData = queryClient.getQueryData(queryKey);
      expect(updatedData).toEqual({
        ...initialData,
        ...updates,
        updatedAt: expect.any(String),
      });
    });
  });
});