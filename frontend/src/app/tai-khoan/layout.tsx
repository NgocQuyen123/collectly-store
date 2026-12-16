import { Suspense } from "react";
import { LoadingMessage } from "@/components/feedback";
import { AccountLayout } from "@/features/users/account-layout";

export default function Layout({ children }: LayoutProps<"/tai-khoan">) {
  return (
    <Suspense fallback={<LoadingMessage />}>
      <AccountLayout>
        <Suspense fallback={<LoadingMessage />}>{children}</Suspense>
      </AccountLayout>
    </Suspense>
  );
}
