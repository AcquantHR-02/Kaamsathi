import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminAuditLog } from "@/features/admin";

export const metadata: Metadata = { title: "Audit log" };

// Suspense: admin filter and page are read from the URL with useSearchParams.
export default function AuditLogPage() {
  return (
    <Suspense>
      <AdminAuditLog />
    </Suspense>
  );
}
