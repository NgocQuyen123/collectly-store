import { Suspense } from "react";
import { LoadingMessage } from "@/components/feedback";
import { VerifyEmailPage } from "@/features/auth/verify-email-page";

export default function Page() {
  return (
    <Suspense fallback={<LoadingMessage />}>
      <VerifyEmailPage />
    </Suspense>
  );
}
