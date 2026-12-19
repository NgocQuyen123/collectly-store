"use client";

import { useEffect, useEffectEvent, useId, type ReactNode } from "react";

type AdminModalProps = {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  /** `true` = rộng 768px, `"xl"` = rộng 1024px (vd hộp chọn ảnh). */
  wide?: boolean | "xl";
};

/** Các hộp thoại đang mở, hộp mở sau ở cuối: phím Esc chỉ đóng hộp trên cùng khi mở chồng nhau. */
const openModals: symbol[] = [];

/** Hộp thoại kiểu WordPress (thông báo xác nhận, form nhỏ). */
export function AdminModal({ title, onClose, children, footer, wide }: AdminModalProps) {
  const titleId = useId();
  useEffect(() => {
    // Khoá cuộn trang nền khi hộp thoại đang mở.
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const close = useEffectEvent(() => onClose());
  useEffect(() => {
    const id = Symbol("admin-modal");
    openModals.push(id);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && openModals[openModals.length - 1] === id) close();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      openModals.splice(openModals.indexOf(id), 1);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`max-h-[90vh] w-full overflow-y-auto bg-white text-[13px] shadow-xl ${wide === "xl" ? "max-w-5xl" : wide ? "max-w-3xl" : "max-w-lg"}`}
      >
        <header className="flex items-center justify-between border-b border-[#dcdcde] px-5 py-3">
          <h2 id={titleId} className="text-[15px] font-semibold">
            {title}
          </h2>
          <button
            type="button"
            aria-label="Đóng"
            onClick={onClose}
            className="text-xl text-[#646970] hover:text-[#1d2327]"
          >
            ×
          </button>
        </header>
        <div className="space-y-3 px-5 py-4">{children}</div>
        {footer && (
          <footer className="flex justify-end gap-2 border-t border-[#dcdcde] bg-[#f6f7f7] px-5 py-3">{footer}</footer>
        )}
      </section>
    </div>
  );
}
