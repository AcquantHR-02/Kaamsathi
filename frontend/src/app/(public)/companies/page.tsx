import { Suspense } from "react";
import type { Metadata } from "next";
import { CompanyDirectory } from "@/features/company";

export const metadata: Metadata = {
  title: "Companies hiring · Kaamsathi",
  description: "Verified companies hiring on Kaamsathi, with their open jobs and how fast they reply to applicants.",
};

export default function CompaniesPage() {
  // useSearchParams needs a Suspense boundary; the list shows its own skeletons right after.
  return (
    <Suspense>
      <CompanyDirectory />
    </Suspense>
  );
}
