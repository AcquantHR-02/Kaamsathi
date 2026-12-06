"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { App, Button, Input, Skeleton, Tooltip } from "antd";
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
import Toolbar from "@/components/ui/Toolbar";
import { CompanyPicker } from "@/features/company";
import { useAllMasterItemsQuery } from "@/features/masterdata";
import { formatDate, formatShortDate } from "@/lib/format";
import { parseApiError } from "@/lib/parseApiError";
import { s } from "@/styles/scale";
import { useAdminJobsQuery, useUnblockJobMutation } from "../api/jobApi";
import type { AdminJob, JobType, WorkMode } from "../types/job.types";
import { isJobStatus, JOB_STATUS, JOB_TYPE_LABEL, WORK_MODE_LABEL } from "../utils/jobLabels";
import BlockJobDialog from "./BlockJobDialog";
import JobDetailDrawer from "./JobDetailDrawer";

const PAGE_SIZE = 10;
const SEARCH_DELAY_MS = 300;
const COLUMNS = 6;

// Template filter has no Draft (posting goes straight to ACTIVE).
const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  ...(["ACTIVE", "CLOSED", "EXPIRED", "BLOCKED"] as const).map((v) => ({
    value: v,
    label: JOB_STATUS[v].label.replace(/^\S+ /, ""),
  })),
];

/**
 * Admin job moderation (template 05-job/AdminJobs). Filters + page live in the URL. Template's 2-line job cell
 * ("title / Pune · Hybrid") is split into a Location column so every row stays one line (user: same row height).
 */
export default function AdminJobs() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const q = params.get("q") ?? "";
  const statusParam = params.get("status");
  const status = isJobStatus(statusParam) ? statusParam : undefined;
  const companyId = params.get("company") ?? undefined;
  const cityId = params.get("city") ?? undefined;
  const categoryId = params.get("category") ?? undefined;
  const modeParam = params.get("mode");
  const workMode = modeParam && modeParam in WORK_MODE_LABEL ? (modeParam as WorkMode) : undefined;
  const typeParam = params.get("type");
  const jobType = typeParam && typeParam in JOB_TYPE_LABEL ? (typeParam as JobType) : undefined;
  const from = params.get("from") ?? undefined;
  const to = params.get("to") ?? undefined;
  const page = Math.max(0, Number(params.get("page")) || 0);

  const { data, currentData, error, isLoading, isFetching, refetch } = useAdminJobsQuery({
    q: q || undefined,
    status,
    companyId,
    cityId,
    categoryId,
    workMode,
    jobType,
    from,
    to,
    page,
    size: PAGE_SIZE,
  });
  // City names come from master data (incl. hidden cities: old jobs keep them).
  const { data: cities } = useAllMasterItemsQuery("cities");
  const cityName = useMemo(() => new Map(cities?.map((c) => [c.id, c.name])), [cities]);
  const { data: categories } = useAllMasterItemsQuery("categories");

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
  useEffect(() => {
    if (search.trim() === q) return;
    const timer = setTimeout(() => update({ q: search.trim() }), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only the typed text should restart the timer
  }, [search]);

  // Kept while the dialog fades out so its text doesn't vanish.
  const [blockTarget, setBlockTarget] = useState<AdminJob | null>(null);
  const [blockOpen, setBlockOpen] = useState(false);
  const openBlock = (job: AdminJob) => {
    setBlockTarget(job);
    setBlockOpen(true);
  };

  // Row click → details drawer. The list row is the source of truth, so a block / unblock shows at once.
  const [selected, setSelected] = useState<AdminJob | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const detailJob = (selected && data?.items.find((j) => j.id === selected.id)) ?? selected;

  const rows = data?.items;
  const totalItems = data?.totalItems ?? 0;
  const popoverCount = [cityId, categoryId, workMode, jobType, from || to].filter(Boolean).length;
  const filtered = !!(q || status || companyId) || popoverCount > 0;
  const clearPopover = {
    city: undefined,
    category: undefined,
    mode: undefined,
    type: undefined,
    from: undefined,
    to: undefined,
  };

  const where = (job: AdminJob) => {
    const mode = WORK_MODE_LABEL[job.workMode];
    const city = job.cityId ? cityName.get(job.cityId) : undefined;
    return job.workMode === "REMOTE" || !city ? mode : `${city} · ${mode}`;
  };

  return (
    <Page>
      <PageHeader
        title="Jobs moderation"
        subtitle="Block jobs that look fake, misleading or break the rules. Blocked jobs disappear from search at once."
      />

      <Toolbar
        start={
          <>
            <HoverSelect
              aria-label="Status"
              value={status ?? ""}
              options={STATUS_OPTIONS}
              onChange={(value) => update({ status: value })}
            />
            <CompanyPicker
              value={companyId ? { id: companyId, name: params.get("companyName") ?? "Selected company" } : null}
              onChange={(picked) => update({ company: picked?.id, companyName: picked?.name })}
            />
            <FiltersButton count={popoverCount} onClear={() => update(clearPopover)}>
              <FilterField label="City">
                <HoverSelect
                  aria-label="City"
                  showSearch={{ optionFilterProp: "label" }}
                  value={cityId ?? ""}
                  options={[
                    { value: "", label: "Any city" },
                    ...(cities ?? []).map((c) => ({ value: c.id, label: c.name })),
                  ]}
                  onChange={(value) => update({ city: value })}
                />
              </FilterField>
              <FilterField label="Category">
                <HoverSelect
                  aria-label="Category"
                  showSearch={{ optionFilterProp: "label" }}
                  value={categoryId ?? ""}
                  options={[
                    { value: "", label: "Any category" },
                    ...(categories ?? []).map((c) => ({ value: c.id, label: c.name })),
                  ]}
                  onChange={(value) => update({ category: value })}
                />
              </FilterField>
              <FilterField label="Work mode">
                <HoverSelect
                  aria-label="Work mode"
                  value={workMode ?? ""}
                  options={[
                    { value: "", label: "Any work mode" },
                    ...Object.entries(WORK_MODE_LABEL).map(([value, label]) => ({ value, label })),
                  ]}
                  onChange={(value) => update({ mode: value })}
                />
              </FilterField>
              <FilterField label="Job type">
                <HoverSelect
                  aria-label="Job type"
                  value={jobType ?? ""}
                  options={[
                    { value: "", label: "Any job type" },
                    ...Object.entries(JOB_TYPE_LABEL).map(([value, label]) => ({ value, label })),
                  ]}
                  onChange={(value) => update({ type: value })}
                />
              </FilterField>
              <FilterField label="Posted">
                <DateRangeFilter stacked label="Posted" from={from} to={to} onChange={(range) => update(range)} />
              </FilterField>
            </FiltersButton>
          </>
        }
        end={
          <Input
            allowClear
            prefix={<Search size={16} aria-hidden />}
            placeholder="Search by title or company"
            aria-label="Search by title or company"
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
            <Table aria-label="Jobs" aria-busy={isFetching} $stale={isFetching && !currentData}>
              <colgroup>
                <col style={{ width: "27%" }} />
                <col style={{ width: "15%" }} />
                <col style={{ width: "20%" }} />
                <col style={{ width: "13%" }} />
                <col style={{ width: "11%" }} />
                <col style={{ width: "14%" }} />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">Job</th>
                  <th scope="col">Location</th>
                  <th scope="col">Company</th>
                  <th scope="col">Status</th>
                  <th scope="col">Posted</th>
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
                      {filtered ? "No jobs match these filters." : "No jobs posted yet."}
                      {filtered && (
                        <Button
                          type="link"
                          onClick={() => {
                            setSearch("");
                            update({
                              q: undefined,
                              status: undefined,
                              company: undefined,
                              companyName: undefined,
                              ...clearPopover,
                            });
                          }}
                        >
                          Clear filters
                        </Button>
                      )}
                    </EmptyCell>
                  </tr>
                ) : (
                  rows.map((job) => (
                    <JobRow
                      key={job.id}
                      job={job}
                      where={where(job)}
                      onBlock={() => openBlock(job)}
                      onOpen={() => {
                        setSelected(job);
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
        {!error && data && totalItems > 0 && (
          <Footer>
            <Pager page={data.page} size={data.size} totalItems={totalItems} onChange={(p) => update({ page: p })} />
          </Footer>
        )}
      </Card>

      <JobDetailDrawer
        job={detailJob}
        open={drawerOpen}
        where={detailJob ? where(detailJob) : ""}
        onClose={() => setDrawerOpen(false)}
        onBlock={openBlock}
      />
      <BlockJobDialog job={blockTarget} open={blockOpen} onClose={() => setBlockOpen(false)} />
    </Page>
  );
}

type JobRowProps = { job: AdminJob; where: string; onBlock: () => void; onOpen: () => void };

/** Unblock needs no confirm: it only lifts the block, and the job stays CLOSED until the company reopens it. */
function JobRow({ job, where, onBlock, onOpen }: JobRowProps) {
  const { message } = App.useApp();
  const [unblock, { isLoading }] = useUnblockJobMutation();
  const status = JOB_STATUS[job.status];

  const doUnblock = async () => {
    try {
      await unblock(job.id).unwrap();
      message.success(`“${job.title}” unblocked. It stays closed until the company reopens it.`);
    } catch (err) {
      message.error(parseApiError(err, "Couldn't unblock it. Try again."));
    }
  };

  return (
    <Row $blocked={job.status === "BLOCKED"} {...rowOpenProps(onOpen, `Open ${job.title}`)}>
      <td>
        <Title title={job.title}>{job.title}</Title>
      </td>
      <Muted>{where}</Muted>
      <td>
        <CompanyCell>
          <span title={job.company.name}>{job.company.name}</span>
          {job.newEmployer && <New>New</New>}
        </CompanyCell>
      </td>
      <td>
        {job.blockedReason ? (
          <Tooltip title={`Reason: “${job.blockedReason}”`}>
            <span tabIndex={0} aria-label={`${status.label}. Reason: ${job.blockedReason}`}>
              <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
            </span>
          </Tooltip>
        ) : (
          <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
        )}
      </td>
      <Mono>
        <time dateTime={job.createdAt} title={formatDate(job.createdAt)}>
          {formatShortDate(job.createdAt)}
        </time>
      </Mono>
      <td>
        {job.status === "BLOCKED" ? (
          <RowAction width={84} loading={isLoading} onClick={doUnblock} aria-label={`Unblock ${job.title}`}>
            Unblock
          </RowAction>
        ) : (
          <RowAction width={84} danger onClick={onBlock} aria-label={`Block ${job.title}`}>
            Block
          </RowAction>
        )}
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
  min-width: 860px;
  opacity: ${({ $stale }) => ($stale ? 0.55 : 1)};
  transition: opacity var(--motion-fast) var(--motion-ease);

  td {
    white-space: nowrap;
  }
`;

const Row = styled.tr<{ $blocked: boolean }>`
  ${({ $blocked }) => $blocked && "color: var(--muted);"}
`;

const Title = styled.span`
  font-weight: 600;
`;

const Muted = styled.td`
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--muted);
`;

const CompanyCell = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${s(6)};
  min-width: 0;

  > span:first-child {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
`;

/* "New employer" tag (fewer than 10 counted applications): a scam signal worth seeing at a glance. */
const New = styled.span`
  flex: none;
  padding: 0 ${s(6)};
  border-radius: 999px;
  font-size: ${s(11)};
  line-height: ${s(18)};
  font-weight: 700;
  color: var(--warn);
  background: var(--warnt);
  border: 1px solid var(--warnl);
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
