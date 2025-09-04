/**
 * Pagination hook
 * Client-side ve server-side pagination için
 */
import { useState, useMemo, useCallback } from "react";

/**
 * Pagination options
 */
interface UsePaginationOptions {
  initialPage?: number;
  initialPageSize?: number;
  totalItems?: number;
}

/**
 * Pagination result
 */
interface PaginationResult {
  currentPage: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  startIndex: number;
  endIndex: number;
  goToPage: (page: number) => void;
  nextPage: () => void;
  previousPage: () => void;
  setPageSize: (size: number) => void;
  setTotalItems: (total: number) => void;
}

/**
 * Pagination hook
 */
export const usePagination = (
  options: UsePaginationOptions = {}
): PaginationResult => {
  const {
    initialPage = 1,
    initialPageSize = 10,
    totalItems: initialTotalItems = 0,
  } = options;

  const [currentPage, setCurrentPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [totalItems, setTotalItems] = useState(initialTotalItems);

  // Computed values
  const totalPages = useMemo(() => {
    return Math.ceil(totalItems / pageSize);
  }, [totalItems, pageSize]);

  const hasNextPage = useMemo(() => {
    return currentPage < totalPages;
  }, [currentPage, totalPages]);

  const hasPreviousPage = useMemo(() => {
    return currentPage > 1;
  }, [currentPage]);

  const startIndex = useMemo(() => {
    return (currentPage - 1) * pageSize;
  }, [currentPage, pageSize]);

  const endIndex = useMemo(() => {
    return Math.min(startIndex + pageSize - 1, totalItems - 1);
  }, [startIndex, pageSize, totalItems]);

  // Actions
  const goToPage = useCallback(
    (page: number) => {
      const validPage = Math.max(1, Math.min(page, totalPages));
      setCurrentPage(validPage);
    },
    [totalPages]
  );

  const nextPage = useCallback(() => {
    if (hasNextPage) {
      setCurrentPage(prev => prev + 1);
    }
  }, [hasNextPage]);

  const previousPage = useCallback(() => {
    if (hasPreviousPage) {
      setCurrentPage(prev => prev - 1);
    }
  }, [hasPreviousPage]);

  const handleSetPageSize = useCallback((size: number) => {
    setPageSize(size);
    // Page size değiştiğinde ilk sayfaya git
    setCurrentPage(1);
  }, []);

  const handleSetTotalItems = useCallback(
    (total: number) => {
      setTotalItems(total);
      // Total items değiştiğinde current page'i kontrol et
      const maxPage = Math.ceil(total / pageSize);
      if (currentPage > maxPage) {
        setCurrentPage(Math.max(1, maxPage));
      }
    },
    [currentPage, pageSize]
  );

  return {
    currentPage,
    pageSize,
    totalItems,
    totalPages,
    hasNextPage,
    hasPreviousPage,
    startIndex,
    endIndex,
    goToPage,
    nextPage,
    previousPage,
    setPageSize: handleSetPageSize,
    setTotalItems: handleSetTotalItems,
  };
};

/**
 * Client-side pagination hook
 * Array'i paginate eder
 */
export const useClientPagination = <T>(data: T[], pageSize: number = 10) => {
  const pagination = usePagination({
    initialPageSize: pageSize,
    totalItems: data.length,
  });

  // Update total items when data changes
  useMemo(() => {
    pagination.setTotalItems(data.length);
  }, [data.length, pagination]);

  // Get current page data
  const currentPageData = useMemo(() => {
    const start = pagination.startIndex;
    const end = start + pagination.pageSize;
    return data.slice(start, end);
  }, [data, pagination.startIndex, pagination.pageSize]);

  return {
    ...pagination,
    data: currentPageData,
    allData: data,
  };
};

export default usePagination;
