/**
 * API client tests
 */
import axios from "axios";
import { apiClient, api } from "@/lib/api";

// Mock axios
jest.mock("axios");
const mockedAxios = axios as jest.Mocked<typeof axios>;

// Mock localStorage
const mockLocalStorage = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
};

Object.defineProperty(window, "localStorage", {
  value: mockLocalStorage,
});

// Mock window.location
delete (window as any).location;
window.location = { href: "" } as any;

describe("API Client", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLocalStorage.getItem.mockClear();
    mockLocalStorage.setItem.mockClear();
    mockLocalStorage.removeItem.mockClear();
  });

  describe("apiClient configuration", () => {
    it("should be configured with correct base URL and timeout", () => {
      expect(apiClient.defaults.baseURL).toBe("http://localhost:3001/api/v1");
      expect(apiClient.defaults.timeout).toBe(10000);
      expect(apiClient.defaults.headers["Content-Type"]).toBe(
        "application/json"
      );
    });
  });

  describe("Request interceptor", () => {
    it("should add authorization header when token exists", () => {
      mockLocalStorage.getItem.mockReturnValue("test-token");

      const config = {
        headers: {},
      };

      // Simulate request interceptor
      const interceptor = apiClient.interceptors.request.handlers[0];
      const result = interceptor.fulfilled(config as any);

      expect(result.headers.Authorization).toBe("Bearer test-token");
    });

    it("should not add authorization header when token does not exist", () => {
      mockLocalStorage.getItem.mockReturnValue(null);

      const config = {
        headers: {},
      };

      const interceptor = apiClient.interceptors.request.handlers[0];
      const result = interceptor.fulfilled(config as any);

      expect(result.headers.Authorization).toBeUndefined();
    });
  });

  describe("API endpoints", () => {
    describe("auth endpoints", () => {
      it("should call login endpoint", async () => {
        const mockResponse = {
          data: {
            data: {
              accessToken: "token",
              refreshToken: "refresh",
              user: { id: 1, email: "test@test.com" },
            },
          },
        };

        mockedAxios.post.mockResolvedValue(mockResponse);

        const credentials = { email: "test@test.com", password: "password" };
        const result = await api.auth.login(credentials);

        expect(mockedAxios.post).toHaveBeenCalledWith(
          "/auth/login",
          credentials
        );
        expect(result).toEqual(mockResponse);
      });

      it("should call register endpoint", async () => {
        const mockResponse = {
          data: {
            data: {
              user: { id: 1, email: "test@test.com" },
            },
          },
        };

        mockedAxios.post.mockResolvedValue(mockResponse);

        const userData = {
          firstName: "John",
          lastName: "Doe",
          email: "test@test.com",
          password: "password",
          phone: "1234567890",
        };

        const result = await api.auth.register(userData);

        expect(mockedAxios.post).toHaveBeenCalledWith(
          "/auth/register",
          userData
        );
        expect(result).toEqual(mockResponse);
      });
    });

    describe("appointment endpoints", () => {
      it("should call create appointment endpoint", async () => {
        const mockResponse = {
          data: {
            data: {
              id: 1,
              serviceId: 1,
              appointmentDate: "2024-01-01T10:00:00Z",
            },
          },
        };

        mockedAxios.post.mockResolvedValue(mockResponse);

        const appointmentData = {
          serviceId: 1,
          appointmentDate: "2024-01-01T10:00:00Z",
        };

        const result = await api.appointments.create(appointmentData);

        expect(mockedAxios.post).toHaveBeenCalledWith(
          "/appointments",
          appointmentData
        );
        expect(result).toEqual(mockResponse);
      });

      it("should call get appointments endpoint", async () => {
        const mockResponse = {
          data: {
            data: [
              { id: 1, serviceId: 1, appointmentDate: "2024-01-01T10:00:00Z" },
            ],
          },
        };

        mockedAxios.get.mockResolvedValue(mockResponse);

        const result = await api.appointments.getAll();

        expect(mockedAxios.get).toHaveBeenCalledWith("/appointments");
        expect(result).toEqual(mockResponse);
      });

      it("should call track appointment endpoint", async () => {
        const mockResponse = {
          data: {
            data: { id: 1, trackingNumber: "TRK123", status: "PENDING" },
          },
        };

        mockedAxios.get.mockResolvedValue(mockResponse);

        const result = await api.appointments.track("TRK123");

        expect(mockedAxios.get).toHaveBeenCalledWith(
          "/appointments/track/TRK123"
        );
        expect(result).toEqual(mockResponse);
      });

      it("should call get available slots endpoint with params", async () => {
        const mockResponse = {
          data: {
            data: [
              { time: "10:00", available: true },
              { time: "11:00", available: false },
            ],
          },
        };

        mockedAxios.get.mockResolvedValue(mockResponse);

        const params = {
          serviceId: 1,
          date: "2024-01-01",
          staffId: 2,
        };

        const result = await api.appointments.getAvailableSlots(params);

        expect(mockedAxios.get).toHaveBeenCalledWith(
          "/appointments/availability/slots",
          { params }
        );
        expect(result).toEqual(mockResponse);
      });
    });

    describe("service endpoints", () => {
      it("should call get all services endpoint", async () => {
        const mockResponse = {
          data: {
            data: [
              { id: 1, name: "Haircut", price: 50 },
              { id: 2, name: "Coloring", price: 100 },
            ],
          },
        };

        mockedAxios.get.mockResolvedValue(mockResponse);

        const result = await api.services.getAll();

        expect(mockedAxios.get).toHaveBeenCalledWith("/services");
        expect(result).toEqual(mockResponse);
      });

      it("should call get active services endpoint", async () => {
        const mockResponse = {
          data: {
            data: [{ id: 1, name: "Haircut", price: 50, isActive: true }],
          },
        };

        mockedAxios.get.mockResolvedValue(mockResponse);

        const result = await api.services.getActive();

        expect(mockedAxios.get).toHaveBeenCalledWith("/services/active");
        expect(result).toEqual(mockResponse);
      });
    });

    describe("user endpoints", () => {
      it("should call get profile endpoint", async () => {
        const mockResponse = {
          data: {
            data: { id: 1, firstName: "John", lastName: "Doe" },
          },
        };

        mockedAxios.get.mockResolvedValue(mockResponse);

        const result = await api.users.getProfile();

        expect(mockedAxios.get).toHaveBeenCalledWith("/users/profile");
        expect(result).toEqual(mockResponse);
      });

      it("should call update profile endpoint", async () => {
        const mockResponse = {
          data: {
            data: { id: 1, firstName: "Jane", lastName: "Doe" },
          },
        };

        mockedAxios.put.mockResolvedValue(mockResponse);

        const updateData = { firstName: "Jane" };
        const result = await api.users.updateProfile(updateData);

        expect(mockedAxios.put).toHaveBeenCalledWith(
          "/users/profile",
          updateData
        );
        expect(result).toEqual(mockResponse);
      });
    });
  });
});
