/**
 * Custom hooks index
 * Tüm custom hook'ları export eder
 */

// Authentication hooks
export {
  useProfile,
  useLogin,
  useRegister,
  useLogout,
  useUpdateProfile,
  useRefreshToken,
  useAuthStatus,
  useUserPermissions,
  useRequireAuth,
  useAuthActions,
} from "./use-auth";

// Appointment hooks
export {
  useAppointments,
  useTodayAppointments,
  usePendingAppointments,
  useAppointment,
  useTrackAppointment,
  useAvailableSlots,
  useCreateAppointment,
  useApproveAppointment,
  useCancelAppointment,
  useAppointmentActions,
} from "./use-appointments";

// Service hooks
export {
  useServices,
  useActiveServices,
  useService,
  useServiceCategories,
  useActiveServiceCategories,
  useServicesByCategory,
  usePopularServices,
  useServicesByPriceRange,
  useServicesByDuration,
  useSearchServices,
  useServiceData,
} from "./use-services";

// Error handling hooks
export { useErrorHandler } from "./use-error-handler";

// Query error hooks
export { useQueryError } from "./use-query-error";

// Optimistic updates hooks
export { useOptimisticUpdates } from "./use-optimistic-updates";

// Infinite query hooks
export {
  useInfiniteAppointments,
  useInfiniteServices,
  useInfiniteScroll,
  useFlattenInfiniteData,
} from "./use-infinite-query";

// Debounced query hooks
export {
  useDebounce,
  useDebouncedSearch,
  useDebouncedServiceSearch,
  useDebouncedAppointmentSearch,
  useDebouncedFilters,
  useFilteredAppointments,
  useFilteredServices,
} from "./use-debounced-query";

// WebSocket hooks
export {
  useWebSocket,
  useAppointmentEvents,
  useNotificationEvents,
} from "./use-websocket";

// Cache management hooks
export {
  useCacheManagement,
  useAppointmentCache,
  useServiceCache,
  useUserCache,
} from "./use-cache-management";

// Animation hooks (existing)
export { usePageAnimation } from "./useAnimations";
export { useReducedMotion } from "./useReducedMotion";

// Utility hooks
export { useCacheInvalidation } from "./use-cache-invalidation";
export {
  useGlobalMutationState,
  useMutationStateByType,
  useAppointmentMutationState,
  useAuthMutationState,
} from "./use-mutation-state";
export { useLocalStorage } from "./use-local-storage";
export { usePagination, useClientPagination } from "./use-pagination";
