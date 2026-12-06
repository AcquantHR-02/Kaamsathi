"use client";

import RoleGuard from "@/components/layout/RoleGuard";
import SidebarShell from "@/components/layout/SidebarShell";
import { useAdminNav } from "@/features/admin";
import type { CurrentUser } from "@/types";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <RoleGuard roles={["ADMIN"]}>{(user) => <AdminShell user={user}>{children}</AdminShell>}</RoleGuard>;
}

// Separate component: the nav counts query must only run once RoleGuard has confirmed an admin.
function AdminShell({ user, children }: { user: CurrentUser; children: React.ReactNode }) {
  const items = useAdminNav();
  return (
    <SidebarShell label="Admin" items={items} user={user}>
      {children}
    </SidebarShell>
  );
}
