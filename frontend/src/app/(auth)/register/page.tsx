import type { Metadata } from "next";
import AuthShell from "@/features/auth/components/AuthShell";
import RegisterFlow from "@/features/auth/components/RegisterFlow";

export const metadata: Metadata = { title: "Create account" };

type RegisterPageProps = { searchParams: Promise<{ type?: string }> };

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  // Employer links (`/register?type=company`) open with "I'm hiring" picked.
  const { type } = await searchParams;
  // 970 = page height at 1× WITH the error banner, so a failed submit never makes the page scroll.
  return (
    <AuthShell width={520} fitHeight={970}>
      <RegisterFlow initialKind={type === "company" ? "company" : "seeker"} />
    </AuthShell>
  );
}
