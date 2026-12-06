import type { Metadata } from "next";
import { CompanyPage } from "@/features/company";
import { CompanyJobs } from "@/features/job";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "Company · Kaamsathi" };

export default async function CompanyProfilePage({ params }: Props) {
  const { id } = await params;
  return <CompanyPage id={id} jobs={<CompanyJobs companyId={id} />} />;
}
