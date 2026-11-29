"use client";

import { useState } from "react";
import { App, Checkbox, Input } from "antd";
import { Ban } from "lucide-react";
import styled from "styled-components";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { useSuspendCompanyMutation } from "@/features/company";
import { formatCount } from "@/lib/format";
import { parseApiError } from "@/lib/parseApiError";
import { s } from "@/styles/scale";
import { useBlockJobMutation } from "../api/jobApi";
import type { AdminJob } from "../types/job.types";

const REASON_MAX = 500;

type BlockJobDialogProps = {
  /** Kept by the parent while closing so the text doesn't vanish mid-fade. */
  job: AdminJob | null;
  open: boolean;
  onClose: () => void;
};

/**
 * Block with a reason the company sees (template AdminJobs "Block this job"). The template's "Also suspend the
 * company owner" became "Also suspend the company": since V26 a company suspend hides all its jobs and pauses the
 * team, which is what a scam post needs; suspending one person left the recruiters posting.
 */
export default function BlockJobDialog({ job, open, onClose }: BlockJobDialogProps) {
  const { message } = App.useApp();
  const [blockJob, blocking] = useBlockJobMutation();
  const [suspendCompany, suspending] = useSuspendCompanyMutation();
  const [reason, setReason] = useState("");
  const [alsoSuspend, setAlsoSuspend] = useState(false);
  const busy = blocking.isLoading || suspending.isLoading;

  const close = () => {
    setReason("");
    setAlsoSuspend(false);
    onClose();
  };

  const confirm = async () => {
    if (!job) return;
    const why = reason.trim();
    try {
      await blockJob({ id: job.id, reason: why }).unwrap();
    } catch (err) {
      message.error(parseApiError(err, "Couldn't block the job. Try again."));
      return;
    }
    if (!alsoSuspend) {
      message.success(`“${job.title}” blocked`);
      close();
      return;
    }
    try {
      await suspendCompany({ id: job.company.id, reason: why }).unwrap();
      message.success(`“${job.title}” blocked and ${job.company.name} suspended`);
    } catch (err) {
      // The block already went through; say exactly which half failed (e.g. company not VERIFIED → 409).
      message.warning(`Job blocked, but the company wasn't suspended: ${parseApiError(err, "try again")}`);
    }
    close();
  };

  const applications = job?.applications ?? 0;

  return (
    <ConfirmDialog
      open={open}
      icon={<Ban />}
      title="Block this job"
      subject={
        job && (
          <>
            {job.title} · {job.company.name} · {formatCount(applications)}{" "}
            {applications === 1 ? "application" : "applications"} so far
          </>
        )
      }
      confirmText="Block job"
      loading={busy}
      confirmDisabled={!reason.trim()}
      onConfirm={confirm}
      onCancel={close}
    >
      <Fields>
        <label htmlFor="block-reason">Reason (shown to the company)</label>
        <Input.TextArea
          id="block-reason"
          autoFocus
          value={reason}
          maxLength={REASON_MAX}
          showCount
          autoSize={{ minRows: 3, maxRows: 6 }}
          placeholder="e.g. Asks applicants to pay a registration fee. Jobs on Kaamsathi must never ask seekers for money."
          onChange={(e) => setReason(e.target.value)}
          disabled={busy}
        />
        <Checkbox checked={alsoSuspend} onChange={(e) => setAlsoSuspend(e.target.checked)} disabled={busy}>
          Also suspend {job?.company.name ?? "the company"}
          <Hint>Hides all its jobs and pauses the team. Can be undone; same reason is used.</Hint>
        </Checkbox>
        <p>Applicants are told the job was removed. The action is saved in the audit log.</p>
      </Fields>
    </ConfirmDialog>
  );
}

const Fields = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${s(10)};

  > label {
    font-weight: 600;
    color: var(--ink);
  }

  .ant-checkbox-wrapper {
    margin-top: ${s(4)};
    color: var(--ink);
  }
`;

const Hint = styled.span`
  display: block;
  font-size: ${s(13)};
  color: var(--muted);
`;
