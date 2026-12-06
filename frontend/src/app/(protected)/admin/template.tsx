import PageFade from "@/components/layout/PageFade";

/** Re-mounts on every page change inside this area: the new page fades in while the shell stays put. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <PageFade>{children}</PageFade>;
}
