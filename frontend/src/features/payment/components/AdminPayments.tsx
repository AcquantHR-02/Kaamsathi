"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Avatar, Button, Input, Skeleton, Tooltip } from "antd";
import { Paperclip, Search } from "lucide-react";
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
import { useDashboardQuery, type Dashboard } from "@/features/admin";
import { CompanyPicker, type CompanyOption } from "@/features/company";
import { formatDateTime, formatDateTimeYear, formatRupees, istDate } from "@/lib/format";
import { initials } from "@/lib/initials";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import { usePagedList } from "@/lib/usePagedList";
import { s } from "@/styles/scale";
import { useAdminPaymentsQuery, useAdminPlansQuery, usePendingPaymentsQuery } from "../api/paymentApi";
import type { PaymentRequest, PaymentStatus } from "../types/payment.types";
import { isPaymentStatus, PAYMENT_STATUS } from "../utils/paymentLabels";
import PaymentDrawer from "./PaymentDrawer";

const PAGE_SIZE = 10;
const COLUMNS = 7;

type Tab = PaymentStatus | "ALL";
const TABS: { key: Tab; label: string; count?: (p: Dashboard["payments"]) => number }[] = [
  { key: "PENDING_APPROVAL", label: "Pending", count: (p) => p.pendingApproval },
  { key: "APPROVED", label: "Approved", count: (p) => p.approved },
  { key: "REJECTED", label: "Rejected" },
  { key: "ALL", label: "All" },
];

const EMPTY: Record<Tab, string> = {
  PENDING_APPROVAL: "No payments are waiting. New ones show up here, oldest first.",
  APPROVED: "No approved payments yet.",
  REJECTED: "No rejected payments.",
  ALL: "No company has paid for a plan yet.",
};

/**
 * Admin payments (templates 08-payment/AdminPayments + AdminBillingHistory). Pending = the approval queue
 * (GET /admin/payments/pending, oldest first, small list → searched, filtered and paged here); other tabs are the
 * billing history (GET /admin/payments, server paging + search + filters, newest first). Review in a right drawer.
 */
export default function AdminPayments() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const statusParam = params.get("status");
  const tab: Tab = statusParam === "ALL" ? "ALL" : isPaymentStatus(statusParam) ? statusParam : "PENDING_APPROVAL";
  const isQueue = tab === "PENDING_APPROVAL";
  const page = Math.max(0, Number(params.get("page")) || 0);
  const companyId = params.get("company");
  const company: CompanyOption | null = companyId
    ? { id: companyId, name: params.get("companyName") ?? "Selected company" }
    : null;
  const planId = params.get("plan") ?? undefined;
  const from = params.get("from") ?? undefined;
  const to = params.get("to") ?? undefined;

  // Queue: local search as you type (whole list is loaded). History: server `q`, debounced.
  const [search, setSearch] = useState("");
  const needle = search.trim().toLowerCase();
  const q = useDebouncedValue(search.trim(), 300);

  const queue = usePendingPaymentsQuery(undefined, { skip: !isQueue });
  const list = useAdminPaymentsQuery(
    {
      status: tab === "ALL" ? undefined : tab,
      companyId: companyId ?? undefined,
      planId,
      from,
      to,
      q,
      page,
      size: PAGE_SIZE,
    },
    { skip: isQueue },
  );
  const { data: plans } = useAdminPlansQuery();

  const queueShown = queue.data?.filter((p) => {
    const day = istDate(p.createdAt);
    return (
      (!companyId || p.company.id === companyId) &&
      (!planId || p.plan.id === planId) &&
      (!from || day >= from) &&
      (!to || day <= to) &&
      (!needle || p.company.name.toLowerCase().includes(needle) || p.transactionId.toLowerCase().includes(needle))
    );
  });
  const queuePager = usePagedList(queueShown, PAGE_SIZE);

  const { data: dashboard } = useDashboardQuery();

  /** Any tab / page change (also drops `open`); the default tab and page 1 leave the URL clean. */
  const update = (changes: {
    status?: Tab;
    page?: number;
    company?: string;
    companyName?: string;
    plan?: string;
    from?: string;
    to?: string;
  }) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries({ page: undefined, open: undefined, ...changes })) {
      if (value === undefined || value === "" || value === 0 || value === "PENDING_APPROVAL") next.delete(key);
      else next.set(key, String(value));
    }
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  // Kept while the drawer slides out so its content doesn't vanish.
  const [selected, setSelected] = useState<PaymentRequest | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Dashboard "Review" links here with ?open=<id>: that queued payment's drawer opens straight away
  // (derived from the URL, no effect). Already reviewed / unknown id → just the queue.
  const openId = params.get("open");
  const linked = isQueue && openId ? queue.data?.find((p) => p.id === openId) : undefined;
  const closeDrawer = () => {
    if (linked) {
      setSelected(linked);
      update({});
    }
    setDrawerOpen(false);
  };

  const rows = isQueue ? queuePager.pageItems : list.data?.items;
  const totalItems = isQueue ? queuePager.totalItems : (list.data?.totalItems ?? 0);
  const { error, isLoading, refetch } = isQueue ? queue : list;
  const stale = !isQueue && list.isFetching && !list.currentData;
  const searching = !!needle;
  const popoverCount = (planId ? 1 : 0) + (from || to ? 1 : 0);
  const filtered = searching || !!company || popoverCount > 0;
  const clearAll = () => {
    setSearch("");
    queuePager.setPage(0);
    update({
      status: tab,
      company: undefined,
      companyName: undefined,
      plan: undefined,
      from: undefined,
      to: undefined,
    });
  };

  return (
    <Page>
      <PageHeader
        title="Payments"
        subtitle="Payments are demo-only. Check the transaction ID and screenshot, then approve to start the plan."
      />

      <Toolbar
        start={
          <>
            <TabStrip<Tab>
              label="Payment status"
              items={TABS.map((t) => ({
                key: t.key,
                label: t.label,
                // Counts are platform-wide: hidden while filtered, so they never look wrong.
                count: dashboard && t.count && !company && !popoverCount ? t.count(dashboard.payments) : undefined,
              }))}
              value={tab}
              onChange={(key) => update({ status: key })}
            />
            <CompanyPicker
              value={company}
              onChange={(picked) => {
                queuePager.setPage(0);
                update({ status: tab, company: picked?.id, companyName: picked?.name });
              }}
            />
            <FiltersButton
              count={popoverCount}
              onClear={() => {
                queuePager.setPage(0);
                update({ status: tab, plan: undefined, from: undefined, to: undefined });
              }}
            >
              <FilterField label="Plan">
                <HoverSelect
                  aria-label="Plan"
                  value={planId ?? ""}
                  options={[
                    { value: "", label: "All plans" },
                    ...(plans ?? []).map((p) => ({ value: p.id, label: p.name })),
                  ]}
                  onChange={(value) => {
                    queuePager.setPage(0);
                    update({ status: tab, plan: value });
                  }}
                />
              </FilterField>
              <FilterField label="Sent">
                <DateRangeFilter
                  stacked
                  label="Sent"
                  from={from}
                  to={to}
                  onChange={(range) => {
                    queuePager.setPage(0);
                    update({ status: tab, ...range });
                  }}
                />
              </FilterField>
            </FiltersButton>
          </>
        }
        end={
          <Input
            allowClear
            prefix={<Search size={16} aria-hidden />}
            placeholder="Search company or transaction ID"
            aria-label="Search company or transaction ID"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              queuePager.setPage(0);
              if (!isQueue) update({ status: tab });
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
            <Table aria-label="Payments" aria-busy={isLoading || stale} $stale={stale}>
              <colgroup>
                <col style={{ width: "22%" }} />
                <col style={{ width: "13%" }} />
                <col style={{ width: "10%" }} />
                <col style={{ width: "19%" }} />
                <col style={{ width: "12%" }} />
                <col style={{ width: "14%" }} />
                <col style={{ width: "10%" }} />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">Company</th>
                  <th scope="col">Plan</th>
                  <th scope="col">Amount</th>
                  <th scope="col">Transaction ID</th>
                  <th scope="col">Sent</th>
                  <th scope="col">Status</th>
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
                      {searching
                        ? `No payments match “${search.trim()}”.`
                        : company && !popoverCount
                          ? `No ${tab === "ALL" ? "" : `${TABS.find((t) => t.key === tab)?.label.toLowerCase()} `}payments from ${company.name}.`
                          : filtered
                            ? "No payments match these filters."
                            : EMPTY[tab]}
                      {filtered && (
                        <Button type="link" onClick={clearAll}>
                          Clear filters
                        </Button>
                      )}
                    </EmptyCell>
                  </tr>
                ) : (
                  rows.map((payment) => (
                    <PaymentRow
                      key={payment.id}
                      payment={payment}
                      onOpen={() => {
                        setSelected(payment);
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

      <PaymentDrawer payment={linked ?? selected} open={drawerOpen || !!linked} onClose={closeDrawer} />
    </Page>
  );
}

function PaymentRow({ payment: p, onOpen }: { payment: PaymentRequest; onOpen: () => void }) {
  const status = PAYMENT_STATUS[p.status];
  const pending = p.status === "PENDING_APPROVAL";
  const verb = pending ? "Review" : "View";
  const label = `${verb} payment from ${p.company.name}`;

  return (
    <tr {...rowOpenProps(onOpen, label)}>
      <td>
        <NameCell>
          <Avatar size={28} shape="square" alt="">
            {initials(p.company.name)}
          </Avatar>
          <Name title={p.company.name}>{p.company.name}</Name>
          {/* Paperclip = "attachment" (a picture icon read as a broken image, user 2026-12-06). */}
          {p.hasScreenshot && (
            <Tooltip title="Screenshot attached">
              <Paperclip className="proof" size={14} role="img" aria-label="Screenshot attached" />
            </Tooltip>
          )}
        </NameCell>
      </td>
      <Muted title={p.renewal ? `${p.plan.name} · renewal` : p.plan.name}>
        {p.plan.name}
        {p.renewal && <Renewal>Renewal</Renewal>}
      </Muted>
      <Amount>{formatRupees(p.amountRupees)}</Amount>
      <Mono title={p.transactionId}>{p.transactionId}</Mono>
      <DateCell>
        <time dateTime={p.createdAt} title={formatDateTimeYear(p.createdAt)}>
          {formatDateTime(p.createdAt)}
        </time>
      </DateCell>
      <td>
        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
      </td>
      <td>
        <RowAction width={72} type={pending ? "primary" : "default"} onClick={onOpen} aria-label={label}>
          {verb}
        </RowAction>
      </td>
    </tr>
  );
}

/* Small marker after the plan name: this period queues after (or followed) an earlier one. */
const Renewal = styled.span`
  margin-left: ${s(6)};
  padding: 0 ${s(6)};
  border-radius: 999px;
  font-size: ${s(11)};
  line-height: ${s(16)};
  font-weight: 600;
  color: var(--violet);
  background: var(--violett);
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
  min-width: 960px;
  opacity: ${({ $stale }) => ($stale ? 0.55 : 1)};
  transition: opacity var(--motion-fast) var(--motion-ease);

  td {
    white-space: nowrap;
  }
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

  .proof {
    flex: none;
    color: var(--faint);
  }
`;

const Name = styled.span`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  font-weight: 600;
`;

const Muted = styled.td`
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--muted);
`;

const Amount = styled.td`
  && {
    font-weight: 600;
  }
`;

const Mono = styled.td`
  && {
    overflow: hidden;
    text-overflow: ellipsis;
    font-family: var(--font-mono);
    font-size: ${s(13)};
    line-height: ${s(20)};
  }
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
