"use client";

import { useState } from "react";
import { App, Button, Tooltip } from "antd";
import { Trash2, UserCheck, UserX } from "lucide-react";
import styled from "styled-components";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { parseApiError } from "@/lib/parseApiError";
import { s } from "@/styles/scale";
import { useDeleteUserMutation, useSetUserSuspendedMutation } from "../api/adminApi";
import type { AdminUser } from "../types/admin.types";
import { USER_ROLE_LABEL } from "../utils/userLabels";

type UserActionsProps = {
  user: AdminUser;
  /** Why actions are off for this row ("You", "Main admin"…); undefined = allowed. */
  lockedReason?: string;
  /** Text buttons (drawer footer, template AdminUserDetail) instead of the table's icon buttons. */
  labelled?: boolean;
};

// Backend refuses to delete an owner who still owns a company (409): say so before the click.
// ownsCompany is false once the company is CLOSED (backend #15), so Delete enables by itself.
const DELETE_BLOCKED = "Owns a running company — transfer ownership or close the company first";

/** Suspend (confirm) · Unsuspend (direct, it only gives access back) · Delete (confirm, permanent). */
export default function UserActions({ user, lockedReason, labelled = false }: UserActionsProps) {
  const { message } = App.useApp();
  const [setSuspended, suspending] = useSetUserSuspendedMutation();
  const [deleteUser, deleting] = useDeleteUserMutation();
  const [dialog, setDialog] = useState<"suspend" | "delete" | null>(null);
  const isSuspended = user.status === "SUSPENDED";

  if (lockedReason) return labelled ? null : <Locked>{lockedReason}</Locked>;

  const changeSuspension = async (suspended: boolean) => {
    try {
      await setSuspended({ id: user.id, suspended }).unwrap();
      message.success(suspended ? `${user.email} suspended and signed out` : `${user.email} can sign in again`);
    } catch (err) {
      message.error(parseApiError(err, "Couldn't change this account. Try again."));
    } finally {
      setDialog(null);
    }
  };

  const remove = async () => {
    try {
      await deleteUser(user.id).unwrap();
      message.success(`${user.email} deleted`);
    } catch (err) {
      // e.g. "owns a company — transfer ownership first" comes from the backend as-is.
      message.error(parseApiError(err, "Couldn't delete this account. Try again."));
    } finally {
      setDialog(null);
    }
  };

  const suspendProps = isSuspended
    ? {
        icon: <UserCheck aria-hidden />,
        loading: suspending.isLoading,
        onClick: () => changeSuspension(false),
        "aria-label": `Unsuspend ${user.email}`,
      }
    : { icon: <UserX aria-hidden />, onClick: () => setDialog("suspend"), "aria-label": `Suspend ${user.email}` };
  const deleteProps = {
    icon: <Trash2 aria-hidden />,
    disabled: user.ownsCompany,
    onClick: () => setDialog("delete"),
    "aria-label": `Delete ${user.email}`,
  };

  return (
    <Actions $labelled={labelled}>
      {labelled ? (
        <>
          <Button {...suspendProps}>{isSuspended ? "Unsuspend" : "Suspend"}</Button>
          <Tooltip title={user.ownsCompany ? DELETE_BLOCKED : undefined}>
            <Button danger {...deleteProps}>
              Delete
            </Button>
          </Tooltip>
        </>
      ) : (
        <>
          {/* Icon buttons keep the column narrow; the tooltip names the action, aria-label names it for screen readers. */}
          <Tooltip title={isSuspended ? "Unsuspend" : "Suspend"}>
            <IconButton size="small" $tone={isSuspended ? "ok" : "warn"} {...suspendProps} />
          </Tooltip>
          <Tooltip title={user.ownsCompany ? DELETE_BLOCKED : "Delete"}>
            <IconButton size="small" $tone="bad" {...deleteProps} />
          </Tooltip>
        </>
      )}

      <ConfirmDialog
        open={dialog === "suspend"}
        icon={<UserX />}
        title="Suspend this account?"
        subject={`${user.email} · ${USER_ROLE_LABEL[user.role]}`}
        confirmText="Suspend"
        loading={suspending.isLoading}
        onConfirm={() => changeSuspension(true)}
        onCancel={() => setDialog(null)}
      >
        <ul>
          <li>They&apos;re signed out on every device at once.</li>
          <li>They can&apos;t sign in until you unsuspend them.</li>
          <li>Nothing is deleted — jobs, applications and data stay.</li>
        </ul>
      </ConfirmDialog>

      <ConfirmDialog
        open={dialog === "delete"}
        icon={<Trash2 />}
        title="Delete this account for good?"
        subject={`${user.email} · ${USER_ROLE_LABEL[user.role]}`}
        confirmText="Delete account"
        loading={deleting.isLoading}
        onConfirm={remove}
        onCancel={() => setDialog(null)}
      >
        <p>
          Their account and personal data are removed. <b>This can&apos;t be undone.</b>
        </p>
      </ConfirmDialog>
    </Actions>
  );
}

const Actions = styled.span<{ $labelled: boolean }>`
  display: flex;
  justify-content: ${({ $labelled }) => ($labelled ? "flex-end" : "center")};
  gap: ${({ $labelled }) => s($labelled ? 8 : 6)};

  /* Compact layout: drawer buttons match the 36px header buttons, not the 48px form height. */
  ${({ $labelled }) => $labelled && `&& .ant-btn { height: ${s(36)}; padding-inline: ${s(14)}; }`}
`;

/* Square icon button; the icon takes the action's colour on hover / focus. */
const IconButton = styled(Button)<{ $tone: "ok" | "warn" | "bad" }>`
  && {
    width: 26px;
    padding: 0;
    color: var(--muted);
  }

  && svg {
    width: 15px;
    height: 15px;
  }

  &&:not(:disabled):hover,
  &&:not(:disabled):focus-visible {
    color: ${({ $tone }) => `var(--${$tone})`};
    border-color: ${({ $tone }) => `var(--${$tone})`};
  }
`;

const Locked = styled.span`
  display: block;
  text-align: center;
  font-size: ${s(13)};
  color: var(--faint);
  white-space: nowrap;
`;
