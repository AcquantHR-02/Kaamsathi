"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { App, Avatar, Button, Drawer, Input, type InputRef, Skeleton } from "antd";
import { Copy, Search, UserPlus } from "lucide-react";
import styled from "styled-components";
import PageHeader from "@/components/layout/PageHeader";
import DataTable, { FillerRows, rowOpenProps, TableScroll } from "@/components/ui/DataTable";
import DateRangeFilter from "@/components/ui/DateRangeFilter";
import ErrorState from "@/components/ui/ErrorState";
import FiltersButton, { FilterField } from "@/components/ui/FiltersButton";
import HoverSelect from "@/components/ui/HoverSelect";
import Toolbar from "@/components/ui/Toolbar";
import Pager from "@/components/ui/Pager";
import StatusBadge from "@/components/ui/StatusBadge";
import TabStrip from "@/components/ui/TabStrip";
import { useAuth } from "@/features/auth";
import { formatCount, formatDate } from "@/lib/format";
import { initials } from "@/lib/initials";
import { userPhotoUrl } from "@/lib/userPhoto";
import { s } from "@/styles/scale";
import type { Role } from "@/types";
import { useAdminsQuery, useDashboardQuery, useUsersQuery } from "../api/adminApi";
import type { AdminUser, Dashboard } from "../types/admin.types";
import { isRole, isUserStatus, USER_ROLE_LABEL, USER_ROLE_TONE, USER_STATUS } from "../utils/userLabels";
import AdminsPanel from "./AdminsPanel";
import UserDetailDrawer from "./UserDetailDrawer";
import UserActions from "./UserActions";

const PAGE_SIZE = 10;
const SEARCH_DELAY_MS = 300;

type RoleTab = Role | "ALL";

/** Tab label (plural) + where its count lives in the dashboard reply. */
const ROLE_TABS: { key: RoleTab; label: string; count: (u: Dashboard["users"]) => number }[] = [
  { key: "ALL", label: "All", count: (u) => u.seekers + u.companyOwners + u.recruiters + u.admins },
  { key: "SEEKER", label: "Seekers", count: (u) => u.seekers },
  { key: "COMPANY_OWNER", label: "Owners", count: (u) => u.companyOwners },
  { key: "RECRUITER", label: "Recruiters", count: (u) => u.recruiters },
  { key: "ADMIN", label: "Admins", count: (u) => u.admins },
];

/** Admin users (template 02-users/AdminUsers). Filters + page live in the URL. */
export default function AdminUsers() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { user: me } = useAuth();
  const { message } = App.useApp();
  // Snapshot of the clicked row; the live row (after suspend etc.) wins while it's still on the page.
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const q = params.get("q") ?? "";
  const roleParam = params.get("role");
  const statusParam = params.get("status");
  const role = isRole(roleParam) ? roleParam : undefined;
  const status = isUserStatus(statusParam) ? statusParam : undefined;
  const from = params.get("from") ?? undefined;
  const to = params.get("to") ?? undefined;
  const page = Math.max(0, Number(params.get("page")) || 0);

  const { data, currentData, error, isLoading, isFetching, refetch } = useUsersQuery({
    q: q || undefined,
    role,
    status,
    from,
    to,
    page,
    size: PAGE_SIZE,
  });
  const { data: admins } = useAdminsQuery();
  // Whole-system totals (not narrowed by search/status); refreshed by every user mutation via the "Dashboard" tag.
  const { data: dashboard } = useDashboardQuery();
  const totals = dashboard?.users;
  const statusOptions = [
    { value: "", label: "All statuses" },
    ...Object.entries(USER_STATUS).map(([value, { label }]) => ({
      value,
      label: value === "SUSPENDED" && totals ? `${label} · ${formatCount(totals.suspended)}` : label,
    })),
  ];
  // Backend flag (not list order) says who the main admin is.
  const isMainAdmin = !!me && !!admins?.some((a) => a.id === me.id && a.mainAdmin);

  /** Any filter change goes back to page 1; empty values leave the URL clean. */
  const update = (changes: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries({ page: undefined, ...changes })) {
      if (value === undefined || value === "" || value === 0) next.delete(key);
      else next.set(key, String(value));
    }
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  // Typing is local; the URL (and the request) follows after a short pause.
  const [search, setSearch] = useState(q);
  const searchRef = useRef<InputRef>(null);

  // "/" jumps to search from anywhere on the page (GitHub / Gmail habit), unless the admin is typing somewhere.
  // No visible hint (user found it noisy); aria-keyshortcuts still announces it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key !== "/" || e.ctrlKey || e.metaKey || el.closest("input, textarea, [contenteditable=true]")) return;
      e.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (search.trim() === q) return;
    const timer = setTimeout(() => update({ q: search.trim() }), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only the typed text should restart the timer
  }, [search]);

  const copyEmail = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      message.success("Email copied");
    } catch {
      message.error("Couldn't copy. Select the email instead.");
    }
  };

  const lockedReason = (target: AdminUser) => {
    if (target.id === me?.id) return "—"; // own row: marked ME next to the email, nothing to do here
    if (target.mainAdmin) return "Main admin";
    if (target.role === "ADMIN" && !isMainAdmin) return "Main admin only";
    return undefined;
  };

  const filtered = !!(q || role || status || from || to);
  const clearFilters = () => {
    setSearch("");
    update({ q: undefined, role: undefined, status: undefined, from: undefined, to: undefined });
  };
  const [adminsOpen, setAdminsOpen] = useState(false);

  const rows = data?.items;
  const totalItems = data?.totalItems ?? 0;

  const openDetail = (u: AdminUser) => {
    setSelected(u);
    setDrawerOpen(true);
  };
  const liveRow = selected ? data?.items.find((u) => u.id === selected.id) : undefined;
  const detailUser = liveRow ?? selected;
  // Deleted from the drawer → it leaves the list → close.
  const detailGone = !!selected && !!data && !isFetching && !liveRow;

  return (
    <Page>
      <PageHeader
        title="Users"
        subtitle={
          <>
            Search, suspend or remove accounts. Suspending signs the person out at once.
            {!!totals?.newThisWeek && <NewThisWeek>+{formatCount(totals.newThisWeek)} new this week</NewThisWeek>}
          </>
        }
        actions={
          <Button type="primary" icon={<UserPlus size={16} />} onClick={() => setAdminsOpen(true)}>
            Add admin
          </Button>
        }
      />

      <Toolbar
        start={
          <>
            <TabStrip<RoleTab>
              label="Role"
              value={role ?? "ALL"}
              items={ROLE_TABS.map((t) => ({ key: t.key, label: t.label, count: totals && t.count(totals) }))}
              onChange={(key) => update({ role: key === "ALL" ? undefined : key })}
            />
            <HoverSelect
              aria-label="Status"
              value={status ?? ""}
              options={statusOptions}
              onChange={(value) => update({ status: value })}
            />
            <FiltersButton count={from || to ? 1 : 0} onClear={() => update({ from: undefined, to: undefined })}>
              <FilterField label="Joined">
                <DateRangeFilter stacked label="Joined" from={from} to={to} onChange={(range) => update(range)} />
              </FilterField>
            </FiltersButton>
          </>
        }
        end={
          <Input
            ref={searchRef}
            allowClear
            prefix={<Search size={16} aria-hidden />}
            placeholder="Search by name or email"
            aria-label="Search by name or email"
            aria-keyshortcuts="/"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape" && search) setSearch("");
            }}
          />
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
            <Table aria-label="Users" aria-busy={isFetching} $stale={isFetching && !currentData}>
              <colgroup>
                <col style={{ width: "16%" }} />
                <col style={{ width: "31%" }} />
                <col style={{ width: "15%" }} />
                <col style={{ width: "15%" }} />
                <col style={{ width: "13%" }} />
                <col style={{ width: "10%" }} />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Email</th>
                  <th scope="col">Role</th>
                  <th scope="col">Status</th>
                  <th scope="col">Joined</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  Array.from({ length: PAGE_SIZE }, (_, i) => (
                    <tr key={i}>
                      <td colSpan={6}>
                        <Skeleton.Input active size="small" block />
                      </td>
                    </tr>
                  ))
                ) : !rows?.length ? (
                  <tr>
                    <EmptyCell colSpan={6}>
                      {filtered ? "No users match these filters." : "No users yet."}
                      {filtered && (
                        <Button type="link" onClick={clearFilters}>
                          Clear filters
                        </Button>
                      )}
                    </EmptyCell>
                  </tr>
                ) : (
                  rows.map((u) => (
                    <tr key={u.id} {...rowOpenProps(() => openDetail(u), `Open ${u.fullName ?? u.email}`)}>
                      <td>
                        <NameCell>
                          <RowAvatar src={userPhotoUrl(u)} alt="">
                            {initials(u.fullName ?? u.email)}
                          </RowAvatar>
                          {/* Opens the details; old accounts without a name still get a clickable label. */}
                          <NameButton
                            type="button"
                            title={u.fullName ?? undefined}
                            aria-label={`View ${u.fullName ?? u.email}`}
                            onClick={() => openDetail(u)}
                          >
                            {u.fullName ?? <Muted>No name yet</Muted>}
                          </NameButton>
                          {u.id === me?.id && <Me>Me</Me>}
                        </NameCell>
                      </td>
                      <EmailTd>
                        <EmailCell>
                          <EmailText title={u.email}>{u.email}</EmailText>
                          <CopyButton
                            type="button"
                            aria-label={`Copy ${u.email}`}
                            title="Copy email"
                            onClick={() => copyEmail(u.email)}
                          >
                            <Copy aria-hidden="true" />
                          </CopyButton>
                        </EmailCell>
                      </EmailTd>
                      <td>
                        <StatusBadge tone={USER_ROLE_TONE[u.role]}>{USER_ROLE_LABEL[u.role]}</StatusBadge>
                      </td>
                      <td>
                        <StatusBadge variant="dot" tone={USER_STATUS[u.status].tone}>
                          {USER_STATUS[u.status].label}
                        </StatusBadge>
                      </td>
                      <Mono>{formatDate(u.createdAt)}</Mono>
                      <td>
                        <UserActions user={u} lockedReason={lockedReason(u)} />
                      </td>
                    </tr>
                  ))
                )}
                {!!rows?.length && <FillerRows count={PAGE_SIZE - rows.length} colSpan={6} />}
              </tbody>
            </Table>
          </TableScroll>
        )}
        {!error && data && totalItems > 0 && (
          <Footer>
            <Pager page={data.page} size={data.size} totalItems={totalItems} onChange={(p) => update({ page: p })} />
          </Footer>
        )}
      </Card>

      <Drawer
        open={adminsOpen}
        onClose={() => setAdminsOpen(false)}
        title="Add an admin"
        placement="right"
        size={420}
        destroyOnHidden
      >
        <AdminsPanel admins={admins?.filter((a) => a.id !== me?.id)} isMainAdmin={isMainAdmin} />
      </Drawer>
      <UserDetailDrawer
        user={detailUser}
        open={drawerOpen && !detailGone}
        lockedReason={detailUser ? lockedReason(detailUser) : undefined}
        onClose={() => setDrawerOpen(false)}
      />
    </Page>
  );
}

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
  min-width: 960px;
  opacity: ${({ $stale }) => ($stale ? 0.55 : 1)};
  transition: opacity var(--motion-fast) var(--motion-ease);

  td {
    white-space: nowrap;
  }
`;

/* The name opens the detail drawer: a real button (keyboard + screen reader), styled as text. */
const NameCell = styled.span`
  display: flex;
  align-items: center;
  gap: ${s(8)};
  min-width: 0;

  > span {
    flex: none;
  }
`;

/* Small tag on the signed-in admin's own row. */
const Me = styled.span`
  padding: 0 ${s(8)};
  border-radius: 999px;
  font-size: ${s(11)};
  line-height: ${s(18)};
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--ink);
  background: var(--nav-active);
  border: 1px solid var(--line);
`;

const RowAvatar = styled(Avatar)`
  && {
    flex: none;
    width: ${s(26)};
    height: ${s(26)};
    line-height: ${s(26)};
    font-size: ${s(11)};
    font-weight: 700;
    color: var(--brand-on-logo);
    background: var(--brand-logo);
    border: 0;
  }
`;

const EmailTd = styled.td`
  && {
    text-align: center;
  }
`;

const EmailCell = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${s(6)};
  min-width: 0;

  /* Copy icon only on row hover / keyboard focus, so ten icons don't add noise. */
  tr:not(:hover) & > button:not(:focus-visible) {
    opacity: 0;
  }
`;

/* Plain text (the name opens the details); cut with "…" like the first column. */
const EmailText = styled.span`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--muted);
`;

const CopyButton = styled.button`
  flex: none;
  display: inline-grid;
  place-items: center;
  width: ${s(22)};
  height: ${s(22)};
  padding: 0;
  border: 0;
  border-radius: ${s(6)};
  background: none;
  color: var(--muted);
  cursor: pointer;
  transition:
    opacity var(--motion-fast) var(--motion-ease),
    background var(--motion-fast) var(--motion-ease);

  &:hover {
    color: var(--ink);
    background: var(--neut);
  }

  &:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 1px;
  }

  svg {
    width: ${s(13)};
    height: ${s(13)};
  }
`;

const Muted = styled.span`
  font-weight: 400;
  color: var(--muted);
`;

const NameButton = styled.button`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  font-weight: 600;
  color: var(--ink);
  cursor: pointer;
  text-decoration: underline;
  text-decoration-color: transparent;
  text-underline-offset: 3px;
  transition: text-decoration-color var(--motion-fast) var(--motion-ease);

  &:hover {
    text-decoration-color: currentColor;
  }

  &:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
    border-radius: 4px;
  }
`;

const NewThisWeek = styled.span`
  margin-left: ${s(8)};
  padding: 0 ${s(8)};
  border-radius: 999px;
  font-size: ${s(12)};
  font-weight: 600;
  color: var(--ok);
  background: var(--okt);
  border: 1px solid var(--okl);
  white-space: nowrap;
`;

const Mono = styled.td`
  && {
    font-family: var(--font-mono);
    font-size: ${s(13)};
    line-height: ${s(20)};
    color: var(--muted);
  }
`;

const EmptyCell = styled.td`
  && {
    padding: ${s(32)} ${s(16)};
    text-align: center;
    color: var(--muted);
  }
`;
