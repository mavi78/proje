/**
 * Debounced search hook
 * Kullanıcı input'unu debounce ederek performanslı arama sağlar
 */
import { useState, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useDebounce } from "./use-debounce";

/**
 * Debounced search hook
 * @param searchFn - Arama fonksiyonu
 * @param delay - Debounce delay (ms)
 * @param minLength - Minimum arama uzunluğu
 */
export const useDebouncedSearch = <T>(
  searchFn: (query: string) => Promise<T>,
  delay: number = 300,
  minLength: number = 2
) => {
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearchTerm = useDebounce(searchTerm, delay);

  const shouldSearch = useMemo(
    () => debouncedSearchTerm.length >= minLength,
    [debouncedSearchTerm, minLength]
  );

  const query = useQuery({
    queryKey: ["search", debouncedSearchTerm],
    queryFn: () => searchFn(debouncedSearchTerm),
    enabled: shouldSearch,
    staleTime: 5 * 60 * 1000, // 5 dakika
  });

  return {
    searchTerm,
    setSearchTerm,
    debouncedSearchTerm,
    results: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
};

export default useDebouncedSearch;
