import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminPayments } from "@/features/payment";

export const metadata: Metadata = { title: "Payments" };

// Suspense: tab and page are read from the URL with useSearchParams.
export default function AdminPaymentsPage() {
  return (
    <Suspense>
      <AdminPayments />
    </Suspense>
  );
}
