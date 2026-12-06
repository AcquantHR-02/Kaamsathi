"use client";

import { useState } from "react";
import { Button, Skeleton } from "antd";
import { ArrowDownRight, ArrowUpRight, LineChart as LineIcon } from "lucide-react";
import styled from "styled-components";
import LineChart, { type LineSeries } from "@/components/ui/chart/LineChart";
import { Legend } from "@/components/ui/chart/ChartParts";
import Panel, { PanelBody } from "@/components/ui/Panel";
import TabStrip from "@/components/ui/TabStrip";
import { formatCount, formatRupees } from "@/lib/format";
import { s } from "@/styles/scale";
import { enterFade } from "@/styles/motion";
import { useDashboardTrendsQuery } from "../api/adminApi";
import type { TrendDays, TrendPoint } from "../types/admin.types";
import { dayLabel, dayTick, signups, total, trendsMissing, weekChange } from "../utils/trendSeries";

// Activity over time (BACKEND_REQUESTS #24). One measure family per view → one y-axis (never dual-axis).

type Metric = "signups" | "applications" | "revenue";

type MetricSpec = {
  label: string;
  /** "1,240 signups" */
  noun: string;
  format: (n: number) => string;
  headline: (p: TrendPoint) => number;
  series: { key: string; label: string; color: string; pick: (p: TrendPoint) => number }[];
};

const METRICS: Record<Metric, MetricSpec> = {
  signups: {
    label: "Signups",
    noun: "new accounts",
    format: formatCount,
    headline: signups,
    series: [
      { key: "seekers", label: "Job seekers", color: "var(--chart1)", pick: (p) => p.seekers },
      { key: "owners", label: "Company owners", color: "var(--chart2)", pick: (p) => p.companyOwners },
      { key: "recruiters", label: "Recruiters", color: "var(--chart3)", pick: (p) => p.recruiters },
    ],
  },
  applications: {
    label: "Applications",
    noun: "applications",
    format: formatCount,
    headline: (p) => p.applications,
    series: [
      { key: "applications", label: "Applications", color: "var(--chart1)", pick: (p) => p.applications },
      { key: "jobs", label: "Jobs posted", color: "var(--chart2)", pick: (p) => p.jobsPosted },
    ],
  },
  revenue: {
    label: "Revenue",
    noun: "approved",
    format: formatRupees,
    headline: (p) => p.revenueRupees,
    series: [{ key: "revenue", label: "Revenue", color: "var(--chart1)", pick: (p) => p.revenueRupees }],
  },
};

const RANGES: { key: `${TrendDays}`; label: string }[] = [
  { key: "7", label: "7 days" },
  { key: "30", label: "30 days" },
  { key: "90", label: "90 days" },
];

const CHART_HEIGHT = 232;

export default function ActivityTrends() {
  const [metric, setMetric] = useState<Metric>("signups");
  const [days, setDays] = useState<TrendDays>(30);
  const { data, error, isLoading, isFetching, refetch } = useDashboardTrendsQuery(days);
  const spec = METRICS[metric];

  const controls = (
    <>
      <TabStrip
        label="Measure"
        items={(Object.keys(METRICS) as Metric[]).map((key) => ({ key, label: METRICS[key].label }))}
        value={metric}
        onChange={setMetric}
      />
      <TabStrip label="Period" items={RANGES} value={`${days}`} onChange={(key) => setDays(Number(key) as TrendDays)} />
    </>
  );

  return (
    <Panel title="Activity" actions={controls}>
      <PanelBody>
        {isLoading ? (
          <Skeleton.Node active style={{ width: "100%", height: CHART_HEIGHT + 56, borderRadius: 12 }} />
        ) : error && trendsMissing(error) ? (
          <Empty>
            <span className="icon" aria-hidden>
              <LineIcon size={20} />
            </span>
            <b>Trends coming soon</b>
            <span>Daily signups, applications and revenue will show here once the server sends them.</span>
          </Empty>
        ) : error || !data ? (
          <Empty role="alert">
            <b>Couldn&apos;t load activity.</b>
            <Button size="small" onClick={refetch}>
              Try again
            </Button>
          </Empty>
        ) : (
          <Body key={`${metric}-${days}`} data-fetching={isFetching || undefined}>
            <Summary points={data.points} spec={spec} days={days} />
            <LineChart
              title={`${spec.label}, last ${days} days`}
              labels={data.points.map((p) => dayLabel(p.date))}
              ticks={data.points.map((p) => dayTick(p.date))}
              series={spec.series.map<LineSeries>((x) => ({ ...x, values: data.points.map(x.pick) }))}
              format={spec.format}
              height={CHART_HEIGHT}
            />
          </Body>
        )}
      </PanelBody>
    </Panel>
  );
}

function Summary({ points, spec, days }: { points: TrendPoint[]; spec: MetricSpec; days: TrendDays }) {
  const change = days >= 14 ? weekChange(points, spec.headline) : null;
  const up = (change ?? 0) >= 0;

  return (
    <SummaryRow>
      <div>
        <Big>{spec.format(total(points, spec.headline))}</Big>
        <Note>
          {spec.noun} in {days} days
          {change !== null && (
            <Delta data-up={up || undefined} data-tone={up ? "ok" : "bad"}>
              {up ? <ArrowUpRight size={14} aria-hidden /> : <ArrowDownRight size={14} aria-hidden />}
              {up ? "+" : ""}
              {change}% vs previous week
            </Delta>
          )}
        </Note>
      </div>
      {spec.series.length > 1 && (
        <Legend
          items={spec.series.map((x) => ({
            key: x.key,
            label: x.label,
            color: x.color,
            value: spec.format(total(points, x.pick)),
          }))}
        />
      )}
    </SummaryRow>
  );
}

const Body = styled.div`
  ${enterFade}
  display: flex;
  flex-direction: column;
  gap: ${s(12)};
  transition: opacity var(--motion-base) var(--motion-ease);

  &[data-fetching] {
    opacity: 0.6;
  }
`;

const SummaryRow = styled.div`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: ${s(8)} ${s(24)};
`;

const Big = styled.b`
  display: block;
  font-size: ${s(28)};
  line-height: ${s(36)};
  font-weight: 700;
  letter-spacing: -0.01em;
`;

const Note = styled.span`
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: ${s(8)};
  font-size: ${s(13)};
  line-height: ${s(18)};
  color: var(--muted);
`;

/* Direction shown with an arrow + sign, so it never relies on colour. */
const Delta = styled.span`
  display: inline-flex;
  align-items: center;
  gap: ${s(2)};
  padding: 0 ${s(6)};
  border-radius: ${s(999)};
  font-weight: 600;
  color: var(--bad);
  background: var(--badt);

  &[data-up] {
    color: var(--ok);
    background: var(--okt);
  }
`;

const Empty = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: ${s(6)};
  min-height: ${s(CHART_HEIGHT + 56)};
  padding: ${s(16)};
  border: 1px dashed var(--line);
  border-radius: ${s(12)};
  text-align: center;
  font-size: ${s(13)};
  line-height: ${s(18)};
  color: var(--muted);

  .icon {
    display: grid;
    place-items: center;
    width: ${s(40)};
    height: ${s(40)};
    margin-bottom: ${s(4)};
    border-radius: ${s(12)};
    background: var(--brand-icon-bg);
    color: var(--av);
  }

  b {
    font-size: ${s(15)};
    color: var(--ink);
  }

  span:last-child {
    max-width: ${s(360)};
  }
`;
