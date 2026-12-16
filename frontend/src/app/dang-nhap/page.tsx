import { Suspense } from "react";
import { LoadingMessage } from "@/components/feedback";
import { LoginPage } from "@/features/auth/login-page";

export default function Page() {
  return (
    <Suspense fallback={<LoadingMessage />}>
      <LoginPage />
    </Suspense>
  );
}
