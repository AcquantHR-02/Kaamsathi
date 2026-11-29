"use client";

import { useRouter } from "next/navigation";
import { Button, Modal, Skeleton } from "antd";
import { ExternalLink } from "lucide-react";
import styled from "styled-components";
import { DrawerNote } from "@/components/ui/DrawerParts";
import { s } from "@/styles/scale";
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
 */
export default function UserDetailModal({ userId, open, onClose }: UserDetailModalProps) {
  const router = useRouter();
  const { data, isLoading, isError, refetch } = useUserDetailQuery(userId ?? "", { skip: !userId });

  return (
    <Modal
      open={open}
      onCancel={onClose}
      title="User details"
      centered
      // Two columns so a whole account fits on a laptop screen without scrolling.
      width="min(880px, calc(100vw - 32px))"
      destroyOnHidden
      rootClassName="ks-user-modal"
      footer={[
        <FooterButton
          key="open"
          icon={<ExternalLink size={16} aria-hidden />}
          disabled={!data}
          onClick={() => data && router.push(`/admin/users?q=${encodeURIComponent(data.email)}`)}
        >
          Open in Users
        </FooterButton>,
      ]}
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
    </Modal>
  );
}

/* Compact layout: popup buttons match the 36px header buttons, not the 48px form height. */
const FooterButton = styled(Button)`
  && {
    height: ${s(36)};
  }
`;
