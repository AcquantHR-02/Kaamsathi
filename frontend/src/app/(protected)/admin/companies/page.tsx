import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminCompanies } from "@/features/company";

export const metadata: Metadata = { title: "Companies" };

// Suspense: tab, search and page are read from the URL with useSearchParams.
export default function AdminCompaniesPage() {
  return (
    <Suspense>
      <AdminCompanies />
    </Suspense>
  );
}
