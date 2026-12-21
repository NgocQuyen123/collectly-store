"use client";

import { useEffect, useState } from "react";

const RESET_MS = 1600;

/** Sao chép vào clipboard; `copied` giữ khoá của mục vừa chép trong chốc lát để hiện "Đã chép". */
export function useClipboard() {
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(null), RESET_MS);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copy = (key: string, text: string) => {
    navigator.clipboard
      ?.writeText(text)
      .then(() => setCopied(key))
      .catch(() => undefined);
  };

  return { copied, copy };
}
