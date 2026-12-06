"use client";

import { useId, useState, type ReactNode } from "react";
import { Input } from "antd";
import styled from "styled-components";
import ConfirmDialog, { DialogField } from "@/components/ui/ConfirmDialog";
import { s } from "@/styles/scale";

// Backend reason DTOs (reject company / payment, suspend, close, block job): @NotBlank, max 500.
export const REASON_MAX = 500;

type ReasonDialogProps = {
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

/** Admin action someone else will read the reason for (reject, suspend, close), so the reason is required. */
export default function ReasonDialog({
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
}: ReasonDialogProps) {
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
      <Stack>
        {children}
        <ReasonField label={label} placeholder={placeholder} value={reason} onChange={setReason} disabled={loading} />
      </Stack>
    </ConfirmDialog>
  );
}

type ReasonFieldProps = {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

/** Required reason box used by every reason popup (also Block job): template sizes + counter row. */
export function ReasonField({ label, placeholder, value, onChange, disabled }: ReasonFieldProps) {
  const fieldId = useId();
  const metaId = useId();
  return (
    <DialogField>
      <label htmlFor={fieldId}>{label}</label>
      <ReasonInput
        id={fieldId}
        autoFocus
        value={value}
        maxLength={REASON_MAX}
        autoSize={{ minRows: 3, maxRows: 6 }}
        placeholder={placeholder}
        aria-describedby={metaId}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
      />
      {/* Own row instead of AntD's showCount: that one floats below the box and crowds the buttons. */}
      <Meta id={metaId}>
        <span>Saved in the audit log.</span>
        <Counter $warn={value.length >= REASON_MAX - 50}>
          {value.length} / {REASON_MAX}
        </Counter>
      </Meta>
    </DialogField>
  );
}

const Stack = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${s(16)};
`;

/* Template 12-common/ConfirmDialogs: 14/20 text, 10×12 padding (the global 16px input text is too loud here). */
const ReasonInput = styled(Input.TextArea)`
  && {
    padding: ${s(10)} ${s(12)};
    border-radius: ${s(12)};
    font-size: ${s(14)};
    line-height: ${s(20)};
    resize: none;
  }
`;

const Meta = styled.div`
  display: flex;
  justify-content: space-between;
  gap: ${s(12)};
  font-size: ${s(12)};
  line-height: ${s(16)};
  color: var(--faint);
`;

const Counter = styled.span<{ $warn: boolean }>`
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  color: ${({ $warn }) => ($warn ? "var(--warn)" : "inherit")};
  transition: color var(--motion-fast) var(--motion-ease);
`;
