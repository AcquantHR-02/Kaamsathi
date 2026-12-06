"use client";

import { Button } from "antd";
import { motion } from "motion/react";
import { RotateCw } from "lucide-react";
import styled from "styled-components";
import PageHeader from "@/components/layout/PageHeader";
import ErrorState from "@/components/ui/ErrorState";
import { formatTime } from "@/lib/format";
import { s } from "@/styles/scale";
import { fadeRise, stagger } from "@/styles/motion";
import { useDashboardQuery, useDashboardTrendsQuery } from "../api/adminApi";
import ActivityTrends from "./ActivityTrends";
import { CompanyPipeline, Marketplace, UserMix } from "./DashboardBreakdowns";
import DashboardKpis from "./DashboardKpis";
import { CompanyQueue, PaymentQueue } from "./ReviewQueues";

/**
 * Admin home (template 11-admin/AdminDashboard): numbers → decisions waiting → how the portal is doing.
 * No "Recent admin actions" panel (user 2026-11-29): the Audit log page covers it.
 * Decisions sit right under the numbers ("everything that needs a human decision is on this page").
 */
export default function AdminDashboard() {
  const { data, error, isFetching, refetch } = useDashboardQuery();
  // Same cache entry as the Activity card's default range, so this costs no extra request.
  const { data: trends, refetch: refetchTrends } = useDashboardTrendsQuery(30);

  const refresh = () => {
    refetch();
    refetchTrends();
  };

  return (
    <Page variants={stagger(0.07)} initial="hidden" animate="show">
      <motion.div variants={fadeRise}>
        <PageHeader
          title="Overview"
          subtitle="Everything that needs a human decision is on this page."
          actions={
            <Actions>
              {data && <Updated>Updated {formatTime(data.generatedAt)}</Updated>}
              <Button icon={<RotateCw size={16} aria-hidden />} loading={isFetching} onClick={refresh}>
                Refresh
              </Button>
            </Actions>
          }
        />
      </motion.div>

      {error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <motion.div variants={fadeRise}>
          <DashboardKpis data={data} points={trends?.points} />
        </motion.div>
      )}

      <Grid2 variants={fadeRise}>
        <CompanyQueue />
        <PaymentQueue />
      </Grid2>

      <Insights variants={fadeRise}>
        <ActivityTrends />
        <UserMix data={data} />
      </Insights>

      <Grid2 variants={fadeRise}>
        <CompanyPipeline data={data} />
        <Marketplace data={data} />
      </Grid2>
    </Page>
  );
}

const Page = styled(motion.div)`
  display: flex;
  flex-direction: column;
  gap: ${s(16)};
  padding-bottom: ${s(8)};
`;

const Actions = styled.div`
  display: flex;
  align-items: center;
  gap: ${s(12)};

  .ant-btn {
    height: ${s(36)};
  }
`;

const Updated = styled.span`
  font-size: ${s(13)};
  color: var(--faint);
  white-space: nowrap;
`;

const Grid2 = styled(motion.div)`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, ${s(420)}), 1fr));
  gap: ${s(16)};
`;

/* Trend chart wide, role mix narrow; stacks under 1100px. */
const Insights = styled(motion.div)`
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(${s(300)}, 1fr);
  gap: ${s(16)};

  @media (max-width: 1100px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;
