export function ErrorMessage({ children }: { children: string }) {
  return (
    <p role="alert" className="feedback feedback-error">
      {children}
    </p>
  );
}

export function SuccessMessage({ children }: { children: string }) {
  return (
    <p role="status" className="feedback feedback-success">
      {children}
    </p>
  );
}

export function InfoMessage({ children }: { children: React.ReactNode }) {
  return <div className="feedback feedback-info">{children}</div>;
}

export function LoadingMessage({ label = "Đang tải dữ liệu…" }: { label?: string }) {
  return <p className="feedback">{label}</p>;
}
