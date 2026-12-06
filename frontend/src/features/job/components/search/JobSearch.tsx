"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Button, Drawer, Pagination } from "antd";
import { SearchX, SlidersHorizontal, X } from "lucide-react";
import styled from "styled-components";
import ErrorState from "@/components/ui/ErrorState";
import Glow from "@/components/ui/Glow";
import { Card, Chip, Small, Wrap } from "@/components/ui/PublicParts";
import { useMasterItemsQuery } from "@/features/masterdata";
import { formatCount } from "@/lib/format";
import { fadeRise, stagger } from "@/styles/motion";
import { useSearchJobsQuery } from "../../api/jobApi";
import { JOB_TYPE_LABEL, WORK_MODE_LABEL } from "../../utils/jobLabels";
import { SEARCH_PAGE_SIZE, parseSearch, searchHref, toApiParams, type SearchState } from "../../utils/searchUrl";
import JobCard, { JobCardSkeleton } from "../JobCard";
import JobSearchBar from "../JobSearchBar";
import SearchFilters from "./SearchFilters";
import { p } from "@/styles/scale";

// Public job search (template 05-job/JobSearch + 13-mobile/MobileSearch). The URL is the state.

export default function JobSearch() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const state = parseSearch(new URLSearchParams(params.toString()));
  const [filtersOpen, setFiltersOpen] = useState(false);

  const { data, isFetching, isLoading, error, refetch } = useSearchJobsQuery(toApiParams(state));
  const categories = useMasterItemsQuery({ kind: "categories" });
  const categoryName = categories.data?.find((c) => c.id === state.categoryId)?.name;

  const go = (next: SearchState, scroll = false) => router.replace(searchHref(next), { scroll });
  /** Any filter change goes back to page 1. */
  const change = (patch: Partial<SearchState>) => go({ ...state, ...patch, page: 0 });
  const clearFilters = () => go({ q: state.q, cityId: state.cityId, cityName: state.cityName, page: 0 });

  type ActiveChip = { key: string; label: string; clear: Partial<SearchState> };
  const maybeChips: (ActiveChip | false | undefined)[] = [
    !!state.workMode && { key: "mode", label: WORK_MODE_LABEL[state.workMode], clear: { workMode: undefined } },
    !!state.jobType && { key: "type", label: JOB_TYPE_LABEL[state.jobType], clear: { jobType: undefined } },
    state.experience !== undefined && {
      key: "exp",
      label: state.experience === 0 ? "Fresher" : `${state.experience} yrs experience`,
      clear: { experience: undefined },
    },
    !!state.salaryLpa && { key: "salary", label: `₹${state.salaryLpa} LPA+`, clear: { salaryLpa: undefined } },
    !!state.categoryId && { key: "category", label: categoryName ?? "Category", clear: { categoryId: undefined } },
    !!state.skillId && {
      key: "skill",
      label: state.skillName ?? "Skill",
      clear: { skillId: undefined, skillName: undefined },
    },
  ];
  const chips = maybeChips.filter((c): c is ActiveChip => !!c);

  const total = data?.totalItems ?? 0;
  const place = state.cityName ? ` in ${state.cityName.split(",")[0]}` : state.workMode === "REMOTE" ? " (remote)" : "";
  const heading = data
    ? `${formatCount(total)} ${total === 1 ? "job" : "jobs"}${state.q ? ` for “${state.q}”` : ""}${place}`
    : "Searching jobs…";

  const filters = (idPrefix: string) => (
    <SearchFilters idPrefix={idPrefix} state={state} onChange={change} onClear={clearFilters} />
  );

  return (
    <Page>
      <Top>
        <Glow tone="a" size={520} top={-260} left={80} opacity={0.2} />
        <Wrap style={{ position: "relative", paddingTop: 20, paddingBottom: 20 }}>
          {/* key: a back/forward navigation re-seeds the box from the URL. */}
          <JobSearchBar
            key={`${state.q}|${state.cityId}|${state.workMode}`}
            initial={state}
            onSearch={(next) => go({ ...state, ...next, page: 0 })}
          />
        </Wrap>
      </Top>

      <Main>
        <Side>{filters("side")}</Side>

        <Results aria-busy={isFetching}>
          <ResultsHead>
            <div>
              <H1 aria-live="polite">{heading}</H1>
              <Small>
                {state.q ? "Sorted by relevance." : "Newest first."} Companies that reply quickly get a small boost.
              </Small>
            </div>
            <FilterButton icon={<SlidersHorizontal size={16} />} onClick={() => setFiltersOpen(true)}>
              Filters{chips.length ? ` (${chips.length})` : ""}
            </FilterButton>
          </ResultsHead>

          {chips.length > 0 && (
            <Chips aria-label="Active filters">
              {chips.map((c) => (
                <Chip
                  as="button"
                  type="button"
                  key={c.key}
                  onClick={() => change(c.clear)}
                  aria-label={`Remove filter ${c.label}`}
                >
                  {c.label}
                  <X size={14} aria-hidden />
                </Chip>
              ))}
            </Chips>
          )}

          {error ? (
            <ErrorState error={error} onRetry={refetch} />
          ) : isLoading ? (
            <List>
              {Array.from({ length: 4 }, (_, i) => (
                <JobCardSkeleton key={i} />
              ))}
            </List>
          ) : data && data.items.length > 0 ? (
            <>
              <AnimatePresence mode="wait">
                <List
                  as={motion.div}
                  key={searchHref(state)}
                  variants={stagger(0.04)}
                  initial="hidden"
                  animate="show"
                  $dim={isFetching}
                >
                  {data.items.map((job) => (
                    <motion.div key={job.id} variants={fadeRise}>
                      <JobCard job={job} />
                    </motion.div>
                  ))}
                </List>
              </AnimatePresence>
              {data.totalPages > 1 && (
                <PagerRow>
                  <Pagination
                    current={state.page + 1}
                    pageSize={SEARCH_PAGE_SIZE}
                    total={total}
                    showSizeChanger={false}
                    onChange={(p) => go({ ...state, page: p - 1 }, true)}
                  />
                </PagerRow>
              )}
            </>
          ) : (
            <Empty>
              <SearchX size={28} aria-hidden />
              <strong>No jobs match yet</strong>
              <Small>Try fewer words, another city, or clear a filter. New jobs come in every day.</Small>
              <Button onClick={() => router.replace(pathname)}>Clear search</Button>
            </Empty>
          )}
        </Results>
      </Main>

      <Drawer
        title="Filters"
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        size={360}
        footer={
          <Button type="primary" block onClick={() => setFiltersOpen(false)}>
            Show {formatCount(total)} {total === 1 ? "job" : "jobs"}
          </Button>
        }
      >
        {filters("sheet")}
      </Drawer>
    </Page>
  );
}

const Page = styled.div`
  overflow: clip;
`;

const Top = styled.section`
  position: relative;
  border-bottom: 1px solid var(--line);

  @media (max-width: 767px) {
    > div {
      padding-top: ${p(16)} !important;
      padding-bottom: ${p(16)} !important;
    }
  }
`;

const Main = styled(Wrap)`
  display: flex;
  gap: ${p(24)};
  align-items: flex-start;
  padding-top: ${p(20)};
  padding-bottom: ${p(56)};

  @media (max-width: 767px) {
    padding-top: ${p(20)};
  }
`;

const Side = styled.div`
  flex: 0 0 ${p(264)};
  position: sticky;
  top: ${p(88)};

  @media (max-width: 1023px) {
    display: none;
  }
`;

const Results = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: ${p(16)};
`;

const ResultsHead = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: ${p(16)};
`;

const H1 = styled.h1`
  margin: 0;
  font-size: ${p(20)};
  line-height: ${p(28)};
  font-weight: 600;
`;

const FilterButton = styled(Button)`
  && {
    display: none;
    flex: none;
  }
  @media (max-width: 1023px) {
    && {
      display: inline-flex;
    }
  }
`;

const Chips = styled.div`
  display: flex;
  gap: ${p(8)};
  flex-wrap: wrap;

  svg {
    color: var(--faint);
  }
`;

const List = styled.div<{ $dim?: boolean }>`
  display: flex;
  flex-direction: column;
  gap: ${p(16)};
  opacity: ${({ $dim }) => ($dim ? 0.6 : 1)};
  transition: opacity var(--motion-fast) var(--motion-ease);
`;

const PagerRow = styled.div`
  display: flex;
  justify-content: center;
  padding-top: ${p(8)};
`;

const Empty = styled(Card)`
  padding: ${p(48)} ${p(24)};
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${p(10)};
  text-align: center;

  > svg {
    color: var(--faint);
  }
  strong {
    font-size: ${p(16)};
  }
  .ant-btn {
    margin-top: ${p(8)};
  }
`;
