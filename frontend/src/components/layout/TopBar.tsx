"use client";

import { usePathname } from "next/navigation";
import { Button, Tooltip } from "antd";
import { Bell } from "lucide-react";
import styled from "styled-components";
import ThemeToggle from "@/components/ui/ThemeToggle";
import type { NavItem } from "@/config/navigation";
import { s } from "@/styles/scale";
import type { CurrentUser } from "@/types";
import UserButton from "./UserButton";

// Desktop top bar of the sidebar shell (user's choice; the admin templates have none): where you are on the left,
// theme / notifications / account on the right. Below 1024px the mobile bar takes over.

type TopBarProps = {
  /** Area name for the breadcrumb ("Admin", "Employer"). */
  area: string;
  items: NavItem[];
  user: CurrentUser;
};

/** Pages that are not sidebar links (opened from the account menu), by last path segment. */
const OFF_NAV_PAGES: Record<string, string> = { settings: "Account settings" };

export default function TopBar({ area, items, user }: TopBarProps) {
  const pathname = usePathname();
  const offNav = OFF_NAV_PAGES[pathname.split("/").at(-1) ?? ""];
  // Longest matching link wins, so /admin/users picks "Users", not the /admin dashboard.
  const current = offNav
    ? { label: offNav }
    : items
        .filter((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
        .sort((a, b) => b.href.length - a.href.length)[0];

  return (
    <Bar>
      <Crumbs aria-label="Breadcrumb">
        <span>{area}</span>
        {current && (
          <>
            <Sep aria-hidden>/</Sep>
            <Here aria-current="page">{current.label}</Here>
          </>
        )}
      </Crumbs>

      <Right>
        <ThemeToggle />
        {/* Placeholder until notifications are built (last step of the plan). */}
        <Tooltip title="Notifications — coming soon">
          <IconButton aria-label="Notifications (coming soon)" icon={<Bell size={16} />} disabled />
        </Tooltip>
        <Divider aria-hidden />
        <UserButton user={user} />
      </Right>
    </Bar>
  );
}

const Bar = styled.header`
  position: sticky;
  top: 0;
  z-index: 10;
  height: ${s(48)};
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${s(16)};
  padding: 0 ${s(28)};
  border-bottom: 1px solid var(--line);
  background: var(--glass);
  backdrop-filter: blur(${s(14)});

  @media (max-width: 1023px) {
    display: none;
  }
`;

const Crumbs = styled.nav`
  display: flex;
  align-items: center;
  gap: ${s(8)};
  min-width: 0;
  font-size: ${s(14)};
  color: var(--muted);
`;

const Sep = styled.span`
  color: var(--faint);
`;

const Here = styled.span`
  font-weight: 600;
  color: var(--ink);
`;

const Right = styled.div`
  display: flex;
  align-items: center;
  gap: ${s(6)};

  /* Theme toggle is 40px on auth pages; a quieter 34px here, same as the bell. */
  > button:first-child {
    width: 30px;
    height: 30px;
  }

  > button:first-child svg {
    width: 16px;
    height: 16px;
  }
`;

/* Separates the quiet icon buttons from the account button. */
const Divider = styled.span`
  width: 1px;
  height: ${s(20)};
  margin: 0 ${s(4)};
  background: var(--line);
`;

const IconButton = styled(Button)`
  && {
    width: 30px;
    height: 30px;
    border-radius: 999px;
  }
`;
