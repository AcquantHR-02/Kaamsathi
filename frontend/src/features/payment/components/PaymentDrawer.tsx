"use client";

import { useState } from "react";
import { App, Avatar, Button, Drawer, Image, Skeleton, Typography } from "antd";
import { Check, FileText, ImageOff, X } from "lucide-react";
import styled from "styled-components";
import {
  DETAIL_DRAWER_STYLES,
  DrawerBody,
  DrawerFact,
  DrawerFacts,
  DrawerNote,
  DrawerNotice,
  DrawerProfile,
  DrawerSection,
} from "@/components/ui/DrawerParts";
import ReasonDialog from "@/components/ui/ReasonDialog";
import StatusBadge from "@/components/ui/StatusBadge";
import { AdminHistory } from "@/features/admin";
import { useAdminCompanyQuery, type AdminCompanyDetail } from "@/features/company";
import { formatCount, formatDate, formatDateTimeYear, formatRupees } from "@/lib/format";
import { initials } from "@/lib/initials";
import { parseApiError } from "@/lib/parseApiError";
import { s } from "@/styles/scale";
import { useAdminPlansQuery, useApprovePaymentMutation, useRejectPaymentMutation } from "../api/paymentApi";
import { usePaymentScreenshot } from "../hooks/usePaymentScreenshot";
import type { PaymentRequest, Plan } from "../types/payment.types";
import { PAYMENT_STATUS } from "../utils/paymentLabels";

// Review (PENDING_APPROVAL) and read-only details (approved / rejected) in one right drawer:
// template 08-payment/AdminPayments (screenshot card + facts + approve / reject), compact layout.

type PaymentDrawerProps = {
  /** null = closed. Kept by the parent while closing so content doesn't vanish mid-slide. */
  payment: PaymentRequest | null;
  open: boolean;
  onClose: () => void;
};

export default function PaymentDrawer({ payment, open, onClose }: PaymentDrawerProps) {
  const pending = payment?.status === "PENDING_APPROVAL";
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={pending ? "Review payment" : "Payment details"}
      footer={payment && pending && <ReviewActions payment={payment} onReviewed={onClose} />}
      placement="right"
      size={440}
      destroyOnHidden
      rootClassName="ks-payment-drawer"
      styles={DETAIL_DRAWER_STYLES}
    >
      {payment && <Details payment={payment} open={open} />}
    </Drawer>
  );
}

function Details({ payment: p, open }: { payment: PaymentRequest; open: boolean }) {
  const status = PAYMENT_STATUS[p.status];
  const pending = p.status === "PENDING_APPROVAL";
  const { data: plans } = useAdminPlansQuery();
  const plan = plans?.find((x) => x.id === p.plan.id);
  // Current plan only matters while deciding; skipped for history rows.
  const company = useAdminCompanyQuery(p.companyId, { skip: !pending });

  return (
    <DrawerBody>
      <DrawerProfile
        avatar={
          <Avatar size={52} shape="square" alt="">
            {initials(p.company.name)}
          </Avatar>
        }
        title={p.company.name}
        sub={company.data ? companySub(company.data) : `Sent ${formatDateTimeYear(p.createdAt)}`}
        badges={<StatusBadge tone={status.tone}>{status.label}</StatusBadge>}
      />

      {p.status === "REJECTED" && (
        <DrawerNotice tone="bad">
          Rejected: “{p.rejectionReason ?? "no reason saved"}”. The owner can check it and pay again.
        </DrawerNotice>
      )}

      <DrawerSection title="Payment">
        <DrawerFacts>
          <DrawerFact label="Plan">{planLine(p, plan)}</DrawerFact>
          <DrawerFact label="Amount">
            <Strong>{formatRupees(p.amountRupees)}</Strong>
          </DrawerFact>
          <DrawerFact label="Transaction ID" wide>
            <Typography.Text
              copyable={{ text: p.transactionId, tooltips: ["Copy transaction ID", "Copied"] }}
              className="mono"
            >
              {p.transactionId}
            </Typography.Text>
          </DrawerFact>
          <DrawerFact label="Sent">{formatDateTimeYear(p.createdAt)}</DrawerFact>
          <DrawerFact label="Reviewed" muted={!p.reviewedAt}>
            {p.reviewedAt ? formatDateTimeYear(p.reviewedAt) : "Not yet"}
          </DrawerFact>
          {p.reviewedAt && (
            // No admin on an approved payment = the payment provider confirmed it.
            <DrawerFact label="Reviewed by">{p.reviewedBy?.name ?? "System"}</DrawerFact>
          )}
          {p.status === "APPROVED" && p.period && (
            <DrawerFact label="Plan period" wide>
              {periodLine(p.period, p.renewal)}
            </DrawerFact>
          )}
        </DrawerFacts>
      </DrawerSection>

      <DrawerSection title="Payment screenshot">
        <Proof payment={p} open={open} />
      </DrawerSection>

      {pending && (
        <DrawerSection title="If you approve">
          {company.data ? (
            <DrawerFacts>
              <DrawerFact label="Current plan">{currentPlanLine(company.data)}</DrawerFact>
              <DrawerFact label="New period">{p.period ? periodLine(p.period, p.renewal) : "—"}</DrawerFact>
            </DrawerFacts>
          ) : company.isError ? (
            <DrawerNote role="alert">
              Couldn&apos;t load the company&apos;s plan.{" "}
              <Button size="small" type="link" onClick={company.refetch}>
                Try again
              </Button>
            </DrawerNote>
          ) : (
            <Skeleton active title={false} paragraph={{ rows: 2 }} />
          )}
        </DrawerSection>
      )}

      <AdminHistory targetId={p.id} title="Admin actions" emptyText="No admin actions on this payment yet." size={3} />
    </DrawerBody>
  );
}

const companySub = (c: AdminCompanyDetail) =>
  [c.owner ? `Owner ${c.owner.fullName ?? c.owner.email}` : "No owner", c.status === "VERIFIED" ? "Verified" : c.status]
    .filter(Boolean)
    .join(" · ");

/** "Growth · 90 days · 10 jobs · 5 seats" — plan details from the admin plan list (name alone if it's gone). */
function planLine(p: PaymentRequest, plan: Plan | undefined) {
  if (!plan) return p.plan.name;
  return `${plan.name} · ${plan.durationDays} days · ${formatCount(plan.jobSlots)} jobs · ${formatCount(plan.recruiterSeats)} seats`;
}

function currentPlanLine(c: AdminCompanyDetail) {
  if (!c.plan) return "Free tier · 5 posts, 1 recruiter";
  if (c.plan.inGracePeriod) return `${c.plan.name} · ended, in grace period`;
  return `${c.plan.name} · ends ${formatDate(c.plan.endsAt)}`;
}

/** Period from the backend (#22): pending = what approving now would give; approved = the subscription it made. */
function periodLine(period: NonNullable<PaymentRequest["period"]>, renewal: boolean) {
  const range = `${formatDate(period.startsAt)} – ${formatDate(period.endsAt)}`;
  return renewal ? `Renewal · ${range} (after the current plan)` : range;
}

function Proof({ payment, open }: { payment: PaymentRequest; open: boolean }) {
  const shot = usePaymentScreenshot(payment.hasScreenshot ? payment.id : null, open);

  if (!payment.hasScreenshot) {
    return (
      <ProofEmpty>
        <ImageOff aria-hidden />
        <span>No screenshot sent. Check the transaction ID only.</span>
      </ProofEmpty>
    );
  }
  if (shot.status === "loading" || shot.status === "none") {
    return <Skeleton.Image active />;
  }
  if (shot.status === "error") {
    return (
      <ProofEmpty role="alert">
        <ImageOff aria-hidden />
        <span>Couldn&apos;t load the screenshot. Close and open the payment again.</span>
      </ProofEmpty>
    );
  }
  const sizeKb = `${formatCount(Math.max(1, Math.round(shot.size / 1024)))} KB`;
  if (shot.type === "application/pdf") {
    return (
      <ProofEmpty>
        <FileText aria-hidden />
        <span>
          PDF · {sizeKb} ·{" "}
          <a href={shot.url} target="_blank" rel="noreferrer noopener">
            Open PDF
          </a>
        </span>
      </ProofEmpty>
    );
  }
  return (
    <ProofImage>
      <Image
        src={shot.url}
        alt={`Payment screenshot sent by ${payment.company.name}`}
        preview={{ cover: "Open full size" }}
      />
      <small>{sizeKb} · click to open full size</small>
    </ProofImage>
  );
}

type ReviewActionsProps = {
  payment: PaymentRequest;
  /** Approve / reject end the review: the payment leaves the queue, so the drawer closes. */
  onReviewed: () => void;
};

function ReviewActions({ payment: p, onReviewed }: ReviewActionsProps) {
  const { message } = App.useApp();
  const [rejectOpen, setRejectOpen] = useState(false);
  const [approve, approving] = useApprovePaymentMutation();
  const [reject, rejecting] = useRejectPaymentMutation();

  const doApprove = async () => {
    try {
      await approve({ id: p.id, companyId: p.companyId }).unwrap();
      message.success(`Payment approved. ${p.company.name}'s ${p.plan.name} plan is on.`);
      onReviewed();
    } catch (err) {
      message.error(parseApiError(err, "Couldn't approve this payment. Try again."));
    }
  };

  const doReject = async (reason: string) => {
    try {
      await reject({ id: p.id, companyId: p.companyId, reason }).unwrap();
      message.success(`Payment rejected. ${p.company.name} will see your reason.`);
      setRejectOpen(false);
      onReviewed();
      return true;
    } catch (err) {
      message.error(parseApiError(err, "Couldn't reject this payment. Try again."));
      return false;
    }
  };

  return (
    <Footer>
      <Button danger icon={<X aria-hidden />} onClick={() => setRejectOpen(true)} disabled={approving.isLoading}>
        Reject
      </Button>
      <Button type="primary" icon={<Check aria-hidden />} loading={approving.isLoading} onClick={doApprove}>
        Approve &amp; activate
      </Button>

      <ReasonDialog
        open={rejectOpen}
        icon={<X />}
        title="Reject this payment?"
        subject={`${p.company.name} · ${p.plan.name} · ${formatRupees(p.amountRupees)}`}
        label="Reason (shown to the owner)"
        placeholder="e.g. Transaction ID not found. Please check and submit again."
        confirmText="Reject"
        loading={rejecting.isLoading}
        onConfirm={doReject}
        onCancel={() => setRejectOpen(false)}
      >
        <p>No plan starts. The owner sees your reason and can pay again.</p>
      </ReasonDialog>
    </Footer>
  );
}

/* Compact layout: drawer buttons match the 36px header buttons, not the 48px form height. */
const Footer = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: ${s(8)};

  .ant-btn {
    height: ${s(36)};
    padding-inline: ${s(14)};
  }

  .ant-btn svg {
    width: ${s(16)};
    height: ${s(16)};
  }
`;

const Strong = styled.span`
  font-weight: 700;
`;

/* Template: dashed sunken box for "no proof" / PDF / error. */
const ProofEmpty = styled.div`
  display: flex;
  align-items: center;
  gap: ${s(10)};
  padding: ${s(14)} ${s(12)};
  border: 1px dashed var(--line2);
  border-radius: ${s(12)};
  background: var(--sunken);
  font-size: ${s(13)};
  line-height: ${s(20)};
  color: var(--muted);

  svg {
    flex: none;
    width: ${s(18)};
    height: ${s(18)};
    color: var(--faint);
  }
`;

const ProofImage = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${s(6)};

  /* A framed box; the image sits centred inside at its own size (never stretched: a small one stays sharp). */
  .ant-image {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    min-height: ${s(120)};
    padding: ${s(8)};
    border-radius: ${s(12)};
    overflow: hidden;
    border: 1px solid var(--line);
    background: var(--sunken);
  }

  /* Whole receipt visible without scrolling the drawer: big / tall screenshots shrink to fit, never grow. */
  .ant-image-img {
    display: block;
    width: auto;
    height: auto;
    max-width: 100%;
    max-height: ${s(260)};
    object-fit: contain;
    border-radius: ${s(6)};
  }

  small {
    font-size: ${s(12)};
    line-height: ${s(16)};
    color: var(--muted);
  }
`;
