import { useId, type ReactNode } from "react";

type SlideOverProps = {
  title: ReactNode;
  subtitle?: ReactNode;
  onClose: () => void;
  children: ReactNode;
};

/** Panel trượt từ phải; bấm nền tối hoặc nút × để đóng. */
export function SlideOver({ title, subtitle, onClose, children }: SlideOverProps) {
  const titleId = useId();
  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="h-full w-full max-w-xl overflow-y-auto bg-white shadow-xl"
      >
        <header className="sticky top-0 flex items-start justify-between border-b border-[#dcdcde] bg-white px-6 py-5">
          <div>
            <h2 id={titleId} className="text-lg font-semibold">
              {title}
            </h2>
            {subtitle && <p className="mt-1 text-xs text-[#646970]">{subtitle}</p>}
          </div>
          <button
            type="button"
            aria-label="Đóng chi tiết"
            onClick={onClose}
            className="rounded p-1 text-xl text-[#646970] hover:bg-[#f0f0f1]"
          >
            ×
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
