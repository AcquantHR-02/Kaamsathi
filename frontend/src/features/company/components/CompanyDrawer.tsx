"use client";

import { useState } from "react";
import { App, Avatar, Button, Drawer, Skeleton, Tooltip, Typography } from "antd";
import { ArrowLeftRight, Ban, Check, ChevronRight, Lock, PlayCircle, X } from "lucide-react";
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
  DrawerTile,
  DrawerTiles,
  type NoticeTone,
} from "@/components/ui/DrawerParts";
import StatusBadge from "@/components/ui/StatusBadge";
import { AdminHistory, UserDetailModal } from "@/features/admin";
import { formatCount, formatDate, formatDateTimeYear } from "@/lib/format";
import { initials } from "@/lib/initials";
import { parseApiError } from "@/lib/parseApiError";
import { s } from "@/styles/scale";
import {
  useAdminCompanyQuery,
  useCloseCompanyMutation,
  useRejectCompanyMutation,
  useSuspendCompanyMutation,
  useUnsuspendCompanyMutation,
  useVerifyCompanyMutation,
} from "../api/companyApi";
import type { Company, CompanyMember } from "../types/company.types";
import { COMPANY_STATUS, companyLogoUrl } from "../utils/companyLabels";
import CompanyReasonDialog from "./CompanyReasonDialog";
import TransferOwnershipDialog, { transferCandidates } from "./TransferOwnershipDialog";

// Review (PENDING) and manage (every other status) in one right drawer: templates 03-company/AdminCompanies
// (review card) + AdminCompanyManage (numbers, team, admin actions). The list row renders at once;
// GET /admin/companies/{id} fills team, plan and numbers and is the fresh status after every action.

type CompanyDrawerProps = {
  /** null = closed. Kept by the parent while closing so content doesn't vanish mid-slide. */
  company: Company | null;
  open: boolean;
  isMainAdmin: boolean;
  onClose: () => void;
};

export default function CompanyDrawer({ company, open, isMainAdmin, onClose }: CompanyDrawerProps) {
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={company?.status === "PENDING" ? "Review company" : "Company details"}
      footer={company && <CompanyActions company={company} isMainAdmin={isMainAdmin} onReviewed={onClose} />}
      placement="right"
      size={480}
      destroyOnHidden
      rootClassName="ks-company-drawer"
      styles={DETAIL_DRAWER_STYLES}
    >
      {company && <Details company={company} />}
    </Drawer>
  );
}

/** Freshest copy we have: detail once loaded (status changes after an action), else the list row. */
function useCompany(company: Company) {
  const query = useAdminCompanyQuery(company.id);
  return { ...query, current: query.data ?? company };
}

const sizeLabel = (size: string | null) => (size ? `${size} people` : null);

/** One sentence about the state, so the admin knows what the buttons below will change. */
function stateNotice(c: Company): { tone: NoticeTone; text: string } | null {
  switch (c.status) {
    case "PENDING":
      return c.resubmitted
        ? { tone: "info", text: "Resubmitted after a rejection — check what changed before you decide." }
        : null;
    case "REJECTED":
      return {
        tone: "bad",
        text: `Rejected: “${c.rejectionReason ?? "no reason saved"}”. The owner can fix the details and send them again.`,
      };
    case "SUSPENDED":
      return {
        tone: "bad",
        text: `Suspended: “${c.statusReason ?? "no reason saved"}”. Its jobs are hidden from search and the team can't make changes.`,
      };
    case "CLOSED":
      return {
        tone: "warn",
        text: `Closed${c.closedAt ? ` on ${formatDate(c.closedAt)}` : ""}: “${c.statusReason ?? "no reason saved"}”. This is final.`,
      };
    default:
      return null;
  }
}

function Details({ company }: { company: Company }) {
  const { current: c, data: detail, isLoading, isError, refetch } = useCompany(company);
  const status = COMPANY_STATUS[c.status];
  const notice = stateNotice(c);
  const score = c.responseScore;
  const reviewing = c.status === "PENDING";

  return (
    <DrawerBody>
      <DrawerProfile
        avatar={
          <Avatar size={52} shape="square" src={companyLogoUrl(c)} alt="">
            {initials(c.name)}
          </Avatar>
        }
        title={c.name}
        sub={[c.industry, sizeLabel(c.size), c.location].filter(Boolean).join(" · ") || "No details yet"}
        badges={
          <>
            <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
            {c.owner &&
              (c.owner.emailVerified ? (
                <StatusBadge tone="ok">✓ Owner verified</StatusBadge>
              ) : (
                <StatusBadge tone="warn">Owner email unverified</StatusBadge>
              ))}
            {!reviewing &&
              (score.newEmployer ? (
                <StatusBadge>New employer</StatusBadge>
              ) : (
                <StatusBadge tone="info">Replies {score.replyRatePercent}%</StatusBadge>
              ))}
          </>
        }
      />

      {notice && <DrawerNotice tone={notice.tone}>{notice.text}</DrawerNotice>}

      <DrawerSection title="Company">
        <DrawerFacts>
          <DrawerFact label="GSTIN" muted={!c.gstin}>
            {c.gstin ? (
              <Typography.Text copyable={{ text: c.gstin, tooltips: ["Copy GSTIN", "Copied"] }} className="mono">
                {c.gstin}
              </Typography.Text>
            ) : (
              "Not given"
            )}
          </DrawerFact>
          <DrawerFact label="Website" muted={!c.website}>
            {c.website ? (
              <a href={c.website} target="_blank" rel="noreferrer noopener">
                {c.website.replace(/^https?:\/\//, "")}
              </a>
            ) : (
              "Not given"
            )}
          </DrawerFact>
          {/* Review has no Team section, so the owner is named here; manage shows them first in Team. */}
          {reviewing && (
            <DrawerFact label="Owner" wide muted={!c.owner}>
              {c.owner ? (
                <>
                  {c.owner.fullName && <>{c.owner.fullName} · </>}
                  {c.owner.email}
                </>
              ) : (
                "No owner (account deleted)"
              )}
            </DrawerFact>
          )}
          <DrawerFact label={c.resubmitted ? "Resubmitted" : "Submitted"} muted={!c.submittedAt}>
            {c.submittedAt ? formatDateTimeYear(c.submittedAt) : "—"}
          </DrawerFact>
          <DrawerFact label="Verified" muted={!c.verifiedAt}>
            {c.verifiedAt ? formatDateTimeYear(c.verifiedAt) : "Not yet"}
          </DrawerFact>
        </DrawerFacts>
      </DrawerSection>

      {!reviewing && (
        <>
          <DrawerSection title="On Kaamsathi">
            {detail ? (
              <DrawerTiles>
                <DrawerTile
                  label="Plan"
                  value={detail.plan?.name ?? "Free tier"}
                  hint={
                    detail.plan
                      ? detail.plan.inGracePeriod
                        ? "ended · in grace period"
                        : `ends ${formatDate(detail.plan.endsAt)}`
                      : "5 posts, 1 recruiter"
                  }
                  tone={detail.plan?.inGracePeriod ? "warn" : undefined}
                />
                <DrawerTile
                  label="Live jobs"
                  value={formatCount(detail.liveJobs)}
                  hint={`${formatCount(detail.totalJobsPosted)} posted in total`}
                />
                <DrawerTile
                  label="Applications"
                  value={formatCount(detail.applicationsLast90Days)}
                  hint="last 90 days"
                />
              </DrawerTiles>
            ) : isError && !isLoading ? (
              <LoadError onRetry={refetch} />
            ) : (
              // Plain div while loading: a <dl> may only hold dt/dd groups (axe "definition-list").
              <DrawerTiles as="div" aria-busy>
                {Array.from({ length: 3 }, (_, i) => (
                  <Skeleton.Button key={i} active block />
                ))}
              </DrawerTiles>
            )}
          </DrawerSection>

          <DrawerSection title="Team">
            {detail ? (
              <Team members={detail.team} />
            ) : isError && !isLoading ? (
              <LoadError onRetry={refetch} />
            ) : (
              <Skeleton active title={false} paragraph={{ rows: 2 }} />
            )}
          </DrawerSection>
        </>
      )}

      <AdminHistory
        targetId={c.id}
        title="Recent admin actions"
        emptyText="No admin actions on this company yet."
        size={3}
      />
    </DrawerBody>
  );
}

function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <DrawerNote role="alert">
      Couldn&apos;t load these details.{" "}
      <Button size="small" type="link" onClick={onRetry}>
        Try again
      </Button>
    </DrawerNote>
  );
}

const ROLE_LABEL: Record<string, string> = { COMPANY_OWNER: "Owner", RECRUITER: "Recruiter" };

/** Owner first (backend order). Each member opens their account details in a centred popup. */
function Team({ members }: { members: CompanyMember[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  if (!members.length) return <DrawerNote>Nobody is left in this team.</DrawerNote>;
  return (
    <>
      <Members>
        {members.map((m) => (
          <li key={m.id}>
            <button
              type="button"
              onClick={() => {
                setOpenId(m.id);
                setModalOpen(true);
              }}
              aria-label={`View ${m.fullName ?? m.email}`}
            >
              <Avatar size={28} alt="">
                {initials(m.fullName ?? m.email)}
              </Avatar>
              <span>
                <strong>{m.fullName ?? m.email}</strong>
                {m.fullName && <small>{m.email}</small>}
              </span>
              <em>
                {ROLE_LABEL[m.role] ?? m.role} · {m.status.toLowerCase()}
              </em>
              <ChevronRight aria-hidden />
            </button>
          </li>
        ))}
      </Members>
      <UserDetailModal userId={openId} open={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  );
}

type Dialog = "reject" | "suspend" | "close" | "transfer" | null;

type CompanyActionsProps = {
  company: Company;
  isMainAdmin: boolean;
  /** Verify / reject end the review: the company leaves the queue, so the drawer closes. */
  onReviewed: () => void;
};

function CompanyActions({ company, isMainAdmin, onReviewed }: CompanyActionsProps) {
  const { message } = App.useApp();
  const { current: c, data: detail } = useCompany(company);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [verify, verifying] = useVerifyCompanyMutation();
  const [reject, rejecting] = useRejectCompanyMutation();
  const [suspend, suspending] = useSuspendCompanyMutation();
  const [unsuspend, unsuspending] = useUnsuspendCompanyMutation();
  const [close, closing] = useCloseCompanyMutation();

  /** Runs one admin call; success → toast, error → backend message as-is. Returns whether it worked. */
  const run = async (call: () => Promise<unknown>, done: string, failed: string) => {
    try {
      await call();
      message.success(done);
      setDialog(null);
      return true;
    } catch (err) {
      message.error(parseApiError(err, failed));
      return false;
    }
  };

  if (c.status === "CLOSED") return null;

  const subject = c.owner ? `${c.name} · ${c.owner.email}` : c.name;
  const canTransfer = !!detail && !!c.owner && transferCandidates(detail).length > 0;
  const closeButton = (
    <Tooltip title={isMainAdmin ? undefined : "Only the main admin can close a company"}>
      <Button danger icon={<Lock aria-hidden />} disabled={!isMainAdmin} onClick={() => setDialog("close")}>
        Close company
      </Button>
    </Tooltip>
  );

  return (
    <Footer>
      {c.status === "PENDING" ? (
        <>
          <Button danger icon={<X aria-hidden />} onClick={() => setDialog("reject")}>
            Reject
          </Button>
          <Button
            type="primary"
            icon={<Check aria-hidden />}
            loading={verifying.isLoading}
            onClick={async () => {
              const ok = await run(
                () => verify(c.id).unwrap(),
                `${c.name} verified. The owner can post jobs now.`,
                "Couldn't verify this company. Try again.",
              );
              if (ok) onReviewed();
            }}
          >
            Verify company
          </Button>
        </>
      ) : (
        <>
          {closeButton}
          <Spacer />
          {canTransfer && (
            <Button icon={<ArrowLeftRight aria-hidden />} onClick={() => setDialog("transfer")}>
              Transfer
            </Button>
          )}
          {c.status === "VERIFIED" && (
            <Button danger icon={<Ban aria-hidden />} onClick={() => setDialog("suspend")}>
              Suspend
            </Button>
          )}
          {c.status === "SUSPENDED" && (
            <Button
              type="primary"
              icon={<PlayCircle aria-hidden />}
              loading={unsuspending.isLoading}
              onClick={() =>
                run(
                  () => unsuspend(c.id).unwrap(),
                  `${c.name} is active again. Its jobs are back in search.`,
                  "Couldn't unsuspend this company. Try again.",
                )
              }
            >
              Unsuspend
            </Button>
          )}
        </>
      )}

      <CompanyReasonDialog
        open={dialog === "reject"}
        icon={<X />}
        title="Reject this company?"
        subject={subject}
        label="Reason (shown to the owner)"
        placeholder="e.g. The GSTIN doesn't match the company name. Please check and send it again."
        confirmText="Reject"
        loading={rejecting.isLoading}
        onConfirm={async (reason) => {
          const ok = await run(
            () => reject({ id: c.id, reason }).unwrap(),
            `${c.name} rejected. The owner will see your reason.`,
            "Couldn't reject this company. Try again.",
          );
          if (ok) onReviewed();
          return ok;
        }}
        onCancel={() => setDialog(null)}
      >
        <p>The owner can fix the details and send them again.</p>
      </CompanyReasonDialog>

      <CompanyReasonDialog
        open={dialog === "suspend"}
        icon={<Ban />}
        title="Suspend this company?"
        subject={subject}
        label="Reason (shown to the team)"
        placeholder="e.g. Several jobs ask applicants to pay a fee."
        confirmText="Suspend"
        loading={suspending.isLoading}
        onConfirm={(reason) =>
          run(
            () => suspend({ id: c.id, reason }).unwrap(),
            `${c.name} suspended. Its jobs are hidden.`,
            "Couldn't suspend this company. Try again.",
          )
        }
        onCancel={() => setDialog(null)}
      >
        <ul>
          <li>Its jobs disappear from search. They aren&apos;t closed, so they come back when you unsuspend.</li>
          <li>The team can still sign in but can&apos;t post or change anything.</li>
          <li>Its plan is kept. You can undo this any time.</li>
        </ul>
      </CompanyReasonDialog>

      <CompanyReasonDialog
        open={dialog === "close"}
        icon={<Lock />}
        title="Close this company for good?"
        subject={subject}
        label="Reason (shown to the team)"
        placeholder="e.g. Fake company: the GSTIN belongs to another business."
        confirmText="Close company"
        loading={closing.isLoading}
        onConfirm={(reason) =>
          run(
            () => close({ id: c.id, reason }).unwrap(),
            `${c.name} closed.`,
            "Couldn't close this company. Try again.",
          )
        }
        onCancel={() => setDialog(null)}
      >
        <ul>
          <li>Live jobs close and waiting applicants get a polite message.</li>
          <li>Recruiters are removed from the team and the plan is cancelled.</li>
          <li>
            <b>This can&apos;t be undone.</b>
          </li>
        </ul>
      </CompanyReasonDialog>

      {detail && (
        <TransferOwnershipDialog company={detail} open={dialog === "transfer"} onClose={() => setDialog(null)} />
      )}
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

const Spacer = styled.span`
  flex: 1;
`;

const Members = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;

  li + li {
    border-top: 1px solid var(--line);
  }

  /* Whole row is the button: bigger target, keyboard reachable. */
  button {
    display: flex;
    align-items: center;
    gap: ${s(10)};
    width: 100%;
    min-width: 0;
    padding: ${s(6)} ${s(6)};
    margin: 0 ${s(-6)};
    border: 0;
    border-radius: ${s(10)};
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
    transition: background var(--motion-fast) var(--motion-ease);
  }

  button:hover {
    background: var(--glass2);
  }

  button:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 1px;
  }

  button > svg {
    flex: none;
    width: ${s(16)};
    height: ${s(16)};
    color: var(--faint);
  }

  .ant-avatar {
    flex: none;
    font-size: ${s(11)};
    font-weight: 700;
  }

  span {
    display: flex;
    flex-direction: column;
    min-width: 0;
    flex: 1;
  }

  strong,
  small {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  strong {
    font-size: ${s(14)};
    line-height: ${s(20)};
    font-weight: 600;
  }

  small {
    font-size: ${s(12)};
    line-height: ${s(16)};
    color: var(--muted);
  }

  em {
    flex: none;
    font-style: normal;
    font-size: ${s(12)};
    color: var(--muted);
  }
`;
