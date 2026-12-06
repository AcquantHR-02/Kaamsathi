"use client";

import { Skeleton } from "antd";
import { motion } from "motion/react";
import { Briefcase, Building2, FileText, IndianRupee, Users } from "lucide-react";
import styled from "styled-components";
import Sparkline from "@/components/ui/chart/Sparkline";
import StatTile from "@/components/ui/StatTile";
import { formatCount } from "@/lib/format";
import { s } from "@/styles/scale";
import { fadeRise, stagger } from "@/styles/motion";
import type { Dashboard, TrendPoint } from "../types/admin.types";
import { signups } from "../utils/trendSeries";

// Five headline numbers (template tiles). Each links to the list it counts; sparklines appear once trends ship.

type DashboardKpisProps = { data?: Dashboard; points?: TrendPoint[] };

const ICON = 16;

export default function DashboardKpis({ data, points }: DashboardKpisProps) {
  if (!data) {
    return (
      <Tiles aria-busy="true" aria-label="Loading numbers">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton.Node key={i} active style={{ width: "100%", height: 118, borderRadius: 16 }} />
        ))}
      </Tiles>
    );
  }

  const { users, companies, jobs, applications, payments } = data;
  // Admins excluded: "Users" means people using the portal.
  const people = users.seekers + users.companyOwners + users.recruiters;
  const spark = (pick: (p: TrendPoint) => number) =>
    points?.length ? <Sparkline values={points.slice(-14).map(pick)} width={80} /> : undefined;
  const waiting = (n: number) => (n ? `${formatCount(n)} waiting` : "None waiting");

  return (
    <Tiles as={motion.div} variants={stagger(0.05)} initial="hidden" animate="show">
      <motion.div variants={fadeRise}>
        <StatTile
          label="Users"
          value={people}
          icon={<Users size={ICON} />}
          hint={`+${formatCount(users.newThisWeek)} this week`}
          trend={spark(signups)}
          href="/admin/users"
        />
      </motion.div>
      <motion.div variants={fadeRise}>
        <StatTile
          label="Verified companies"
          value={companies.verified}
          icon={<Building2 size={ICON} />}
          hint={waiting(companies.pending)}
          trend={spark((p) => p.companyOwners)}
          href="/admin/companies"
        />
      </motion.div>
      <motion.div variants={fadeRise}>
        <StatTile
          label="Active jobs"
          value={jobs.live}
          icon={<Briefcase size={ICON} />}
          hint={
            jobs.expiringThisWeek ? `${formatCount(jobs.expiringThisWeek)} expire this week` : "None expire this week"
          }
          trend={spark((p) => p.jobsPosted)}
          href="/admin/jobs"
        />
      </motion.div>
      <motion.div variants={fadeRise}>
        <StatTile
          label="Applications"
          value={applications.last30Days}
          icon={<FileText size={ICON} />}
          hint={`Last 30 days · ${formatCount(applications.total)} total`}
          trend={spark((p) => p.applications)}
        />
      </motion.div>
      <motion.div variants={fadeRise}>
        <StatTile
          label="Approved payments"
          value={payments.approved}
          icon={<IndianRupee size={ICON} />}
          hint={waiting(payments.pendingApproval)}
          trend={spark((p) => p.revenueRupees)}
          href="/admin/payments"
        />
      </motion.div>
    </Tiles>
  );
}

const Tiles = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(${s(200)}, 1fr));
  gap: ${s(16)};

  > div {
    min-width: 0;
  }

  > div > a,
  > div > div {
    height: 100%;
  }

  .ant-skeleton-node,
  .ant-skeleton-node > * {
    width: 100% !important;
  }
`;
