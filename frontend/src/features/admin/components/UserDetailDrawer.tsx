"use client";

import { Avatar, Button, Drawer, Skeleton, Typography } from "antd";
import { useState, type ReactNode } from "react";
import {
  DETAIL_DRAWER_STYLES,
  DrawerFact,
  DrawerFacts,
  DrawerNote,
  DrawerNotice,
  DrawerProfile,
  DrawerSection,
  DrawerTile,
  DrawerTiles,
  type DrawerTileProps,
  type NoticeTone,
} from "@/components/ui/DrawerParts";
import styled from "styled-components";
import StatusBadge from "@/components/ui/StatusBadge";
import { formatDate, formatDateTime, formatDateTimeYear } from "@/lib/format";
import { initials } from "@/lib/initials";
import { s } from "@/styles/scale";
import { useUserDetailQuery } from "../api/adminApi";
import type { AdminUser, AdminUserDetail } from "../types/admin.types";
import { USER_ROLE_LABEL, USER_ROLE_TONE, USER_STATUS } from "../utils/userLabels";
import AdminHistory from "./AdminHistory";
import UserActions from "./UserActions";

// User detail (template 02-users/AdminUserDetail), compacted for a drawer so one user fits without much
// scrolling (user's call): actions in the drawer header, facts in a 2-column grid, numbers as small tiles.
// The list row renders at once; GET /admin/users/{id} fills security + activity. History = admin actions
// on this account (the backend keeps no sign-in log).

type UserDetailDrawerProps = {
  /** null = closed. Kept by the parent while closing so content doesn't vanish mid-slide. */
  user: AdminUser | null;
  open: boolean;
  lockedReason?: string;
  onClose: () => void;
};

export default function UserDetailDrawer({ user, open, lockedReason, onClose }: UserDetailDrawerProps) {
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="User details"
      // Locked accounts get no footer: the notice in the body already says why nothing can be done.
      footer={user && !lockedReason && <UserActions user={user} labelled />}
      placement="right"
      size={480}
      destroyOnHidden
      rootClassName="ks-user-drawer"
      styles={DETAIL_DRAWER_STYLES}
    >
      {user && <UserDetails user={user} lockedReason={lockedReason} />}
    </Drawer>
  );
}

/** Why the admin can't act on this row, in a full sentence for the notice. */
const LOCKED_TEXT: Record<string, string> = {
  "—": "This is your own account. Change it from your settings, not here.",
  "Main admin": "This is the main admin. Nobody can suspend or delete it.",
  "Main admin only": "Only the main admin can suspend or delete other admins.",
};

type Notice = { tone: NoticeTone; text: string };

/** One plain sentence about the account's state, most urgent first; null = all fine. */
function stateNotice(
  user: AdminUser,
  locked: boolean,
  lockedUntil: string | null,
  failed: number,
  lockedReason?: string,
): Notice | null {
  if (user.status === "SUSPENDED")
    return { tone: "bad", text: "Suspended — this person can't sign in. Unsuspend to give access back." };
  if (locked && lockedUntil)
    return {
      tone: "bad",
      text: `Locked until ${formatDateTime(lockedUntil)} after ${failed} failed sign-ins. It unlocks by itself.`,
    };
  if (user.status === "UNVERIFIED")
    return { tone: "warn", text: "Hasn't verified their email yet, so they can't sign in." };
  if (lockedReason && LOCKED_TEXT[lockedReason]) return { tone: "info", text: LOCKED_TEXT[lockedReason] };
  return null;
}

type Stat = DrawerTileProps;

/** `wide`: two columns (centred popup) so a whole account fits without scrolling. */
export function UserDetails({
  user,
  lockedReason,
  wide = false,
}: {
  user: AdminUser;
  lockedReason?: string;
  wide?: boolean;
}) {
  const { data: detail, isLoading, isError, refetch } = useUserDetailQuery(user.id);
  // Lazy init keeps render pure (React Compiler); "now" only needs to be right when the drawer opens.
  const [openedAt] = useState(() => Date.now());

  const status = USER_STATUS[user.status];
  const company = detail?.company ?? user.company;
  const emailVerified = detail ? detail.emailVerified : user.status !== "UNVERIFIED";
  const failedLogins = detail?.security.failedLogins ?? 0;
  const lockedUntil = detail?.security.lockedUntil ?? null;
  const locked = lockedUntil !== null && Date.parse(lockedUntil) > openedAt;
  const photoUrl = user.photoFileId ? `/api/users/${user.id}/photo` : undefined;
  const notice = stateNotice(user, locked, lockedUntil, failedLogins, lockedReason);

  return (
    <Layout $wide={wide}>
      <Column $wide={wide}>
        <DrawerProfile
          // Same-origin BFF route streams the image with the session cookie: no blob URL needed.
          avatar={
            <Avatar size={52} src={photoUrl} alt="">
              {initials(user.fullName ?? user.email)}
            </Avatar>
          }
          title={user.fullName ?? user.email}
          sub={
            <>
              <Typography.Text copyable={{ text: user.email, tooltips: ["Copy email", "Copied"] }}>
                {user.email}
              </Typography.Text>
              <div>
                Joined {formatDate(user.createdAt)}
                {company && <> · {company.name}</>}
              </div>
            </>
          }
          badges={
            <>
              <StatusBadge tone={USER_ROLE_TONE[user.role]}>{USER_ROLE_LABEL[user.role]}</StatusBadge>
              <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
              {emailVerified ? (
                <StatusBadge tone="ok">✓ Email verified</StatusBadge>
              ) : (
                <StatusBadge tone="warn">Email not verified</StatusBadge>
              )}
              {locked && <StatusBadge tone="bad">Locked</StatusBadge>}
            </>
          }
        />

        {notice && <DrawerNotice tone={notice.tone}>{notice.text}</DrawerNotice>}

        <DrawerSection title="Account">
          <DrawerFacts>
            <DrawerFact label="User ID" wide>
              <Typography.Text copyable={{ text: user.id, tooltips: ["Copy ID", "Copied"] }} className="mono">
                {user.id}
              </Typography.Text>
            </DrawerFact>
            <DrawerFact label="Joined">{formatDateTimeYear(user.createdAt)}</DrawerFact>
            <DrawerFact label="DPDP consent" muted={detail && !detail.consentGivenAt}>
              {detail ? (
                detail.consentGivenAt ? (
                  formatDateTimeYear(detail.consentGivenAt)
                ) : (
                  "Not recorded"
                )
              ) : isError ? (
                "—"
              ) : (
                <Skeleton.Input size="small" active />
              )}
            </DrawerFact>
            <DrawerFact label="Company" muted={!company}>
              {company?.name ?? "—"}
            </DrawerFact>
            <DrawerFact label="Profile photo" muted={!photoUrl}>
              {photoUrl ? (
                <>
                  Uploaded ·{" "}
                  <a href={photoUrl} target="_blank" rel="noreferrer">
                    view
                  </a>
                </>
              ) : (
                "None"
              )}
            </DrawerFact>
          </DrawerFacts>
        </DrawerSection>
      </Column>
      <Column $wide={wide}>
        <DrawerSection title="Sign-in & security">
          <TilesOrState detail={detail} isLoading={isLoading} isError={isError} onRetry={refetch}>
            {(d) =>
              securityStats(d, locked, lockedUntil, failedLogins, user.status === "ACTIVE").map((t) => (
                <DrawerTile key={t.label} {...t} />
              ))
            }
          </TilesOrState>
        </DrawerSection>

        <DrawerSection title="Activity on Kaamsathi">
          <TilesOrState detail={detail} isLoading={isLoading} isError={isError} onRetry={refetch}>
            {(d) => activityStats(d).map((t) => <DrawerTile key={t.label} {...t} />)}
          </TilesOrState>
        </DrawerSection>

        <AdminHistory
          targetId={user.id}
          emptyText="No admin actions on this account yet."
          size={wide ? 3 : undefined}
        />
      </Column>
    </Layout>
  );
}

function securityStats(
  d: AdminUserDetail,
  locked: boolean,
  lockedUntil: string | null,
  failed: number,
  canSuspend: boolean,
): Stat[] {
  const sessions = d.security.activeSessions;
  return [
    {
      label: "Failed sign-ins",
      value: `${failed} / ${d.security.maxFailedLogins}`,
      hint: failed > 0 ? "resets on next good sign-in" : undefined,
      tone: failed > 0 ? "warn" : undefined,
    },
    locked && lockedUntil
      ? { label: "Locked until", value: formatDateTime(lockedUntil), tone: "bad" }
      : { label: "Locked", value: "No" },
    {
      label: "Active sessions",
      value: sessions,
      hint: sessions > 0 && canSuspend ? "suspend signs out all" : undefined,
    },
  ];
}

/** Only the numbers the backend sends for this role (others are left out of the JSON). */
function activityStats({ role, activity: a }: AdminUserDetail): Stat[] {
  if (role === "SEEKER") {
    return [
      { label: "Applications", value: a.applications ?? 0, hint: `${a.activeApplications ?? 0} active` },
      { label: "Saved jobs", value: a.savedJobs ?? 0 },
      { label: "Resumes", value: a.resumes ?? 0, hint: "kept for past applications" },
    ];
  }
  if (role === "ADMIN") return [{ label: "Admin actions", value: a.adminActions ?? 0 }];
  return [{ label: "Jobs posted", value: a.jobsPosted ?? 0 }];
}

type TilesOrStateProps = {
  detail: AdminUserDetail | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  children: (detail: AdminUserDetail) => ReactNode;
};

function TilesOrState({ detail, isLoading, isError, onRetry, children }: TilesOrStateProps) {
  if (detail) return <DrawerTiles>{children(detail)}</DrawerTiles>;
  if (isError && !isLoading) {
    return (
      <DrawerNote role="alert">
        Couldn&apos;t load these details.{" "}
        <Button size="small" type="link" onClick={onRetry}>
          Try again
        </Button>
      </DrawerNote>
    );
  }
  return (
    // Plain div while loading: a <dl> may only hold dt/dd groups (axe "definition-list").
    <DrawerTiles as="div" aria-busy>
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton.Button key={i} active block />
      ))}
    </DrawerTiles>
  );
}

/* Drawer: one column (Column = display: contents, so the body's gap applies). Popup: two columns. */
const Layout = styled.div<{ $wide: boolean }>`
  display: ${({ $wide }) => ($wide ? "grid" : "flex")};
  ${({ $wide }) =>
    $wide
      ? `grid-template-columns: repeat(2, minmax(0, 1fr)); gap: ${s(24)}; align-items: start;`
      : "flex-direction: column;"}
  ${({ $wide }) => !$wide && `gap: ${s(12)};`}
`;

const Column = styled.div<{ $wide: boolean }>`
  display: ${({ $wide }) => ($wide ? "flex" : "contents")};
  flex-direction: column;
  gap: ${s(12)};
  min-width: 0;
`;
