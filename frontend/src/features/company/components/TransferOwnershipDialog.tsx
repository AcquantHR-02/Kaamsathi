"use client";

import { useState } from "react";
import { App, Select } from "antd";
import { ArrowLeftRight } from "lucide-react";
import styled from "styled-components";
import ConfirmDialog, { DialogField } from "@/components/ui/ConfirmDialog";
import { parseApiError } from "@/lib/parseApiError";
import { s } from "@/styles/scale";
import { useTransferCompanyOwnershipMutation } from "../api/companyApi";
import type { AdminCompanyDetail, CompanyMember } from "../types/company.types";

type TransferOwnershipDialogProps = {
  company: AdminCompanyDetail;
  open: boolean;
  onClose: () => void;
};

const display = (m: CompanyMember) => m.fullName ?? m.email;

/** Backend accepts only an ACTIVE recruiter of this company; the old owner stays on as a recruiter. */
export const transferCandidates = (company: AdminCompanyDetail) =>
  company.team.filter((m) => m.role === "RECRUITER" && m.status === "ACTIVE");

export default function TransferOwnershipDialog({ company, open, onClose }: TransferOwnershipDialogProps) {
  const { message } = App.useApp();
  const [transfer, { isLoading }] = useTransferCompanyOwnershipMutation();
  const [newOwnerId, setNewOwnerId] = useState<string>();
  const candidates = transferCandidates(company);
  const chosen = candidates.find((m) => m.id === newOwnerId);
  const owner = company.owner;

  const close = () => {
    setNewOwnerId(undefined);
    onClose();
  };

  const confirm = async () => {
    if (!chosen) return;
    try {
      await transfer({ id: company.id, newOwnerId: chosen.id }).unwrap();
      message.success(`${display(chosen)} now owns ${company.name}`);
      close();
    } catch (err) {
      message.error(parseApiError(err, "Couldn't transfer the company. Try again."));
    }
  };

  return (
    <ConfirmDialog
      open={open}
      icon={<ArrowLeftRight />}
      title="Transfer ownership"
      subject={company.name}
      confirmText="Transfer"
      loading={isLoading}
      confirmDisabled={!chosen}
      onConfirm={confirm}
      onCancel={close}
    >
      <Fields>
        <DialogField>
          <label htmlFor="new-owner">New owner</label>
          <Select
            id="new-owner"
            placeholder="Pick an active recruiter"
            value={newOwnerId}
            onChange={setNewOwnerId}
            disabled={isLoading}
            options={candidates.map((m) => ({
              value: m.id,
              label: m.fullName ? `${m.fullName} · ${m.email}` : m.email,
            }))}
          />
        </DialogField>
        <ul>
          <li>{chosen ? display(chosen) : "They"} become the owner: billing, team and company profile.</li>
          {owner && <li>{display(owner)} stays in the team as a recruiter.</li>}
          <li>Both need to sign in again.</li>
        </ul>
      </Fields>
    </ConfirmDialog>
  );
}

const Fields = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${s(16)};
`;
