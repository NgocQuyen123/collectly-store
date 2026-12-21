"use client";

import { useCallback, useEffect, useEffectEvent, useState } from "react";

type QueryState<T> = { key: string; data?: T; error?: string };

/**
 * Tải dữ liệu theo `key`: đổi key (bộ lọc, trang…) thì tải lại; `reload()` để làm mới.
 * Không setState đồng bộ trong effect: "đang tải" suy ra từ việc dữ liệu đã có khớp key hiện tại chưa.
 * `key = null` → không tải (vd: chưa đăng nhập).
 */
export function useApiQuery<T>(key: string | null, fetcher: () => Promise<T>) {
  const [reloadToken, setReloadToken] = useState(0);
  const [state, setState] = useState<QueryState<T>>({ key: "" });
  const fullKey = key === null ? null : `${key}#${reloadToken}`;
  const load = useEffectEvent(() => fetcher());

  useEffect(() => {
    if (fullKey === null) return;
    let active = true;
    load()
      .then((data) => {
        if (active) setState({ key: fullKey, data });
      })
      .catch((cause: unknown) => {
        if (active) setState({ key: fullKey, error: cause instanceof Error ? cause.message : "Không tải được dữ liệu." });
      });
    return () => {
      active = false;
    };
  }, [fullKey]);

  const reload = useCallback(() => setReloadToken((value) => value + 1), []);
  const current = state.key === fullKey;
  // Giữ dữ liệu cũ trong lúc tải lại để giao diện không nhấp nháy.
  return {
    data: state.data,
    error: current ? state.error : undefined,
    loading: fullKey !== null && !current,
    reload,
    /** Ghi đè dữ liệu tại chỗ sau thao tác (không cần gọi lại API). */
    setData: (data: T) => setState((previous) => ({ ...previous, data })),
  };
}
