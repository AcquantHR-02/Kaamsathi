import type { BadgeTone } from "@/components/ui/StatusBadge";
import type { JobStatus, JobType, WorkMode } from "../types/job.types";

// Badge wording from template 05-job/AdminJobs (● Active · — Closed · ⊘ Blocked).

export const JOB_STATUS: Record<JobStatus, { label: string; tone: BadgeTone }> = {
  DRAFT: { label: "Draft", tone: "neutral" },
  ACTIVE: { label: "● Active", tone: "ok" },
  CLOSED: { label: "— Closed", tone: "neutral" },
  EXPIRED: { label: "◷ Expired", tone: "neutral" },
  BLOCKED: { label: "⊘ Blocked", tone: "bad" },
};

export const WORK_MODE_LABEL: Record<WorkMode, string> = {
  REMOTE: "Remote",
  HYBRID: "Hybrid",
  ONSITE: "Onsite",
};

export const JOB_TYPE_LABEL: Record<JobType, string> = {
  FULL_TIME: "Full-time",
  PART_TIME: "Part-time",
  INTERNSHIP: "Internship",
  CONTRACT: "Contract",
};

export const isJobStatus = (v: string | null): v is JobStatus => !!v && v in JOB_STATUS;
