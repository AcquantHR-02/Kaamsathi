"use client";

import { usePathname } from "next/navigation";
import { Button, Tooltip } from "antd";
import { Bell, ChevronDown } from "lucide-react";
import styled from "styled-components";
import ThemeToggle from "@/components/ui/ThemeToggle";
import type { NavItem } from "@/config/navigation";
import { initials } from "@/lib/initials";
import { s } from "@/styles/scale";
import type { CurrentUser } from "@/types";
import AccountMenu, { Avatar } from "./AccountMenu";

// Desktop top bar of the sidebar shell (user's choice; the admin templates have none): where you are on the left,
// theme / notifications / account on the right. Below 1024px the shell's mobile bar takes over.

type TopBarProps = {
  /** Area name for the breadcrumb ("Admin", "Employer"). */
  area: string;
  items: NavItem[];
  user: CurrentUser;
};

export default function TopBar({ area, items, user }: TopBarProps) {
  const pathname = usePathname();
  // Longest matching link wins, so /admin/users picks "Users", not the /admin dashboard.
  const current = items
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
        <AccountMenu user={user}>
          <Profile type="button" aria-label="Account menu">
            <Avatar aria-hidden>{initials(user.fullName ?? user.email)}</Avatar>
            <Name>{user.fullName ?? user.email}</Name>
            <ChevronDown size={16} aria-hidden />
          </Profile>
        </AccountMenu>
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

const IconButton = styled(Button)`
  && {
    width: 30px;
    height: 30px;
    border-radius: 999px;
  }
`;

const Profile = styled.button`
  display: flex;
  align-items: center;
  gap: ${s(8)};
  max-width: ${s(240)};
  height: 40px;
  margin-left: ${s(4)};
  padding: 0 ${s(10)} 0 ${s(2)};
  border: 1px solid var(--line);
  border-radius: 999px;
  background: transparent;
  color: var(--muted);
  font: inherit;
  cursor: pointer;
  transition: background var(--motion-fast) var(--motion-ease);

  &:hover {
    background: var(--glass2);
  }

  &:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }

  > span:first-child {
    width: 34px;
    height: 34px;
  }
`;

const Name = styled.span`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: ${s(14)};
  font-weight: 600;
  color: var(--ink);
`;
