"use client";

import { ChevronDown } from "lucide-react";
import styled from "styled-components";
import { userPhotoUrl } from "@/lib/userPhoto";
import { s } from "@/styles/scale";
import type { CurrentUser } from "@/types";
import AccountMenu, { Avatar, Email, initials } from "./AccountMenu";

// Top-right account button (user, 2026-12-06: moved here from the sidebar bottom). Opens AccountMenu.

type UserButtonProps = {
  user: CurrentUser;
  /** Avatar only (mobile bar). */
  compact?: boolean;
};

export default function UserButton({ user, compact = false }: UserButtonProps) {
  const photo = userPhotoUrl(user);
  return (
    <AccountMenu user={user} placement="bottomRight">
      <Trigger type="button" aria-label="Account menu" $compact={compact}>
        <SmallAvatar aria-hidden>
          {/* eslint-disable-next-line @next/next/no-img-element -- session-protected photo: next/image's server fetch has no cookie */}
          {photo ? <img src={photo} alt="" /> : initials(user)}
        </SmallAvatar>
        {!compact && (
          <>
            <Name>{user.fullName ?? user.email}</Name>
            <ChevronDown size={14} aria-hidden />
          </>
        )}
      </Trigger>
    </AccountMenu>
  );
}

const Trigger = styled.button<{ $compact: boolean }>`
  display: flex;
  align-items: center;
  gap: ${s(8)};
  max-width: ${s(240)};
  height: ${s(36)};
  padding: ${({ $compact }) => ($compact ? s(2) : `0 ${s(8)} 0 ${s(3)}`)};
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--ink);
  font: inherit;
  cursor: pointer;
  transition: background var(--motion-fast) var(--motion-ease);

  > svg {
    flex: none;
    color: var(--muted);
    transition: transform var(--motion-fast) var(--motion-ease);
  }

  &:hover,
  &[aria-expanded="true"] {
    background: var(--glass2);
  }

  &[aria-expanded="true"] > svg {
    transform: rotate(180deg);
  }

  &:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
`;

const SmallAvatar = styled(Avatar)`
  width: ${s(30)};
  height: ${s(30)};
  font-size: ${s(12)};
`;

const Name = styled(Email)`
  font-size: ${s(13)};
`;
