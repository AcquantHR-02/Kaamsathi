import type { Metadata } from "next";
import { JobPage } from "@/features/job";
import { BACKEND_URL } from "@/lib/server/session";

type Props = { params: Promise<{ id: string }> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Server-side title for shared links (WhatsApp / search previews). The page itself loads on the client like
// every other screen; a failed lookup just falls back to a generic title.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  if (!UUID.test(id)) return { title: "Job · Kaamsathi" };
  try {
    const res = await fetch(`${BACKEND_URL}/api/jobs/${id}`, { next: { revalidate: 300 } });
    if (!res.ok) return { title: "Job not open · Kaamsathi" };
    const { job } = (await res.json()) as { job: { title: string; company: { name: string }; city: { name: string } | null } };
    const where = job.city?.name.split(",")[0] ?? "Remote";
    return {
      title: `${job.title} at ${job.company.name} · Kaamsathi`,
      description: `${job.title} at ${job.company.name} (${where}). Apply on Kaamsathi — every application gets an answer.`,
    };
  } catch {
    return { title: "Job · Kaamsathi" };
  }
}

export default async function JobDetailPage({ params }: Props) {
  const { id } = await params;
  return <JobPage id={id} />;
}
