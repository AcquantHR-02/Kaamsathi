"use client";

import { useCallback, useRef, useState } from "react";
import { App, Button, Drawer, Input, Skeleton } from "antd";
import { Plus, Search, Undo2 } from "lucide-react";
import styled from "styled-components";
import PageHeader from "@/components/layout/PageHeader";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import DataTable, { FillerRows, rowOpenProps, TableScroll } from "@/components/ui/DataTable";
import ErrorState from "@/components/ui/ErrorState";
import Pager from "@/components/ui/Pager";
import RowAction from "@/components/ui/RowAction";
import StatusBadge from "@/components/ui/StatusBadge";
import TabStrip, { type TabItem } from "@/components/ui/TabStrip";
import Toolbar from "@/components/ui/Toolbar";
import { formatCount, formatRupees } from "@/lib/format";
import { parseApiError } from "@/lib/parseApiError";
import { usePagedList } from "@/lib/usePagedList";
import { s } from "@/styles/scale";
import { useAdminPlansQuery, useSetPlanActiveMutation } from "../api/paymentApi";
import type { Plan } from "../types/payment.types";
import PlanForm from "./PlanForm";

const PAGE_SIZE = 10;

type Panel = { open: boolean; plan: Plan | null };
type PlanView = "all" | "visible" | "hidden";

/** Admin plans (template 08-payment/AdminPlans): full-width table; create / edit slide in from the right
 *  (user asked for a drawer instead of the template's side card, which squeezed the table). */
export default function AdminPlans() {
  const { data, error, isLoading, refetch } = useAdminPlansQuery();
  const [view, setView] = useState<PlanView>("all");
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const shown = data?.filter(
    (p) => (view === "all" || p.active === (view === "visible")) && (!needle || p.name.toLowerCase().includes(needle)),
  );
  const pager = usePagedList(shown, PAGE_SIZE);
  const [panel, setPanel] = useState<Panel>({ open: false, plan: null });
  // Bumped on every open so the form always starts fresh (also when reopening the same plan).
  const [formKey, setFormKey] = useState(0);
  // Ref, not state: only read when closing, and the form reports it on every keystroke.
  const dirty = useRef(false);

  const tabs: TabItem<PlanView>[] = [
    { key: "all", label: "All", count: data?.length },
    { key: "visible", label: "Visible", count: data?.filter((p) => p.active).length },
    { key: "hidden", label: "Hidden", count: data?.filter((p) => !p.active).length },
  ];

  const openPanel = (plan: Plan | null) => {
    dirty.current = false;
    setFormKey((k) => k + 1);
    setPanel({ open: true, plan });
  };
  // Keep `plan` while closing so the title doesn't flip during the slide-out.
  const closePanel = () => setPanel((p) => ({ ...p, open: false }));
  // Same ConfirmDialog as every other popup (AntD's modal.confirm looked different).
  const [discardOpen, setDiscardOpen] = useState(false);
  const askClose = () => (dirty.current ? setDiscardOpen(true) : closePanel());
  const discard = () => {
    setDiscardOpen(false);
    closePanel();
  };
  const onDirtyChange = useCallback((d: boolean) => {
    dirty.current = d;
  }, []);
  const title = panel.plan ? `Edit ${panel.plan.name}` : "Create a plan";
  const filtering = view !== "all" || !!needle;

  return (
    <Page>
      <PageHeader
        title="Plans"
        subtitle="Companies see active plans, cheapest first. Edits never change bought subscriptions. The free tier (5 posts, 1 recruiter) is built in."
        actions={
          <Button type="primary" icon={<Plus size={16} />} onClick={() => openPanel(null)}>
            New plan
          </Button>
        }
      />

      <Toolbar
        start={
          <TabStrip
            label="Show plans"
            items={tabs}
            value={view}
            onChange={(v) => {
              setView(v);
              pager.setPage(0);
            }}
          />
        }
        end={
          <Input
            allowClear
            prefix={<Search size={16} aria-hidden />}
            placeholder="Search plans"
            aria-label="Search plans"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              pager.setPage(0);
            }}
          />
        }
      />

      <Card>
        {error ? (
          <Pad>
            <ErrorState error={error} onRetry={refetch} />
          </Pad>
        ) : (
          <TableScroll>
            <PlansTable aria-label="Plans" aria-busy={isLoading}>
              <colgroup>
                <col style={{ width: "20%" }} />
                <col style={{ width: "11%" }} />
                <col style={{ width: "11%" }} />
                <col style={{ width: "10%" }} />
                <col style={{ width: "12%" }} />
                <col style={{ width: "16%" }} />
                <col style={{ width: "20%" }} />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">Plan</th>
                  <th scope="col">Price</th>
                  <th scope="col">Duration</th>
                  <th scope="col">Job slots</th>
                  <th scope="col">Recruiter seats</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  Array.from({ length: PAGE_SIZE }, (_, i) => (
                    <tr key={i}>
                      <td colSpan={7}>
                        <Skeleton.Input active size="small" block />
                      </td>
                    </tr>
                  ))
                ) : !shown?.length ? (
                  <tr>
                    <EmptyCell colSpan={7}>
                      {filtering ? (
                        "No plans match. Try another tab or search."
                      ) : (
                        <>
                          No plans yet. Companies can only use the free tier until you add one.
                          <Button type="link" onClick={() => openPanel(null)}>
                            Create the first plan
                          </Button>
                        </>
                      )}
                    </EmptyCell>
                  </tr>
                ) : (
                  pager.pageItems!.map((plan) => (
                    <PlanRow
                      key={plan.id}
                      plan={plan}
                      isEditing={panel.open && panel.plan?.id === plan.id}
                      onEdit={() => openPanel(plan)}
                    />
                  ))
                )}
                {!!pager.pageItems?.length && <FillerRows count={PAGE_SIZE - pager.pageItems.length} colSpan={7} />}
              </tbody>
            </PlansTable>
          </TableScroll>
        )}
        {!error && pager.totalItems > 0 && (
          <Footer>
            <Pager page={pager.page} size={pager.size} totalItems={pager.totalItems} onChange={pager.setPage} />
          </Footer>
        )}
      </Card>

      <Drawer
        open={panel.open}
        onClose={askClose}
        title={title}
        placement="right"
        size={440}
        destroyOnHidden
        rootClassName="ks-plan-drawer"
      >
        <PlanForm
          key={formKey}
          title={title}
          plan={panel.plan}
          plans={data ?? []}
          onDone={closePanel}
          onCancel={askClose}
          onDirtyChange={onDirtyChange}
        />
      </Drawer>

      <ConfirmDialog
        open={discardOpen}
        icon={<Undo2 />}
        title="Discard your changes?"
        subject={panel.plan?.name ?? "New plan"}
        confirmText="Discard"
        cancelText="Keep editing"
        onConfirm={discard}
        onCancel={() => setDiscardOpen(false)}
      >
        <p>What you typed in this plan will be lost.</p>
      </ConfirmDialog>
    </Page>
  );
}

type PlanRowProps = { plan: Plan; isEditing: boolean; onEdit: () => void };

/** Hide / Show without confirm: reversible, and bought subscriptions are untouched. */
function PlanRow({ plan, isEditing, onEdit }: PlanRowProps) {
  const { message } = App.useApp();
  const [setActive, { isLoading }] = useSetPlanActiveMutation();

  const toggle = async () => {
    try {
      await setActive({ id: plan.id, active: !plan.active }).unwrap();
      message.success(plan.active ? `“${plan.name}” hidden from companies` : `“${plan.name}” visible to companies`);
    } catch (err) {
      message.error(parseApiError(err, "Couldn't change it. Try again."));
    }
  };

  return (
    <Row
      $editing={isEditing}
      $hidden={!plan.active}
      {...rowOpenProps(() => !isEditing && onEdit(), `Open ${plan.name}`)}
    >
      <td>
        <Name>{plan.name}</Name>
      </td>
      <td>{formatRupees(plan.priceRupees)}</td>
      <td>{formatCount(plan.durationDays)} days</td>
      <td>{formatCount(plan.jobSlots)}</td>
      <td>{formatCount(plan.recruiterSeats)}</td>
      <td>{plan.active ? <StatusBadge tone="ok">● Visible</StatusBadge> : <StatusBadge>— Hidden</StatusBadge>}</td>
      <td>
        <Actions>
          <RowAction onClick={onEdit} disabled={isEditing} aria-label={`Edit ${plan.name}`}>
            Edit
          </RowAction>
          <RowAction
            quiet
            loading={isLoading}
            onClick={toggle}
            aria-label={`${plan.active ? "Hide" : "Show"} ${plan.name}`}
          >
            {plan.active ? "Hide" : "Show"}
          </RowAction>
        </Actions>
      </td>
    </Row>
  );
}

const Page = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${s(12)};
`;

const Card = styled.section`
  min-width: 0;
  overflow: hidden;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: ${s(16)};
`;

/* 7 columns: tighter cells and 2-line headers ("Recruiter / seats") keep Actions on screen. */
const PlansTable = styled(DataTable)`
  /* Fixed % columns: below this width TableScroll scrolls sideways instead of squeezing them. */
  min-width: 860px;

  && th,
  && td {
    padding-inline: ${s(12)};
  }

  && th {
    white-space: normal;
    vertical-align: bottom;
  }
`;

const Footer = styled.div`
  padding: ${s(6)} ${s(16)};
  border-top: 1px solid var(--line);
`;

const Pad = styled.div`
  padding: ${s(16)};
`;

const Row = styled.tr<{ $editing: boolean; $hidden: boolean }>`
  ${({ $hidden }) => $hidden && "color: var(--muted);"}
  /* The row being edited stays marked while the form is open. */
  ${({ $editing }) => $editing && "background: var(--glass2); box-shadow: inset 3px 0 0 var(--nav-active-bar);"}
  white-space: nowrap;
`;

const Name = styled.span`
  font-weight: 600;
`;

const Actions = styled.span`
  display: flex;
  justify-content: center;
  gap: ${s(6)};
`;

const EmptyCell = styled.td`
  && {
    padding: ${s(32)} ${s(16)};
    text-align: center;
    color: var(--muted);
  }
`;
