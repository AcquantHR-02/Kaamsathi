import { Suspense } from "react";
import type { Metadata } from "next";
import { JobSearch } from "@/features/job";

export const metadata: Metadata = {
  title: "Find jobs · Kaamsathi",
  description: "Search live jobs across India. Every company shows how fast it replies to applicants.",
};

export default function JobsPage() {
  // useSearchParams needs a Suspense boundary; the search shows its own skeletons right after.
  return (
    <Suspense>
      <JobSearch />
    </Suspense>
  );
}
