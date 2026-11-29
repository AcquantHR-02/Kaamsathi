"use client";

import { useState, type ReactNode } from "react";
import { Input } from "antd";
import styled from "styled-components";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { s } from "@/styles/scale";

// Backend RejectCompanyRequest / CompanyReasonRequest: @NotBlank, max 500.
const REASON_MAX = 500;

type CompanyReasonDialogProps = {
  open: boolean;
  title: string;
  subject: ReactNode;
  icon: ReactNode;
  /** Field label: says who reads the reason. */
  label: string;
  placeholder: string;
  confirmText: string;
  /** What happens: a short list. */
  children: ReactNode;
  loading: boolean;
  /** Resolve true to close; false keeps the dialog (and the typed reason) open after an error. */
  onConfirm: (reason: string) => Promise<boolean>;
  onCancel: () => void;
};

/** Reject / suspend / close: the company's people see the reason, so it is required. */
export default function CompanyReasonDialog({
  open,
  title,
  subject,
  icon,
  label,
  placeholder,
  confirmText,
  children,
  loading,
  onConfirm,
  onCancel,
}: CompanyReasonDialogProps) {
  const [reason, setReason] = useState("");

  const close = () => {
    setReason("");
    onCancel();
  };

  const confirm = async () => {
    if (await onConfirm(reason.trim())) setReason("");
  };

  return (
    <ConfirmDialog
      open={open}
      icon={icon}
      title={title}
      subject={subject}
      confirmText={confirmText}
      loading={loading}
      confirmDisabled={!reason.trim()}
      onConfirm={confirm}
      onCancel={close}
    >
      <Fields>
        {children}
        <label htmlFor="company-reason">{label}</label>
        <Input.TextArea
          id="company-reason"
          autoFocus
          value={reason}
          maxLength={REASON_MAX}
          showCount
          autoSize={{ minRows: 3, maxRows: 6 }}
          placeholder={placeholder}
          onChange={(e) => setReason(e.target.value)}
          disabled={loading}
        />
      </Fields>
    </ConfirmDialog>
  );
}

const Fields = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${s(10)};

  > label {
    margin-top: ${s(4)};
    font-weight: 600;
    color: var(--ink);
  }
`;
