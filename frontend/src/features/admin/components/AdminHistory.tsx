"use client";

import { Button, Skeleton } from "antd";
import styled from "styled-components";
import { DrawerNote, DrawerSection } from "@/components/ui/DrawerParts";
import StatusBadge from "@/components/ui/StatusBadge";
import { formatDateTime } from "@/lib/format";
import { s } from "@/styles/scale";
import { useAuditLogQuery } from "../api/adminApi";
import { describeAudit } from "../utils/auditAction";

const HISTORY_SIZE = 5;

type AdminHistoryProps = {
  /** The user / company / job the actions were taken on. */
  targetId: string;
  title?: string;
  emptyText: string;
  /** How many of the latest actions to show. */
  size?: number;
};

/** Last admin actions on one thing, newest first (audit log filtered by target). */
export default function AdminHistory({
  targetId,
  title = "History",
  emptyText,
  size = HISTORY_SIZE,
}: AdminHistoryProps) {
  const { data, isLoading, isError, refetch } = useAuditLogQuery({ targetId, page: 0, size });

  return (
    <DrawerSection title={title}>
      {isLoading ? (
        <Skeleton active title={false} paragraph={{ rows: 2 }} />
      ) : isError ? (
        <DrawerNote role="alert">
          Couldn&apos;t load the history.{" "}
          <Button size="small" type="link" onClick={refetch}>
            Try again
          </Button>
        </DrawerNote>
      ) : !data?.items.length ? (
        <DrawerNote>{emptyText}</DrawerNote>
      ) : (
        <Events>
          {data.items.map((entry) => {
            const { label, tone } = describeAudit(entry);
            return (
              <li key={entry.id}>
                <time dateTime={entry.createdAt}>{formatDateTime(entry.createdAt)}</time>
                <StatusBadge tone={tone}>{label}</StatusBadge>
                <span>by {entry.adminEmail ?? "a deleted admin"}</span>
              </li>
            );
          })}
        </Events>
      )}
    </DrawerSection>
  );
}

const Events = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    display: flex;
    align-items: center;
    gap: ${s(10)};
    min-width: 0;
    padding: ${s(6)} 0;
    font-size: ${s(13)};
    line-height: ${s(18)};
  }

  li + li {
    border-top: 1px solid var(--line);
  }

  time {
    flex: none;
    font-family: var(--font-mono);
    font-size: ${s(12)};
    color: var(--faint);
  }

  li > span:last-child {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--muted);
  }
`;
