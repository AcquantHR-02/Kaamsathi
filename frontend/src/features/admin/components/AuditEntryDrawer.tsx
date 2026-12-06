"use client";

import Link from "next/link";
import { Avatar, Button, Drawer, Typography } from "antd";
import { ArrowUpRight, Filter, UserRound } from "lucide-react";
import styled from "styled-components";
import {
  DETAIL_DRAWER_STYLES,
  DrawerBody,
  DrawerFact,
  DrawerFacts,
  DrawerProfile,
  DrawerSection,
} from "@/components/ui/DrawerParts";
import StatusBadge from "@/components/ui/StatusBadge";
import { formatDateTimeYear, timeAgo } from "@/lib/format";
import { s } from "@/styles/scale";
import type { AdminUser, AuditLogEntry } from "../types/admin.types";
import { AUDIT_BADGE_WIDTH, auditActionCode, describeAudit, typeFromAction } from "../utils/auditAction";
import { targetArea, targetHref, targetText, targetTypeLabel } from "../utils/auditTarget";
import AdminHistory from "./AdminHistory";

// One audit entry in full (row click on Admin → Audit log): what, who, when, the request that ran, and the
// other admin actions on the same target. Read-only: entries can't be changed.

type AuditEntryDrawerProps = {
  /** null = closed. Kept by the parent while closing so content doesn't vanish mid-slide. */
  entry: AuditLogEntry | null;
  open: boolean;
  admin: AdminUser | undefined;
  onClose: () => void;
  onFilterAdmin: (adminId: string) => void;
  onFilterTarget: (entry: AuditLogEntry) => void;
};

export default function AuditEntryDrawer({
  entry,
  open,
  admin,
  onClose,
  onFilterAdmin,
  onFilterTarget,
}: AuditEntryDrawerProps) {
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Audit entry"
      footer={
        entry && (
          <Footer>
            {entry.adminId && (
              <Button icon={<UserRound aria-hidden />} onClick={() => onFilterAdmin(entry.adminId!)}>
                All by this admin
              </Button>
            )}
            {entry.targetId && (
              <Button type="primary" icon={<Filter aria-hidden />} onClick={() => onFilterTarget(entry)}>
                All on this target
              </Button>
            )}
          </Footer>
        )
      }
      placement="right"
      size={440}
      destroyOnHidden
      rootClassName="ks-audit-drawer"
      styles={DETAIL_DRAWER_STYLES}
    >
      {entry && <Details entry={entry} admin={admin} />}
    </Drawer>
  );
}

/** Same rule as the table: name for known admins, "Main admin" for the ADMIN_EMAIL account. */
export const adminName = (a: AdminUser) => (a.mainAdmin ? "Main admin" : (a.fullName ?? a.email));

/** Old rows have no targetType: the action code still tells the kind. */
export const entryType = (entry: AuditLogEntry) => entry.targetType ?? typeFromAction(auditActionCode(entry));

function Details({ entry, admin }: { entry: AuditLogEntry; admin: AdminUser | undefined }) {
  const { label, tone } = describeAudit(entry);
  const succeeded = entry.status >= 200 && entry.status < 300;
  const type = entryType(entry);
  const area = targetArea(type);
  const AreaIcon = area.icon;
  const text = targetText(entry);
  const href = targetHref({ ...entry, targetType: type });
  const ago = timeAgo(entry.createdAt);

  return (
    <DrawerBody>
      <DrawerProfile
        avatar={
          <Avatar
            size={52}
            shape="square"
            icon={<AreaIcon aria-hidden />}
            alt=""
            style={{ background: "var(--brand-icon-bg)", color: "var(--av)" }}
          />
        }
        title={text ?? "Unknown target"}
        // Kind only adds info for master data (four lists); "Payments · Payment" would just repeat itself.
        sub={
          area.label === "Master data" && targetTypeLabel(type)
            ? `${area.label} · ${targetTypeLabel(type)}`
            : area.label
        }
        badges={
          <StatusBadge tone={tone} width={AUDIT_BADGE_WIDTH}>
            {label}
          </StatusBadge>
        }
      />

      <DrawerSection title="What happened">
        <DrawerFacts>
          <DrawerFact label="When" wide>
            {formatDateTimeYear(entry.createdAt)}
            {ago && <Muted> · {ago}</Muted>}
          </DrawerFact>
          <DrawerFact label="Admin" muted={!admin && !entry.adminEmail}>
            {admin ? adminName(admin) : entry.adminEmail ? "Admin" : "Deleted admin"}
          </DrawerFact>
          <DrawerFact label="Email" muted={!entry.adminEmail}>
            {entry.adminEmail ?? "—"}
          </DrawerFact>
          <DrawerFact label="Target ID" wide muted={!entry.targetId}>
            {entry.targetId ? (
              <Typography.Text copyable={{ text: entry.targetId, tooltips: ["Copy ID", "Copied"] }} className="mono">
                {entry.targetId}
              </Typography.Text>
            ) : (
              "—"
            )}
          </DrawerFact>
          {entry.details && (
            <DrawerFact label="Details" wide>
              {entry.details}
            </DrawerFact>
          )}
          {/* Plain words only: the raw API path / HTTP code mean nothing to an admin (user 2026-12-06). */}
          <DrawerFact label="Result">
            <StatusBadge tone={succeeded ? "ok" : "bad"} variant="dot">
              {succeeded ? "Succeeded" : "Failed"}
            </StatusBadge>
          </DrawerFact>
          <DrawerFact label="Entry">
            <Typography.Text copyable={{ text: entry.id, tooltips: ["Copy entry ID", "Copied"] }} className="mono">
              {`#${entry.id.slice(0, 8)}`}
            </Typography.Text>
          </DrawerFact>
        </DrawerFacts>
        {href && (
          <OpenLink href={href}>
            Open in {area.label}
            <ArrowUpRight aria-hidden />
          </OpenLink>
        )}
      </DrawerSection>

      {entry.targetId && (
        <AdminHistory
          targetId={entry.targetId}
          title="Latest actions on this target"
          emptyText="No other actions on this target."
          size={5}
        />
      )}
    </DrawerBody>
  );
}

/* Compact layout: drawer buttons match the 36px header buttons, not the 48px form height. */
const Footer = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: ${s(8)};

  .ant-btn {
    height: ${s(36)};
    padding-inline: ${s(14)};
  }

  .ant-btn svg {
    width: ${s(16)};
    height: ${s(16)};
  }
`;

const Muted = styled.span`
  color: var(--muted);
`;

const OpenLink = styled(Link)`
  && {
    align-self: flex-start;
    display: inline-flex;
    align-items: center;
    gap: ${s(4)};
    margin-top: ${s(10)};
    font-size: ${s(14)};
    font-weight: 600;
    color: var(--av);
    text-decoration: underline;
    text-decoration-color: var(--line2);
    text-underline-offset: 3px;
  }

  &&:hover {
    color: var(--ink);
    text-decoration-color: currentColor;
  }

  svg {
    width: ${s(16)};
    height: ${s(16)};
  }
`;
