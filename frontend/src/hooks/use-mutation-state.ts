/**
 * Mutation state hook
 * TanStack Query mutation state'lerini takip eder
 */
import { useMutationState } from "@tanstack/react-query";
import { useMemo } from "react";

/**
 * Global mutation state hook
 * Tüm mutation'ların durumunu takip eder
 */
export const useGlobalMutationState = () => {
  const mutations = useMutationState();

  const mutationStats = useMemo(() => {
    const pending = mutations.filter(m => m.status === "pending").length;
    const success = mutations.filter(m => m.status === "success").length;
    const error = mutations.filter(m => m.status === "error").length;

    return {
      total: mutations.length,
      pending,
      success,
      error,
      isLoading: pending > 0,
      hasErrors: error > 0,
    };
  }, [mutations]);

  return {
    mutations,
    stats: mutationStats,
  };
};

/**
 * Specific mutation type state hook
 * Belirli bir mutation type'ının durumunu takip eder
 */
export const useMutationStateByType = (mutationKey: string[]) => {
  const mutations = useMutationState({
    filters: { mutationKey },
  });

  const latestMutation = useMemo(() => {
    return mutations[mutations.length - 1];
  }, [mutations]);

  return {
    mutations,
    latest: latestMutation,
    isLoading: latestMutation?.status === "pending",
    isSuccess: latestMutation?.status === "success",
    isError: latestMutation?.status === "error",
    error: latestMutation?.error,
    data: latestMutation?.data,
  };
};

/**
 * Appointment mutations state hook
 */
export const useAppointmentMutationState = () => {
  const createState = useMutationStateByType(["appointments", "create"]);
  const updateState = useMutationStateByType(["appointments", "update"]);
  const cancelState = useMutationStateByType(["appointments", "cancel"]);

  return {
    create: createState,
    update: updateState,
    cancel: cancelState,
    isLoading:
      createState.isLoading || updateState.isLoading || cancelState.isLoading,
    hasErrors:
      createState.isError || updateState.isError || cancelState.isError,
  };
};

/**
 * Auth mutations state hook
 */
export const useAuthMutationState = () => {
  const loginState = useMutationStateByType(["auth", "login"]);
  const registerState = useMutationStateByType(["auth", "register"]);
  const logoutState = useMutationStateByType(["auth", "logout"]);

  return {
    login: loginState,
    register: registerState,
    logout: logoutState,
    isLoading:
      loginState.isLoading || registerState.isLoading || logoutState.isLoading,
    hasErrors:
      loginState.isError || registerState.isError || logoutState.isError,
  };
};

export default useGlobalMutationState;
