"use client";

import { Skeleton } from "antd";
import { motion } from "motion/react";
import { Ban, CheckCircle2, Clock3, Lock, XCircle } from "lucide-react";
import styled from "styled-components";
import BarList from "@/components/ui/chart/BarList";
import Donut from "@/components/ui/chart/Donut";
import Panel, { PanelBody } from "@/components/ui/Panel";
import { formatCount, formatRupees } from "@/lib/format";
import { s } from "@/styles/scale";
import { EASE_OUT } from "@/styles/tokens";
import type { Dashboard } from "../types/admin.types";

// Snapshot breakdowns from /admin/dashboard: who uses the portal, where companies are, how the marketplace runs.

const ICON = 14;

function Loading({ height }: { height: number }) {
  return <Skeleton.Node active style={{ width: "100%", height, borderRadius: 12 }} />;
}

export function UserMix({ data }: { data?: Dashboard }) {
  return (
    <Panel title="Who uses Kaamsathi" subtitle="Accounts by role" link={{ href: "/admin/users", label: "Users" }}>
      <PanelBody>
        {!data ? (
          <Loading height={300} />
        ) : (
          <>
            <Donut
              title="Accounts by role"
              caption="users"
              parts={[
                { key: "seekers", label: "Job seekers", color: "var(--chart1)", value: data.users.seekers },
                { key: "owners", label: "Company owners", color: "var(--chart2)", value: data.users.companyOwners },
                { key: "recruiters", label: "Recruiters", color: "var(--chart3)", value: data.users.recruiters },
              ]}
            />
            <Foot>
              {formatCount(data.users.admins)} admins not counted · {formatCount(data.users.suspended)} suspended
            </Foot>
          </>
        )}
      </PanelBody>
    </Panel>
  );
}

export function CompanyPipeline({ data }: { data?: Dashboard }) {
  const c = data?.companies;
  const all = c ? c.pending + c.verified + c.suspended + c.rejected + c.closed : 0;
  // Of the companies an admin has decided on, how many were let in.
  const decided = c ? c.verified + c.suspended + c.rejected : 0;
  const approvalRate = c && decided ? Math.round(((c.verified + c.suspended) / decided) * 100) : null;
  const href = (status: string) => `/admin/companies?status=${status}`;

  return (
    <Panel
      title="Company pipeline"
      subtitle={c ? `${formatCount(all)} companies registered` : "Companies by status"}
      link={{ href: "/admin/companies", label: "Companies" }}
    >
      <PanelBody>
        {!c ? (
          <Loading height={220} />
        ) : (
          <>
            <BarList
              title="Companies by status"
              items={[
                {
                  key: "PENDING",
                  label: "Waiting",
                  value: c.pending,
                  href: href("PENDING"),
                  icon: <Clock3 size={ICON} />,
                },
                {
                  key: "VERIFIED",
                  label: "Verified",
                  value: c.verified,
                  href: href("VERIFIED"),
                  icon: <CheckCircle2 size={ICON} />,
                },
                {
                  key: "SUSPENDED",
                  label: "Suspended",
                  value: c.suspended,
                  href: href("SUSPENDED"),
                  icon: <Ban size={ICON} />,
                },
                {
                  key: "REJECTED",
                  label: "Rejected",
                  value: c.rejected,
                  href: href("REJECTED"),
                  icon: <XCircle size={ICON} />,
                },
                { key: "CLOSED", label: "Closed", value: c.closed, href: href("CLOSED"), icon: <Lock size={ICON} /> },
              ]}
            />
            {approvalRate !== null && (
              <Foot>
                <b>{approvalRate}%</b> of reviewed companies were verified
              </Foot>
            )}
          </>
        )}
      </PanelBody>
    </Panel>
  );
}

export function Marketplace({ data }: { data?: Dashboard }) {
  if (!data) {
    return (
      <Panel title="Marketplace health" subtitle="Money and jobs right now">
        <PanelBody>
          <Loading height={220} />
        </PanelBody>
      </Panel>
    );
  }

  const { payments, jobs, applications } = data;
  const avgTicket = payments.approved ? Math.round(payments.approvedRupees / payments.approved) : 0;
  const perJob = jobs.live ? applications.last30Days / jobs.live : 0;
  const expiringShare = jobs.live ? Math.min(100, Math.round((jobs.expiringThisWeek / jobs.live) * 100)) : 0;

  return (
    <Panel title="Marketplace health" subtitle="Money and jobs right now">
      <PanelBody>
        <Figures>
          <Figure>
            <span>Revenue approved</span>
            <b>{formatRupees(payments.approvedRupees)}</b>
            <small>{formatCount(payments.approved)} payments, all time</small>
          </Figure>
          <Figure>
            <span>Average payment</span>
            <b>{formatRupees(avgTicket)}</b>
            <small>
              {payments.pendingApproval
                ? `${formatCount(payments.pendingApproval)} waiting for review`
                : "Nothing waiting"}
            </small>
          </Figure>
          <Figure>
            <span>Applications per live job</span>
            <b>{perJob.toFixed(perJob >= 10 ? 0 : 1)}</b>
            <small>Last 30 days</small>
          </Figure>
          <Figure>
            <span>Live jobs</span>
            <b>{formatCount(jobs.live)}</b>
            <small>Visible in search</small>
          </Figure>
        </Figures>

        <Meter>
          <div className="row">
            <span>Expiring this week</span>
            <b>
              {formatCount(jobs.expiringThisWeek)} <small>· {expiringShare}% of live jobs</small>
            </b>
          </div>
          <div
            className="track"
            role="meter"
            aria-label="Live jobs expiring this week"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={expiringShare}
            aria-valuetext={`${expiringShare}%`}
          >
            <motion.span
              className="fill"
              initial={{ width: 0 }}
              animate={{ width: `${expiringShare}%` }}
              transition={{ duration: 0.8, delay: 0.2, ease: EASE_OUT }}
            />
          </div>
        </Meter>
      </PanelBody>
    </Panel>
  );
}

const Foot = styled.p`
  margin: ${s(16)} 0 0;
  padding-top: ${s(12)};
  border-top: 1px solid var(--line);
  font-size: ${s(13)};
  line-height: ${s(18)};
  color: var(--muted);

  b {
    color: var(--ink);
  }
`;

const Figures = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: ${s(12)};
`;

const Figure = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${s(2)};
  min-width: 0;
  padding: ${s(12)} ${s(14)};
  border-radius: ${s(12)};
  background: var(--sunken);

  span {
    font-size: ${s(12)};
    line-height: ${s(16)};
    color: var(--muted);
  }

  b {
    font-size: ${s(20)};
    line-height: ${s(28)};
    font-weight: 700;
    letter-spacing: -0.01em;
  }

  small {
    font-size: ${s(12)};
    line-height: ${s(16)};
    color: var(--faint);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
`;

const Meter = styled.div`
  margin-top: ${s(16)};

  .row {
    display: flex;
    justify-content: space-between;
    gap: ${s(8)};
    margin-bottom: ${s(8)};
    font-size: ${s(13)};
    line-height: ${s(18)};
    color: var(--muted);
  }

  .row b {
    color: var(--ink);
    font-variant-numeric: tabular-nums;
  }

  .row small {
    font-weight: 400;
    color: var(--faint);
  }

  .track {
    height: ${s(8)};
    border-radius: ${s(999)};
    background: var(--warnt);
    overflow: hidden;
  }

  .fill {
    display: block;
    height: 100%;
    border-radius: ${s(999)};
    background: var(--warn);
  }
`;
