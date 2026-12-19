"use client";

import { useEffect, useState } from "react";

/** Giá trị trễ `delay` ms sau lần đổi cuối (ô tìm kiếm / xem trước tiền: không gọi API mỗi phím). */
export function useDebouncedValue<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
