/**
 * Debounce hook
 * Değer değişikliklerini belirtilen süre kadar geciktirir
 */
import { useState, useEffect } from "react";

/**
 * Debounce hook
 * @param value - Debounce edilecek değer
 * @param delay - Gecikme süresi (ms)
 */
export const useDebounce = <T>(value: T, delay: number): T => {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
};

export default useDebounce;
