"use client";

import { useRouter } from "next/navigation";
import { Button, Modal, Skeleton } from "antd";
import { ExternalLink, UserRound } from "lucide-react";
import styled from "styled-components";
import { DIALOG_CLASS, DialogButtons, DialogHead, DialogStyles } from "@/components/ui/ConfirmDialog";
import { DrawerNote } from "@/components/ui/DrawerParts";
import { s, vw } from "@/styles/scale";
import { useUserDetailQuery } from "../api/adminApi";
import { UserDetails } from "./UserDetailDrawer";

type UserDetailModalProps = {
  /** null = closed. Kept by the parent while closing so content doesn't vanish mid-fade. */
  userId: string | null;
  open: boolean;
  onClose: () => void;
};

/**
 * A user's details in a centred popup, opened from another screen (company team…). Read-only on purpose:
 * suspend / delete stay on the Users screen, which knows the "own account / main admin" rules.
 * Same card, header and button row as every other popup (user 2026-12-06): Close in the footer, no corner ✕.
 */
export default function UserDetailModal({ userId, open, onClose }: UserDetailModalProps) {
  const router = useRouter();
  const { data, isLoading, isError, refetch } = useUserDetailQuery(userId ?? "", { skip: !userId });

  return (
    <>
      <DialogStyles />
      <Modal
        open={open}
        onCancel={onClose}
        closable={false}
        centered
        // Two columns so a whole account fits on a laptop screen without scrolling.
        width={`min(880px, calc(${vw(100)} - 32px))`}
        destroyOnHidden
        // ks-user-modal: hook for the companies spec's axe scan.
        rootClassName={`${DIALOG_CLASS} ks-user-modal`}
        title={
          <DialogHead
            tone="calm"
            icon={<UserRound />}
            title="User details"
            subject={data ? (data.fullName ?? data.email) : "Loading…"}
          />
        }
        footer={null}
      >
        {data ? (
          <UserDetails user={data} wide />
        ) : isError && !isLoading ? (
          <DrawerNote role="alert">
            Couldn&apos;t load this user.{" "}
            <Button size="small" type="link" onClick={refetch}>
              Try again
            </Button>
          </DrawerNote>
        ) : (
          <Skeleton active avatar paragraph={{ rows: 6 }} />
        )}

        <Footer>
          <Button onClick={onClose}>Close</Button>
          <Button
            type="primary"
            icon={<ExternalLink size={16} aria-hidden />}
            disabled={!data}
            onClick={() => data && router.push(`/admin/users?q=${encodeURIComponent(data.email)}`)}
          >
            Open in Users
          </Button>
        </Footer>
      </Modal>
    </>
  );
}

const Footer = styled(DialogButtons)`
  margin-top: ${s(24)};
  padding-top: ${s(16)};
  border-top: 1px solid var(--line);
`;
