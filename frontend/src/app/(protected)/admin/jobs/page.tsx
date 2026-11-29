import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminJobs } from "@/features/job";

export const metadata: Metadata = { title: "Jobs" };

// Suspense: filters and page are read from the URL with useSearchParams.
export default function AdminJobsPage() {
  return (
    <Suspense>
      <AdminJobs />
    </Suspense>
  );
}
