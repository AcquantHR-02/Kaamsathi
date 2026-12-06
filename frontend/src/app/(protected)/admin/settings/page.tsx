import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminAccountSettings } from "@/features/admin";

export const metadata: Metadata = { title: "Account settings" };

// Suspense: the open section is read from the URL with useSearchParams.
export default function AdminSettingsPage() {
  return (
    <Suspense>
      <AdminAccountSettings />
    </Suspense>
  );
}
