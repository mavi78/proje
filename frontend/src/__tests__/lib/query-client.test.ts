/**
 * Query client unit tests
 * TanStack Query client konfigürasyonunun test'leri
 */
import {
  queryClient,
  queryKeys,
  handleQueryError,
  invalidateQueries,
} from "@/lib/query-client";
import { AxiosError } from "axios";
import { beforeEach } from "node:test";
import { afterEach } from "node:test";

// Mock console methods
const consoleSpy = {
  error: jest.spyOn(console, "error").mockImplementation(() => {}),
  log: jest.spyOn(console, "log").mockImplementation(() => {}),
};

describe("Query Client", () => {
  afterEach(() => {
    queryClient.clear();
    jest.clearAllMocks();
  });

  afterAll(() => {
    consoleSpy.error.mockRestore();
    consoleSpy.log.mockRestore();
  });

  describe("Query Client Configuration", () => {
    it("should have correct default options", () => {
      const defaultOptions = queryClient.getDefaultOptions();

      expect(defaultOptions.queries?.staleTime).toBe(5 * 60 * 1000); // 5 minutes
      expect(defaultOptions.queries?.gcTime).toBe(10 * 60 * 1000); // 10 minutes
      expect(defaultOptions.queries?.refetchOnWindowFocus).toBe(true);
      expect(defaultOptions.queries?.refetchOnReconnect).toBe(true);
      expect(defaultOptions.queries?.refetchOnMount).toBe(true);
      expect(defaultOptions.queries?.networkMode).toBe("online");
    });

    it("should have retry logic configured", () => {
      const retryFn = queryClient.getDefaultOptions().queries?.retry as (
        failureCount: number,
        error: Error
      ) => boolean;

      // Test client error (4xx) - should not retry
      const clientError = new AxiosError("Bad Request");
      clientError.response = { status: 400 } as any;
      expect(retryFn(1, clientError)).toBe(false);

      // Test server error (5xx) - should retry
      const serverError = new AxiosError("Internal Server Error");
      serverError.response = { status: 500 } as any;
      expect(retryFn(1, serverError)).toBe(true);

      // Test max retries
      expect(retryFn(3, serverError)).toBe(false);
    });

    it("should have retry delay configured", () => {
      const retryDelayFn = queryClient.getDefaultOptions().queries
        ?.retryDelay as Function;

      // Test exponential backoff
      expect(retryDelayFn(0)).toBe(1000); // 1 second
      expect(retryDelayFn(1)).toBe(2000); // 2 seconds
      expect(retryDelayFn(2)).toBe(4000); // 4 seconds

      // Test max delay
      expect(retryDelayFn(10)).toBe(30000); // 30 seconds max
    });
  });

  describe("Query Keys", () => {
    it("should generate correct auth query keys", () => {
      expect(queryKeys.auth.profile()).toEqual(["auth", "profile"]);
    });

    it("should generate correct user query keys", () => {
      expect(queryKeys.users.all()).toEqual(["users"]);
      expect(queryKeys.users.profile()).toEqual(["users", "profile"]);
      expect(queryKeys.users.byId(123)).toEqual(["users", 123]);
    });

    it("should generate correct appointment query keys", () => {
      expect(queryKeys.appointments.all()).toEqual(["appointments"]);
      expect(queryKeys.appointments.today()).toEqual(["appointments", "today"]);
      expect(queryKeys.appointments.pending()).toEqual([
        "appointments",
        "pending",
      ]);
      expect(queryKeys.appointments.byId(456)).toEqual(["appointments", 456]);
      expect(queryKeys.appointments.track("TRK123")).toEqual([
        "appointments",
        "track",
        "TRK123",
      ]);
      expect(queryKeys.appointments.availableSlots(1, "2024-01-15", 2)).toEqual(
        [
          "appointments",
          "slots",
          { serviceId: 1, date: "2024-01-15", staffId: 2 },
        ]
      );
    });

    it("should generate correct service query keys", () => {
      expect(queryKeys.services.all()).toEqual(["services"]);
      expect(queryKeys.services.active()).toEqual(["services", "active"]);
      expect(queryKeys.services.byId(789)).toEqual(["services", 789]);
      expect(queryKeys.services.categories.all()).toEqual([
        "service-categories",
      ]);
      expect(queryKeys.services.categories.active()).toEqual([
        "service-categories",
        "active",
      ]);
    });

    it("should generate correct staff query keys", () => {
      expect(queryKeys.staff.all()).toEqual(["staff"]);
      expect(queryKeys.staff.dashboard()).toEqual(["staff", "dashboard"]);
      expect(queryKeys.staff.workingHours(101)).toEqual([
        "staff",
        101,
        "working-hours",
      ]);
    });
  });

  describe("Error Handling", () => {
    it("should handle AxiosError correctly", () => {
      const axiosError = new AxiosError("Request failed");
      axiosError.response = {
        status: 404,
        data: { message: "Not found" },
      } as any;

      const result = handleQueryError(axiosError);

      expect(consoleSpy.error).toHaveBeenCalled();
      expect(result).toBe("Not found");
    });

    it("should handle AxiosError without response data", () => {
      const axiosError = new AxiosError("Network error");
      axiosError.response = { status: 500 } as any;

      const result = handleQueryError(axiosError);

      expect(result).toBe("Bir hata oluştu");
    });

    it("should handle unknown error", () => {
      const unknownError = { message: "Unknown error" };

      const result = handleQueryError(unknownError);

      expect(result).toBe("Beklenmeyen bir hata oluştu");
    });
  });

  describe("Cache Invalidation", () => {
    beforeEach(() => {
      // Mock queryClient methods
      jest
        .spyOn(queryClient, "invalidateQueries")
        .mockImplementation(() => Promise.resolve());
    });

    it("should invalidate appointment queries", () => {
      invalidateQueries.afterAppointmentMutation();

      expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
        queryKey: queryKeys.appointments.all(),
      });
      expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
        queryKey: queryKeys.appointments.today(),
      });
      expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
        queryKey: queryKeys.appointments.pending(),
      });
      expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
        queryKey: queryKeys.staff.dashboard(),
      });
    });

    it("should invalidate user queries", () => {
      invalidateQueries.afterUserMutation();

      expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
        queryKey: queryKeys.users.all(),
      });
      expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
        queryKey: queryKeys.users.profile(),
      });
    });

    it("should invalidate service queries", () => {
      invalidateQueries.afterServiceMutation();

      expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
        queryKey: queryKeys.services.all(),
      });
      expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
        queryKey: queryKeys.services.active(),
      });
    });

    it("should invalidate auth queries", () => {
      invalidateQueries.afterAuthMutation();

      expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
        queryKey: queryKeys.auth.profile(),
      });
      expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
        queryKey: queryKeys.users.profile(),
      });
    });
  });

  describe("Query Client Methods", () => {
    it("should set and get query data", () => {
      const testData = { id: 1, name: "Test" };
      const queryKey = ["test"];

      queryClient.setQueryData(queryKey, testData);
      const retrievedData = queryClient.getQueryData(queryKey);

      expect(retrievedData).toEqual(testData);
    });

    it("should remove queries", () => {
      const testData = { id: 1, name: "Test" };
      const queryKey = ["test"];

      queryClient.setQueryData(queryKey, testData);
      expect(queryClient.getQueryData(queryKey)).toEqual(testData);

      queryClient.removeQueries({ queryKey });
      expect(queryClient.getQueryData(queryKey)).toBeUndefined();
    });

    it("should clear all cache", () => {
      const testData1 = { id: 1, name: "Test1" };
      const testData2 = { id: 2, name: "Test2" };

      queryClient.setQueryData(["test1"], testData1);
      queryClient.setQueryData(["test2"], testData2);

      expect(queryClient.getQueryData(["test1"])).toEqual(testData1);
      expect(queryClient.getQueryData(["test2"])).toEqual(testData2);

      queryClient.clear();

      expect(queryClient.getQueryData(["test1"])).toBeUndefined();
      expect(queryClient.getQueryData(["test2"])).toBeUndefined();
    });
  });
});
