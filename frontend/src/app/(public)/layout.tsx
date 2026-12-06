import PublicShell from "@/components/layout/PublicShell";

// Public pages (Home, jobs, job page, company page): header + footer, no sign-in needed.
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <PublicShell>{children}</PublicShell>;
}
