import { Suspense } from "react";
import { LoadingMessage } from "@/components/feedback";
import { RegisterPage } from "@/features/auth/register-page";

export default function Page() {
  return (
    <Suspense fallback={<LoadingMessage />}>
      <RegisterPage />
    </Suspense>
  );
}
