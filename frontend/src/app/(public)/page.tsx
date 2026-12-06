import type { Metadata } from "next";
import { Home } from "@/features/job";

export const metadata: Metadata = {
  title: "Kaamsathi — Find the right job. Hear back every time.",
  description:
    "The no-ghosting job portal for India: every application gets an answer within 14 days, and every company shows how fast it replies.",
};

export default function HomePage() {
  return <Home />;
}
