import type { Metadata } from "next";
import { AdminDashboard } from "@/features/admin";

export const metadata: Metadata = { title: "Admin dashboard" };

export default function AdminHomePage() {
  return <AdminDashboard />;
}
