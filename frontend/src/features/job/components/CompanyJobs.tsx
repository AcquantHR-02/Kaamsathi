"use client";

import { useState } from "react";
import { Button } from "antd";
import styled from "styled-components";
import ErrorState from "@/components/ui/ErrorState";
import { formatCount } from "@/lib/format";
import { p } from "@/styles/scale";
import { useSearchJobsQuery } from "../api/jobApi";
import JobCard, { JobCardSkeleton } from "./JobCard";

// One company's live jobs on its public page (GET /api/jobs?companyId=, #26). Lives in the job feature and is
// passed into CompanyPage by the route, so company and job never import each other.

const STEP = 6;
/** Backend page-size cap. */
const MAX = 50;

export default function CompanyJobs({ companyId }: { companyId: string }) {
  const [size, setSize] = useState(STEP);
  const { data, isLoading, isFetching, error, refetch } = useSearchJobsQuery({ companyId, page: 0, size });

  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (isLoading)
    return (
      <List aria-busy="true" aria-label="Loading open jobs">
        {Array.from({ length: 3 }, (_, i) => (
          <JobCardSkeleton key={i} $layout="row" />
        ))}
      </List>
    );
  if (!data?.items.length)
    return <Empty>No open jobs right now. Companies post new roles often — check back soon.</Empty>;

  const more = Math.min(data.totalItems, MAX) - data.items.length;
  return (
    <>
      <List>
        {data.items.map((job) => (
          <JobCard key={job.id} job={job} layout="row" />
        ))}
      </List>
      {more > 0 && (
        // Bigger page of the same query: the cards already shown stay, the next ones are added below.
        <Button block loading={isFetching} onClick={() => setSize((n) => Math.min(n + STEP, MAX))}>
          Show {formatCount(Math.min(more, STEP))} more
        </Button>
      )}
    </>
  );
}

const List = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${p(12)};
`;

const Empty = styled.p`
  margin: 0;
  color: var(--muted);
  font-size: ${p(14)};
  line-height: ${p(22)};
`;
