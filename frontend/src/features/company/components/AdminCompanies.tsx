"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Avatar, Button, Input, Skeleton } from "antd";
import { Search } from "lucide-react";
import styled from "styled-components";
import PageHeader from "@/components/layout/PageHeader";
import DataTable, { FillerRows, rowOpenProps, TableScroll } from "@/components/ui/DataTable";
import DateRangeFilter from "@/components/ui/DateRangeFilter";
import ErrorState from "@/components/ui/ErrorState";
import FiltersButton, { FilterField } from "@/components/ui/FiltersButton";
import HoverSelect from "@/components/ui/HoverSelect";
import Pager from "@/components/ui/Pager";
import RowAction from "@/components/ui/RowAction";
import StatusBadge from "@/components/ui/StatusBadge";
import TabStrip from "@/components/ui/TabStrip";
import Toolbar from "@/components/ui/Toolbar";
import { useAdminsQuery, useDashboardQuery, type Dashboard } from "@/features/admin";
import { useAuth } from "@/features/auth";
import { daysLabel, formatDate, formatShortDate, istDate } from "@/lib/format";
import { initials } from "@/lib/initials";
import { usePagedList } from "@/lib/usePagedList";
import { s } from "@/styles/scale";
import { useAdminCompaniesQuery, usePendingCompaniesQuery } from "../api/companyApi";
import type { Company, CompanyStatus } from "../types/company.types";
import { COMPANY_STATUS, companyLogoUrl, isCompanyStatus } from "../utils/companyLabels";
import CompanyDrawer from "./CompanyDrawer";

const PAGE_SIZE = 10;
const SEARCH_DELAY_MS = 300;
const COLUMNS = 6;

type Tab = CompanyStatus | "ALL";
const TABS: { key: Tab; label: string; count: (c: Dashboard["companies"]) => number }[] = [
  { key: "PENDING", label: "Pending", count: (c) => c.pending },
  { key: "VERIFIED", label: "Verified", count: (c) => c.verified },
  { key: "SUSPENDED", label: "Suspended", count: (c) => c.suspended },
  { key: "REJECTED", label: "Rejected", count: (c) => c.rejected },
  { key: "CLOSED", label: "Closed", count: (c) => c.closed },
  { key: "ALL", label: "All", count: (c) => c.pending + c.verified + c.suspended + c.rejected + c.closed },
];

const EMPTY: Record<Tab, string> = {
  PENDING: "No companies are waiting. New requests show up here, oldest first.",
  VERIFIED: "No verified companies yet.",
  SUSPENDED: "No suspended companies.",
  REJECTED: "No rejected companies.",
  CLOSED: "No closed companies.",
  ALL: "No companies have registered yet.",
};

/**
 * Admin companies (templates 03-company/AdminCompanies + AdminCompanyManage). Pending = the review queue
 * (GET /companies/pending, oldest submit first, small list → searched and paged here); other tabs page on the
 * server (GET /admin/companies, newest first). Review / manage happen in a right drawer (compact layout).
 */
export default function AdminCompanies() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const statusParam = params.get("status");
  const tab: Tab = statusParam === "ALL" ? "ALL" : isCompanyStatus(statusParam) ? statusParam : "PENDING";
  const isQueue = tab === "PENDING";
  const q = params.get("q") ?? "";
  const from = params.get("from") ?? undefined;
  const to = params.get("to") ?? undefined;
  const planParam = params.get("plan");
  // Pending companies never have a plan: the filter only applies to the other tabs.
  const plan = !isQueue && (planParam === "ACTIVE" || planParam === "NONE") ? planParam : undefined;
  const page = Math.max(0, Number(params.get("page")) || 0);

  const queue = usePendingCompaniesQuery(undefined, { skip: !isQueue });
  const list = useAdminCompaniesQuery(
    { status: tab === "ALL" ? undefined : tab, q: q || undefined, from, to, plan, page, size: PAGE_SIZE },
    { skip: isQueue },
  );
  const needle = q.toLowerCase();
  const queueShown = queue.data?.filter((c) => {
    const day = istDate(c.createdAt);
    return (!needle || c.name.toLowerCase().includes(needle)) && (!from || day >= from) && (!to || day <= to);
  });
  const popoverCount = (from || to ? 1 : 0) + (plan ? 1 : 0);
  const filtered = !!q || popoverCount > 0;
  const queuePager = usePagedList(queueShown, PAGE_SIZE);

  const { data: dashboard } = useDashboardQuery();
  const { user: me } = useAuth();
  const { data: admins } = useAdminsQuery();
  const isMainAdmin = !!me && !!admins?.some((a) => a.id === me.id && a.mainAdmin);

  /** Any filter change goes back to page 1; empty / default values leave the URL clean. */
  const update = (changes: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries({ page: undefined, ...changes })) {
      if (value === undefined || value === "" || value === 0 || (key === "status" && value === "PENDING")) {
        next.delete(key);
      } else next.set(key, String(value));
    }
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  // Typing is local; the URL (and the request) follows after a short pause.
  const [search, setSearch] = useState(q);
  useEffect(() => {
    if (search.trim() === q) return;
    const timer = setTimeout(() => update({ q: search.trim() }), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only the typed text should restart the timer
  }, [search]);

  // Kept while the drawer slides out so its content doesn't vanish.
  const [selected, setSelected] = useState<Company | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const rows = isQueue ? queuePager.pageItems : list.data?.items;
  const totalItems = isQueue ? queuePager.totalItems : (list.data?.totalItems ?? 0);
  const { error, isLoading, refetch } = isQueue ? queue : list;
  const stale = !isQueue && list.isFetching && !list.currentData;

  return (
    <Page>
      <PageHeader
        title="Companies"
        subtitle="Companies can post jobs only after you verify them. Pending requests are oldest first."
      />

      <Toolbar
        start={
          <>
            <TabStrip<Tab>
              label="Company status"
              items={TABS.map((t) => ({
                key: t.key,
                label: t.label,
                // Counts are platform-wide: hidden while filtered, so they never look wrong.
                count: dashboard && !popoverCount ? t.count(dashboard.companies) : undefined,
              }))}
              value={tab}
              onChange={(key) => update({ status: key })}
            />
            <FiltersButton
              count={popoverCount}
              onClear={() => update({ from: undefined, to: undefined, plan: undefined })}
            >
              <FilterField label="Registered">
                <DateRangeFilter stacked label="Registered" from={from} to={to} onChange={(range) => update(range)} />
              </FilterField>
              {!isQueue && (
                <FilterField label="Plan">
                  <HoverSelect
                    aria-label="Plan"
                    value={plan ?? ""}
                    options={[
                      { value: "", label: "Any plan" },
                      { value: "ACTIVE", label: "Paid plan running" },
                      { value: "NONE", label: "Free tier" },
                    ]}
                    onChange={(value) => update({ plan: value })}
                  />
                </FilterField>
              )}
            </FiltersButton>
          </>
        }
        end={
          <Input
            allowClear
            prefix={<Search size={16} aria-hidden />}
            placeholder="Search by company name"
            aria-label="Search by company name"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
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
            <Table aria-label="Companies" aria-busy={isLoading || stale} $stale={stale}>
              <colgroup>
                <col style={{ width: "27%" }} />
                <col style={{ width: "25%" }} />
                <col style={{ width: "15%" }} />
                <col style={{ width: "13%" }} />
                <col style={{ width: "11%" }} />
                <col style={{ width: "9%" }} />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">Company</th>
                  <th scope="col">Owner</th>
                  <th scope="col">Location</th>
                  <th scope="col">Status</th>
                  <th scope="col">{isQueue ? "Waiting" : "Joined"}</th>
                  <th scope="col">Action</th>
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
                      {q && !popoverCount
                        ? `No companies match “${q}”.`
                        : filtered
                          ? "No companies match these filters."
                          : EMPTY[tab]}
                      {filtered && (
                        <Button
                          type="link"
                          onClick={() => {
                            setSearch("");
                            update({ q: undefined, from: undefined, to: undefined, plan: undefined });
                          }}
                        >
                          Clear filters
                        </Button>
                      )}
                    </EmptyCell>
                  </tr>
                ) : (
                  rows.map((company) => (
                    <CompanyRow
                      key={company.id}
                      company={company}
                      inQueue={isQueue}
                      onOpen={() => {
                        setSelected(company);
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
        {!error && totalItems > 0 && (
          <Footer>
            <Pager
              page={isQueue ? queuePager.page : (list.data?.page ?? 0)}
              size={PAGE_SIZE}
              totalItems={totalItems}
              onChange={(p) => (isQueue ? queuePager.setPage(p) : update({ page: p }))}
            />
          </Footer>
        )}
      </Card>

      <CompanyDrawer
        company={selected}
        open={drawerOpen}
        isMainAdmin={isMainAdmin}
        onClose={() => setDrawerOpen(false)}
      />
    </Page>
  );
}

type CompanyRowProps = { company: Company; inQueue: boolean; onOpen: () => void };

function CompanyRow({ company, inQueue, onOpen }: CompanyRowProps) {
  const status = COMPANY_STATUS[company.status];
  const submitted = company.submittedAt ?? company.createdAt;
  const verb = inQueue ? "Review" : "Manage";

  return (
    <Row $muted={company.status === "CLOSED"} {...rowOpenProps(onOpen, `${verb} ${company.name}`)}>
      <td>
        <NameCell>
          <Avatar size={28} shape="square" src={companyLogoUrl(company)} alt="">
            {initials(company.name)}
          </Avatar>
          <Name title={company.name}>{company.name}</Name>
          {company.resubmitted && company.status === "PENDING" && <Tag>↻ Resubmitted</Tag>}
        </NameCell>
      </td>
      <Muted title={company.owner?.email}>{company.owner?.email ?? "No owner"}</Muted>
      <Muted title={company.location ?? undefined}>{company.location ?? "—"}</Muted>
      <td>
        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
      </td>
      <DateCell>
        {inQueue ? (
          <time dateTime={submitted} title={formatDate(submitted)}>
            {daysLabel(submitted)}
          </time>
        ) : (
          <time dateTime={company.createdAt} title={formatDate(company.createdAt)}>
            {formatShortDate(company.createdAt)}
          </time>
        )}
      </DateCell>
      <td>
        <RowAction
          width={72}
          type={inQueue ? "primary" : "default"}
          onClick={onOpen}
          aria-label={`${verb} ${company.name}`}
        >
          {verb}
        </RowAction>
      </td>
    </Row>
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
  min-width: 900px;
  opacity: ${({ $stale }) => ($stale ? 0.55 : 1)};
  transition: opacity var(--motion-fast) var(--motion-ease);

  td {
    white-space: nowrap;
  }
`;

const Row = styled.tr<{ $muted: boolean }>`
  ${({ $muted }) => $muted && "color: var(--muted);"}
`;

const NameCell = styled.span`
  display: flex;
  align-items: center;
  gap: ${s(10)};
  min-width: 0;

  .ant-avatar {
    flex: none;
    border-radius: ${s(7)};
    font-size: ${s(11)};
    font-weight: 700;
  }
`;

const Name = styled.span`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  font-weight: 600;
`;

/* "Resubmitted after rejection": the admin should look at what changed. */
const Tag = styled.span`
  flex: none;
  padding: 0 ${s(6)};
  border-radius: 999px;
  font-size: ${s(11)};
  line-height: ${s(18)};
  font-weight: 700;
  color: var(--ac);
  background: var(--infot);
  border: 1px solid var(--infol);
`;

const Muted = styled.td`
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--muted);
`;

const DateCell = styled.td`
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
