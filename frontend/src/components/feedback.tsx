export function ErrorMessage({ children }: { children: string }) {
  return (
    <p role="alert" className="feedback feedback-error">
      {children}
    </p>
  );
}

export function LoadingMessage() {
  return <p className="feedback">Đang tải dữ liệu…</p>;
}
