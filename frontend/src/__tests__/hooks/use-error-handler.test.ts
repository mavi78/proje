/**
 * useErrorHandler hook tests
 */
import { renderHook } from "@testing-library/react";
import { AxiosError } from "axios";
import { useErrorHandler } from "@/hooks/use-error-handler";

// Mock console methods
const mockConsoleError = jest.spyOn(console, "error").mockImplementation();
const mockConsoleWarn = jest.spyOn(console, "warn").mockImplementation();

describe("useErrorHandler", () => {
  beforeEach(() => {
    mockConsoleError.mockClear();
    mockConsoleWarn.mockClear();
  });

  afterAll(() => {
    mockConsoleError.mockRestore();
    mockConsoleWarn.mockRestore();
  });

  describe("parseError", () => {
    it("should parse AxiosError correctly", () => {
      const { result } = renderHook(() => useErrorHandler());

      const axiosError = new AxiosError("Request failed");
      axiosError.response = {
        status: 400,
        data: { message: "Bad request", statusCode: 400 },
      } as any;

      const errorInfo = result.current.parseError(axiosError);

      expect(errorInfo).toEqual({
        message: "Geçersiz istek. Lütfen bilgilerinizi kontrol edin.",
        code: undefined,
        statusCode: 400,
        details: { message: "Bad request", statusCode: 400 },
      });
    });

    it("should parse JavaScript Error correctly", () => {
      const { result } = renderHook(() => useErrorHandler());

      const jsError = new Error("Something went wrong");
      const errorInfo = result.current.parseError(jsError);

      expect(errorInfo).toEqual({
        message: "Something went wrong",
        details: jsError,
      });
    });

    it("should parse string error correctly", () => {
      const { result } = renderHook(() => useErrorHandler());

      const errorInfo = result.current.parseError("String error");

      expect(errorInfo).toEqual({
        message: "String error",
      });
    });

    it("should handle unknown error types", () => {
      const { result } = renderHook(() => useErrorHandler());

      const errorInfo = result.current.parseError({ unknown: "error" });

      expect(errorInfo).toEqual({
        message: "Bilinmeyen bir hata oluştu",
        details: { unknown: "error" },
      });
    });
  });

  describe("getErrorSeverity", () => {
    it("should return correct severity for different status codes", () => {
      const { result } = renderHook(() => useErrorHandler());

      expect(
        result.current.getErrorSeverity({ message: "test", statusCode: 500 })
      ).toBe("critical");
      expect(
        result.current.getErrorSeverity({ message: "test", statusCode: 400 })
      ).toBe("warning");
      expect(
        result.current.getErrorSeverity({ message: "test", statusCode: 300 })
      ).toBe("info");
      expect(result.current.getErrorSeverity({ message: "test" })).toBe(
        "error"
      );
    });
  });

  describe("handleError", () => {
    it("should handle error and log it", () => {
      const { result } = renderHook(() => useErrorHandler());

      const error = new Error("Test error");
      const errorInfo = result.current.handleError(error, "Test context");

      expect(mockConsoleError).toHaveBeenCalledWith(
        "[ERROR] Test context:",
        expect.objectContaining({
          message: "Test error",
        })
      );

      expect(errorInfo.message).toBe("Test error");
    });
  });

  describe("withErrorHandling", () => {
    it("should wrap function and handle errors", async () => {
      const { result } = renderHook(() => useErrorHandler());

      const failingFunction = jest
        .fn()
        .mockRejectedValue(new Error("Async error"));
      const wrappedFunction = result.current.withErrorHandling(
        failingFunction,
        "Test async"
      );

      const returnValue = await wrappedFunction("arg1", "arg2");

      expect(failingFunction).toHaveBeenCalledWith("arg1", "arg2");
      expect(returnValue).toBeNull();
      expect(mockConsoleError).toHaveBeenCalled();
    });

    it("should return result on success", async () => {
      const { result } = renderHook(() => useErrorHandler());

      const successFunction = jest.fn().mockResolvedValue("success");
      const wrappedFunction = result.current.withErrorHandling(successFunction);

      const returnValue = await wrappedFunction();

      expect(returnValue).toBe("success");
    });
  });

  describe("withRetry", () => {
    it("should retry failed function", async () => {
      const { result } = renderHook(() => useErrorHandler());

      const failingFunction = jest
        .fn()
        .mockRejectedValueOnce(new Error("First fail"))
        .mockRejectedValueOnce(new Error("Second fail"))
        .mockResolvedValue("success");

      const wrappedFunction = result.current.withRetry(failingFunction, 3, 100);

      const returnValue = await wrappedFunction();

      expect(failingFunction).toHaveBeenCalledTimes(3);
      expect(returnValue).toBe("success");
    });

    it("should return null after max retries", async () => {
      const { result } = renderHook(() => useErrorHandler());

      const failingFunction = jest
        .fn()
        .mockRejectedValue(new Error("Always fails"));
      const wrappedFunction = result.current.withRetry(failingFunction, 2, 100);

      const returnValue = await wrappedFunction();

      expect(failingFunction).toHaveBeenCalledTimes(2);
      expect(returnValue).toBeNull();
      expect(mockConsoleError).toHaveBeenCalled();
    });
  });
});
