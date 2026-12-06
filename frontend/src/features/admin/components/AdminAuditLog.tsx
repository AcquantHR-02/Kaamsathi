"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Avatar, Button, Skeleton } from "antd";
import { ChevronRight, X } from "lucide-react";
import styled from "styled-components";
import PageHeader from "@/components/layout/PageHeader";
import DataTable, { FillerRows, rowOpenProps, TableScroll } from "@/components/ui/DataTable";
import DateRangeFilter from "@/components/ui/DateRangeFilter";
import ErrorState from "@/components/ui/ErrorState";
import HoverSelect from "@/components/ui/HoverSelect";
import Pager from "@/components/ui/Pager";
import StatusBadge from "@/components/ui/StatusBadge";
import Toolbar from "@/components/ui/Toolbar";
import { formatDateTime, formatDateTimeYear, timeAgo } from "@/lib/format";
import { initials } from "@/lib/initials";
import { s } from "@/styles/scale";
import { useAdminsQuery, useAuditLogQuery } from "../api/adminApi";
import type { AdminUser, AuditLogEntry } from "../types/admin.types";
import { AUDIT_AREA_OPTIONS, AUDIT_BADGE_WIDTH, auditActionOptions, describeAudit } from "../utils/auditAction";
import { targetArea, targetHref, targetText, targetTypeLabel } from "../utils/auditTarget";
import AuditEntryDrawer, { adminName, entryType } from "./AuditEntryDrawer";

const PAGE_SIZE = 10;
const COLUMNS = 7;

type Filters = {
  admin?: string;
  target?: string;
  targetLabel?: string;
  area?: string;
  action?: string;
  from?: string;
  to?: string;
  page?: number;
};

/**
 * Admin audit log (template 11-admin/AdminAuditLog): every successful admin write, newest first, read-only.
 * Filters (server, all in the URL): admin, area (`targetType`), action, date range, and one target (`targetId`,
 * from the drawer, shown as a chip). Row click → AuditEntryDrawer with the full entry.
 */
export default function AdminAuditLog() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const adminId = params.get("admin") ?? undefined;
  const targetId = params.get("target") ?? undefined;
  const targetLabel = params.get("targetLabel");
  const area = params.get("area") ?? undefined;
  const action = params.get("action") ?? undefined;
  const from = params.get("from") ?? undefined;
  const to = params.get("to") ?? undefined;
  const page = Math.max(0, Number(params.get("page")) || 0);

  const { data, error, isLoading, isFetching, currentData, refetch } = useAuditLogQuery({
    adminId,
    targetId,
    targetType: area,
    action,
    from,
    to,
    page,
    size: PAGE_SIZE,
  });
  const { data: admins } = useAdminsQuery();
  const byId = new Map(admins?.map((a) => [a.id, a]));

  /** Filter change → page 1; empty values leave the URL clean. */
  const update = (changes: Filters) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries({ page: undefined, ...changes })) {
      if (value === undefined || value === "" || value === 0) next.delete(key);
      else next.set(key, String(value));
    }
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  // Kept while the drawer slides out so its content doesn't vanish.
  const [selected, setSelected] = useState<AuditLogEntry | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const adminOptions = [
    { value: "", label: "All admins" },
    ...(admins ?? []).map((a) => ({ value: a.id, label: adminName(a) })),
  ];

  const rows = data?.items;
  const stale = isFetching && !currentData;
  const filtered = !!(adminId || targetId || area || action || from || to);
  const clearAll = () =>
    update({
      admin: undefined,
      target: undefined,
      targetLabel: undefined,
      area: undefined,
      action: undefined,
      from: undefined,
      to: undefined,
    });

  return (
    <Page>
      <PageHeader
        title="Audit log"
        subtitle="Every admin action — who did what, to whom, and when. Entries can't be edited or deleted."
      />

      <Toolbar
        start={
          <>
            <HoverSelect
              aria-label="Admin"
              value={adminId ?? ""}
              options={adminOptions}
              onChange={(value) => update({ admin: value })}
            />
            <HoverSelect
              aria-label="Area"
              value={area ?? ""}
              options={[{ value: "", label: "All areas" }, ...AUDIT_AREA_OPTIONS]}
              // An action from another area would match nothing: drop it with the area change.
              onChange={(value) => update({ area: value, action: undefined })}
            />
            <HoverSelect
              aria-label="Action"
              value={action ?? ""}
              options={[{ value: "", label: "All actions" }, ...auditActionOptions(area)]}
              // Labels are long ("Transferred ownership"): wider than the other filters.
              style={{ width: s(200) }}
              popupMatchSelectWidth={false}
              onChange={(value) => update({ action: value })}
            />
            <DateRangeFilter label="Done" from={from} to={to} onChange={(range) => update(range)} />
            {targetId && (
              <TargetChip>
                Target: <b>{targetLabel ?? `#${targetId.slice(0, 8)}`}</b>
                {/* Real button (AntD Tag's close icon isn't keyboard-reachable). */}
                <button
                  type="button"
                  aria-label="Remove target filter"
                  onClick={() => update({ target: undefined, targetLabel: undefined })}
                >
                  <X aria-hidden />
                </button>
              </TargetChip>
            )}
            {filtered && (
              <Button type="link" onClick={clearAll}>
                Clear filters
              </Button>
            )}
          </>
        }
      />

      <Card>
        {error ? (
          <Pad>
            <ErrorState error={error} onRetry={refetch} />
          </Pad>
        ) : (
          <TableScroll>
            {/* Old page stays visible (dimmed) while the next one loads: no jump to skeletons. */}
            <Table aria-label="Audit log" aria-busy={isLoading || stale} $stale={stale}>
              <colgroup>
                <col style={{ width: "13%" }} />
                <col style={{ width: "14%" }} />
                <col style={{ width: "17%" }} />
                <col style={{ width: "12%" }} />
                <col style={{ width: "19%" }} />
                <col style={{ width: "21%" }} />
                <col style={{ width: "4%" }} />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">When</th>
                  <th scope="col">Admin</th>
                  <th scope="col">Action</th>
                  <th scope="col">Area</th>
                  <th scope="col">Target</th>
                  <th scope="col">Details</th>
                  <th scope="col">
                    <span className="sr-only">Open</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  Array.from({ length: PAGE_SIZE }, (_, i) => (
                    <tr key={i}>
                      <td colSpan={COLUMNS}>
                        <Skeleton.Input active size="small" block />
                      </td>
                    </tr>
                  ))
                ) : !rows?.length ? (
                  <tr>
                    <EmptyCell colSpan={COLUMNS}>
                      {filtered ? "No admin actions match these filters." : "No admin actions yet."}
                      {filtered && (
                        <Button type="link" onClick={clearAll}>
                          Show everything
                        </Button>
                      )}
                    </EmptyCell>
                  </tr>
                ) : (
                  rows.map((entry) => (
                    <AuditRow
                      key={entry.id}
                      entry={entry}
                      admin={entry.adminId ? byId.get(entry.adminId) : undefined}
                      onOpen={() => {
                        setSelected(entry);
                        setDrawerOpen(true);
                      }}
                    />
                  ))
                )}
                {!!rows?.length && <FillerRows count={PAGE_SIZE - rows.length} colSpan={COLUMNS} />}
              </tbody>
            </Table>
          </TableScroll>
        )}
        {!error && !!data?.totalItems && (
          <Footer>
            <Pager
              page={data.page}
              size={PAGE_SIZE}
              totalItems={data.totalItems}
              onChange={(p) => update({ page: p })}
            />
          </Footer>
        )}
      </Card>

      <AuditEntryDrawer
        entry={selected}
        open={drawerOpen}
        admin={selected?.adminId ? byId.get(selected.adminId) : undefined}
        onClose={() => setDrawerOpen(false)}
        onFilterAdmin={(id) => {
          setDrawerOpen(false);
          update({ admin: id, target: undefined, targetLabel: undefined });
        }}
        onFilterTarget={(entry) => {
          setDrawerOpen(false);
          update({
            admin: undefined,
            target: entry.targetId ?? undefined,
            targetLabel: targetText(entry) ?? undefined,
          });
        }}
      />
    </Page>
  );
}

type AuditRowProps = { entry: AuditLogEntry; admin: AdminUser | undefined; onOpen: () => void };

function AuditRow({ entry, admin, onOpen }: AuditRowProps) {
  const { label, tone } = describeAudit(entry);
  const type = entryType(entry);
  const area = targetArea(type);
  const AreaIcon = area.icon;
  const kind = targetTypeLabel(type);
  const text = targetText(entry);
  const href = targetHref({ ...entry, targetType: type });
  const ago = timeAgo(entry.createdAt);
  // Admins list loads separately: until then (or for a deleted admin) the row's own email is used.
  const who = admin ? adminName(admin) : entry.adminEmail;

  return (
    <tr {...rowOpenProps(onOpen, `Open audit entry: ${label}${text ? ` · ${text}` : ""}`)}>
      <WhenCell title={formatDateTimeYear(entry.createdAt)}>
        <time dateTime={entry.createdAt}>{formatDateTime(entry.createdAt)}</time>
        {ago && <small>{ago}</small>}
      </WhenCell>
      <td title={entry.adminEmail ?? undefined}>
        <Person>
          <Avatar size={24} alt="">
            {who ? initials(who) : "?"}
          </Avatar>
          <span className={who ? "name" : "name faint"}>{who ?? "Deleted admin"}</span>
        </Person>
      </td>
      <td>
        <StatusBadge tone={tone} width={AUDIT_BADGE_WIDTH}>
          {label}
        </StatusBadge>
      </td>
      <td>
        <AreaLabel>
          <AreaIcon aria-hidden />
          <span>
            {area.label}
            {/* Master data covers four lists: say which one. */}
            {area.label === "Master data" && kind && <em> · {kind}</em>}
          </span>
        </AreaLabel>
      </td>
      <TargetCell title={entry.targetLabel ?? entry.targetId ?? undefined}>
        {text ? (
          href ? (
            <TargetLink href={href}>{text}</TargetLink>
          ) : (
            <span className="text">{text}</span>
          )
        ) : (
          <Faint>—</Faint>
        )}
      </TargetCell>
      {/* Old rows have no details (recorded before #23). */}
      <DetailsCell title={entry.details ?? undefined}>{entry.details ?? <Faint>—</Faint>}</DetailsCell>
      <td>
        <Chevron aria-hidden />
      </td>
    </tr>
  );
}

const DetailsCell = styled.td`
  && {
    text-align: left;
    color: var(--muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

const Page = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${s(12)};
`;

const Card = styled.section`
  min-width: 0;
  overflow: hidden;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: ${s(16)};
`;

const Footer = styled.div`
  padding: ${s(6)} ${s(16)};
  border-top: 1px solid var(--line);
`;

const Pad = styled.div`
  padding: ${s(16)};
`;

const Table = styled(DataTable)<{ $stale: boolean }>`
  /* Fixed % columns: below this width TableScroll scrolls sideways instead of squeezing them. */
  min-width: 1120px;
  opacity: ${({ $stale }) => ($stale ? 0.55 : 1)};
  transition: opacity var(--motion-fast) var(--motion-ease);

  td {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* User: "When" centred like the other columns (DataTable puts the first column on the left). */
  && th:first-child,
  && td:first-child {
    text-align: center;
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  /* Row is clickable: the chevron nudges right on hover, like the sidebar icons. */
  tbody tr:not([aria-hidden]):hover svg.lucide-chevron-right {
    color: var(--ink);
    transform: translateX(2px);
  }
`;

/* Time (mono) + how long ago (muted), one line. */
const WhenCell = styled.td`
  time {
    font-family: var(--font-mono);
    font-size: ${s(13)};
    line-height: ${s(20)};
    color: var(--ink);
  }

  small {
    margin-left: ${s(8)};
    font-size: ${s(12)};
    color: var(--faint);
  }
`;

const Person = styled.span`
  display: inline-flex;
  align-items: center;
  gap: ${s(8)};
  max-width: 100%;
  min-width: 0;

  .ant-avatar {
    flex: none;
    font-size: ${s(10)};
    font-weight: 700;
    background: var(--vt);
    color: var(--ink);
  }

  .name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .faint {
    color: var(--faint);
  }
`;

const AreaLabel = styled.span`
  display: inline-flex;
  align-items: center;
  gap: ${s(6)};
  max-width: 100%;
  font-size: ${s(13)};
  color: var(--muted);

  svg {
    flex: none;
    width: ${s(15)};
    height: ${s(15)};
    color: var(--faint);
  }

  span {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  em {
    font-style: normal;
    color: var(--faint);
  }
`;

const TargetCell = styled.td`
  .text {
    color: var(--ink);
  }
`;

const TargetLink = styled(Link)`
  && {
    color: var(--ink);
    font-weight: 600;
    text-decoration: underline;
    text-decoration-color: var(--line2);
    text-underline-offset: 3px;
  }

  &&:hover {
    text-decoration-color: currentColor;
  }
`;

const Chevron = styled(ChevronRight)`
  width: ${s(16)};
  height: ${s(16)};
  color: var(--faint);
  vertical-align: middle;
  transition:
    color var(--motion-fast) var(--motion-ease),
    transform var(--motion-fast) var(--motion-ease);
`;

/* Active target filter: label + small remove button, same 36px height as the toolbar controls. */
const TargetChip = styled.span`
  display: inline-flex;
  align-items: center;
  gap: ${s(4)};
  height: ${s(36)};
  padding: 0 ${s(4)} 0 ${s(12)};
  border: 1px solid var(--line);
  border-radius: ${s(10)};
  font-size: ${s(13)};
  background: var(--glass2);
  color: var(--muted);

  button {
    display: grid;
    place-items: center;
    width: ${s(26)};
    height: ${s(26)};
    margin-left: ${s(2)};
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--faint);
    cursor: pointer;
    transition:
      background var(--motion-fast) var(--motion-ease),
      color var(--motion-fast) var(--motion-ease);
  }

  button:hover {
    background: var(--glass);
    color: var(--ink);
  }

  button:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 1px;
  }

  button svg {
    width: ${s(14)};
    height: ${s(14)};
  }

  b {
    max-width: ${s(240)};
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--ink);
  }
`;

const Faint = styled.span`
  color: var(--faint);
`;

const EmptyCell = styled.td`
  && {
    padding: ${s(32)} ${s(16)};
    text-align: center;
    color: var(--muted);
    white-space: normal;
  }
`;
