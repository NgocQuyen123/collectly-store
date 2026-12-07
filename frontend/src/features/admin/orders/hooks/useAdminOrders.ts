"use client";

import { useEffect, useState } from "react";
import { getAdminOrders, type AdminOrder } from "../../api";
import { ORDERS_PAGE_SIZE } from "../order-labels";

/** Danh sách đơn hàng admin: tìm kiếm (debounce 300ms), lọc thanh toán, phân trang, làm mới. */
export function useAdminOrders() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [paymentStatus, setPaymentStatusState] = useState("");
  const [page, setPage] = useState(1);
  const [reloadToken, setReloadToken] = useState(0);
  // Đang tải khi dữ liệu hiện có chưa ứng với bộ lọc/trang/lần làm mới hiện tại.
  const queryKey = `${search}|${paymentStatus}|${page}|${reloadToken}`;
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const loading = loadedKey !== queryKey;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    getAdminOrders({
      search: search || undefined,
      paymentStatus: paymentStatus || undefined,
      page,
      limit: ORDERS_PAGE_SIZE,
    })
      .then((result) => {
        if (!active) return;
        setOrders(result.data);
        setTotal(result.total);
        setError("");
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "Không tải được danh sách đơn hàng.");
      })
      .finally(() => {
        if (active) setLoadedKey(queryKey);
      });
    return () => {
      active = false;
    };
  }, [search, paymentStatus, page, queryKey]);

  return {
    orders,
    total,
    error,
    loading,
    page,
    paymentStatus,
    searchInput,
    setSearchInput,
    setPage,
    setPaymentStatus(value: string) {
      setPaymentStatusState(value);
      setPage(1);
    },
    submitSearch() {
      setSearch(searchInput.trim());
      setPage(1);
    },
    reload: () => setReloadToken((token) => token + 1),
  };
}
