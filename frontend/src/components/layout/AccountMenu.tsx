"use client";

import Link from "next/link";
import { Dropdown, type DropdownProps } from "antd";
import { LogOut, Settings } from "lucide-react";
import styled from "styled-components";
import { ROLE_HOME } from "@/config/constants";
import { ROLE_LABEL } from "@/config/navigation";
import { useAuth } from "@/features/auth";
import { initials as initialsOf } from "@/lib/initials";
import { s } from "@/styles/scale";
import type { CurrentUser } from "@/types";

// Click the avatar → who is signed in + Sign out. Trigger = `UserButton` (top bars).

type AccountMenuProps = {
  user: CurrentUser;
  placement?: DropdownProps["placement"];
  /** The trigger; must be one focusable element (a button). */
  children: React.ReactElement;
};

export default function AccountMenu({ user, placement = "bottomRight", children }: AccountMenuProps) {
  const { logout } = useAuth();
  return (
    <Dropdown
      trigger={["click"]}
      placement={placement}
      menu={{
        items: [
          {
            key: "who",
            disabled: true,
            label: (
              <Who>
                <Email title={user.email}>{user.fullName ?? user.email}</Email>
                <Role>
                  {user.fullName && <>{user.email} · </>}
                  {ROLE_LABEL[user.role]}
                </Role>
              </Who>
            ),
          },
          { type: "divider" },
          // Only admins have the page so far; employer / seeker settings come with Steps 5–6.
          ...(user.role === "ADMIN"
            ? [
                {
                  key: "settings",
                  icon: <Settings size={16} />,
                  label: <Link href={`${ROLE_HOME[user.role]}/settings`}>Account settings</Link>,
                },
              ]
            : []),
          { key: "logout", icon: <LogOut size={16} />, label: "Sign out", onClick: logout },
        ],
      }}
    >
      {children}
    </Dropdown>
  );
}

/** Photo when there is one (`userPhotoUrl`), else initials. */
export const Avatar = styled.span`
  flex: none;
  width: ${s(36)};
  height: ${s(36)};
  border-radius: 999px;
  overflow: hidden;
  display: grid;
  place-items: center;
  font-size: ${s(13)};
  font-weight: 700;
  background: var(--vt);
  color: var(--ink);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

export const initials = (user: CurrentUser) => initialsOf(user.fullName ?? user.email);

export const Email = styled.span`
  display: block;
  min-width: 0;
  font-size: ${s(14)};
  font-weight: 600;
  line-height: ${s(20)};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const Who = styled.div`
  max-width: ${s(220)};
  color: var(--ink);
`;

const Role = styled.div`
  font-size: ${s(13)};
  line-height: ${s(18)};
  color: var(--muted);
`;
