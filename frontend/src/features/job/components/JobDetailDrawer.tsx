"use client";

import { useMemo } from "react";
import { App, Avatar, Button, Drawer } from "antd";
import { Ban, PlayCircle } from "lucide-react";
import styled from "styled-components";
import {
  DETAIL_DRAWER_STYLES,
  DrawerBody,
  DrawerFact,
  DrawerFacts,
  DrawerNotice,
  DrawerProfile,
  DrawerSection,
  DrawerTile,
  DrawerTiles,
} from "@/components/ui/DrawerParts";
import StatusBadge from "@/components/ui/StatusBadge";
import { AdminHistory } from "@/features/admin";
import { useAllMasterItemsQuery } from "@/features/masterdata";
import { formatCount, formatDate, formatRupees } from "@/lib/format";
import { initials } from "@/lib/initials";
import { parseApiError } from "@/lib/parseApiError";
import { s } from "@/styles/scale";
import { useUnblockJobMutation } from "../api/jobApi";
import type { AdminJob } from "../types/job.types";
import { JOB_STATUS, JOB_TYPE_LABEL, WORK_MODE_LABEL } from "../utils/jobLabels";

type JobDetailDrawerProps = {
  /** Kept by the parent while the drawer fades out, so the content doesn't vanish. */
  job: AdminJob | null;
  open: boolean;
  /** "Pune · Hybrid": the same text as the table's Location column. */
  where: string;
  onClose: () => void;
  onBlock: (job: AdminJob) => void;
};

/** One job, opened from a row of Admin → Jobs: what was posted, by whom, its state, and Block / Unblock. */
export default function JobDetailDrawer({ job, open, where, onClose, onBlock }: JobDetailDrawerProps) {
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Job details"
      footer={job && <JobActions job={job} onBlock={() => onBlock(job)} />}
      placement="right"
      size={480}
      destroyOnHidden
      styles={DETAIL_DRAWER_STYLES}
    >
      {job && <JobDetails job={job} where={where} />}
    </Drawer>
  );
}

function JobDetails({ job, where }: { job: AdminJob; where: string }) {
  // Names come from master data (incl. hidden items: old jobs keep them). Cached, the table loads cities too.
  const { data: categories } = useAllMasterItemsQuery("categories");
  const { data: skills } = useAllMasterItemsQuery("skills");
  const category = categories?.find((c) => c.id === job.categoryId)?.name;
  const skillNames = useMemo(() => {
    const byId = new Map(skills?.map((sk) => [sk.id, sk.name]));
    return job.skillIds.map((id) => byId.get(id)).filter((n): n is string => !!n);
  }, [skills, job.skillIds]);

  const status = JOB_STATUS[job.status];
  const ended = job.closedAt ?? (job.status === "EXPIRED" ? job.expiresAt : null);

  return (
    <DrawerBody>
      <DrawerProfile
        avatar={
          <Avatar size={52} shape="square" alt="">
            {initials(job.company.name)}
          </Avatar>
        }
        title={job.title}
        sub={`${job.company.name} · ${where}`}
        badges={
          <>
            <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
            <StatusBadge tone="indigo">{JOB_TYPE_LABEL[job.jobType]}</StatusBadge>
            {job.newEmployer && <StatusBadge tone="warn">New employer</StatusBadge>}
          </>
        }
      />

      {job.status === "BLOCKED" && (
        <DrawerNotice tone="bad">
          Blocked{job.blockedReason ? ` — “${job.blockedReason}”` : ""}. Hidden from search; the company can&apos;t
          reopen it.
        </DrawerNotice>
      )}

      <DrawerTiles>
        <DrawerTile label="Applications" value={formatCount(job.applications)} />
        <DrawerTile label="Posted" value={formatDate(job.createdAt)} />
        {ended ? (
          <DrawerTile label="Ended" value={formatDate(ended)} />
        ) : (
          <DrawerTile label="Expires" value={formatDate(job.expiresAt)} />
        )}
      </DrawerTiles>

      <DrawerSection title="Job">
        <DrawerFacts>
          <DrawerFact label="Category" muted={!category}>
            {category ?? "—"}
          </DrawerFact>
          <DrawerFact label="Work mode">{WORK_MODE_LABEL[job.workMode]}</DrawerFact>
          <DrawerFact label="Experience">{experienceLabel(job)}</DrawerFact>
          <DrawerFact label="Salary" muted={job.salaryMin === null && job.salaryMax === null}>
            {salaryLabel(job)}
          </DrawerFact>
          <DrawerFact label="Skills" wide muted={!skillNames.length}>
            {skillNames.length ? skillNames.join(", ") : "—"}
          </DrawerFact>
        </DrawerFacts>
      </DrawerSection>

      <DrawerSection title="Description">
        <Description>{job.description}</Description>
      </DrawerSection>

      <AdminHistory
        targetId={job.id}
        title="Recent admin actions"
        emptyText="No admin actions on this job yet."
        size={3}
      />
    </DrawerBody>
  );
}

/** Same actions as the table row: Block opens the reason dialog; Unblock needs no confirm. */
function JobActions({ job, onBlock }: { job: AdminJob; onBlock: () => void }) {
  const { message } = App.useApp();
  const [unblock, { isLoading }] = useUnblockJobMutation();

  const doUnblock = async () => {
    try {
      await unblock(job.id).unwrap();
      message.success(`“${job.title}” unblocked. It stays closed until the company reopens it.`);
    } catch (err) {
      message.error(parseApiError(err, "Couldn't unblock it. Try again."));
    }
  };

  return (
    <Footer>
      {job.status === "BLOCKED" ? (
        <Button icon={<PlayCircle aria-hidden />} loading={isLoading} onClick={doUnblock}>
          Unblock
        </Button>
      ) : (
        <Button danger icon={<Ban aria-hidden />} onClick={onBlock}>
          Block job
        </Button>
      )}
    </Footer>
  );
}

const experienceLabel = ({ experienceMin: min, experienceMax: max }: AdminJob) => {
  if (max === null) return `${min}+ years`;
  if (min === max) return `${min} ${min === 1 ? "year" : "years"}`;
  return `${min}–${max} years`;
};

const salaryLabel = ({ salaryMin: min, salaryMax: max }: AdminJob) => {
  if (min === null && max === null) return "Not shown";
  if (min !== null && max !== null && min !== max) return `${formatRupees(min)} – ${formatRupees(max)} a year`;
  return `${formatRupees((min ?? max)!)} a year`;
};

const Description = styled.p`
  margin: 0;
  font-size: ${s(14)};
  line-height: ${s(22)};
  white-space: pre-wrap;
  overflow-wrap: anywhere;
`;

const Footer = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: ${s(8)};

  .ant-btn {
    height: ${s(36)};
    padding-inline: ${s(14)};
  }
`;
