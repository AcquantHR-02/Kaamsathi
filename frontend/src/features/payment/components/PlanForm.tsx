"use client";

import { useEffect } from "react";
import { App, Button, ConfigProvider, Form, Input, InputNumber } from "antd";
import { Check } from "lucide-react";
import styled from "styled-components";
import { formatCount, formatRupees } from "@/lib/format";
import { getErrorCode, parseApiError } from "@/lib/parseApiError";
import { s } from "@/styles/scale";
import { useAddPlanMutation, useUpdatePlanMutation } from "../api/paymentApi";
import type { Plan, PlanInput } from "../types/payment.types";

// Create / edit form in the Plans drawer. Limits mirror backend PlanRequest so mistakes show before sending.
// The live "What companies see" card catches slips like a 365-day plan priced like a 30-day one.

type PlanFormProps = {
  /** null = create a new plan. */
  plan: Plan | null;
  plans: Plan[];
  /** Drawer title; also names the form for screen readers. */
  title: string;
  /** Saved: close without asking. */
  onDone: () => void;
  /** Cancel button: the parent asks first when there are unsaved changes. */
  onCancel: () => void;
  /** Lets the drawer warn before closing over unsaved changes. */
  onDirtyChange: (dirty: boolean) => void;
};

const DUPLICATE = "A plan with this name already exists (capital letters don't count).";
const NUMBER_FIELDS = ["priceRupees", "durationDays", "jobSlots", "recruiterSeats"] as const;
const DURATION_PICKS = [
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
  { days: 180, label: "6 months" },
  { days: 365, label: "1 year" },
];

const rupeeFormatter = (v?: string | number) => (v === undefined || v === "" ? "" : Number(v).toLocaleString("en-IN"));
const digitsOnly = (v?: string) => (v ?? "").replace(/\D/g, "");

// 40px controls (not the 48px page default) so the whole form fits in the drawer without scrolling.
const COMPACT_THEME = { token: { controlHeight: 40 } };

const numberRules = (max: number) => [
  { required: true, message: "Required." },
  { type: "number" as const, min: 1, max, message: `1 to ${max.toLocaleString("en-IN")}.` },
];

export default function PlanForm({ title, plan, plans, onDone, onCancel, onDirtyChange }: PlanFormProps) {
  const { message } = App.useApp();
  const [form] = Form.useForm<PlanInput>();
  const [addPlan, adding] = useAddPlanMutation();
  const [updatePlan, updating] = useUpdatePlanMutation();
  const isEdit = plan !== null;
  const saving = adding.isLoading || updating.isLoading;

  const values = Form.useWatch([], form) as Partial<PlanInput> | undefined;
  const filled = !!values?.name?.trim() && NUMBER_FIELDS.every((f) => typeof values?.[f] === "number");
  const changed = isEdit
    ? values?.name?.trim() !== plan.name || NUMBER_FIELDS.some((f) => values?.[f] !== plan[f])
    : !!values?.name?.trim() || NUMBER_FIELDS.some((f) => values?.[f] !== undefined && values?.[f] !== null);

  // Tell the drawer (outside this component) whether closing would lose typing.
  useEffect(() => onDirtyChange(changed && !saving), [changed, saving, onDirtyChange]);

  const submit = async (input: PlanInput) => {
    const body = { ...input, name: input.name.trim() };
    try {
      if (isEdit) {
        await updatePlan({ id: plan.id, ...body }).unwrap();
        message.success(`“${body.name}” saved`);
      } else {
        await addPlan(body).unwrap();
        message.success(`“${body.name}” created — companies can see it now`);
      }
      onDone();
    } catch (err) {
      form.setFields([
        {
          name: "name",
          errors: [
            getErrorCode(err) === "PLAN_NAME_EXISTS"
              ? DUPLICATE
              : parseApiError(err, "Couldn't save the plan. Try again."),
          ],
        },
      ]);
    }
  };

  return (
    <ConfigProvider theme={COMPACT_THEME}>
      <Card
        form={form}
        name="plan"
        layout="vertical"
        requiredMark={false}
        initialValues={plan ?? undefined}
        onFinish={submit}
        aria-label={title}
        disabled={saving}
      >
        <Form.Item
          name="name"
          label="Plan name"
          rules={[
            { required: true, whitespace: true, message: "Enter a plan name." },
            { max: 100, message: "Keep it under 100 characters." },
            {
              validator: (_, value?: string) =>
                value &&
                plans.some((p) => p.id !== plan?.id && p.name.trim().toLowerCase() === value.trim().toLowerCase())
                  ? Promise.reject(DUPLICATE)
                  : Promise.resolve(),
            },
          ]}
        >
          <Input autoFocus placeholder="e.g. Growth" maxLength={100} />
        </Form.Item>

        <Grid>
          <Form.Item name="priceRupees" label="Price" rules={numberRules(10_000_000)}>
            <InputNumber
              min={1}
              max={10_000_000}
              precision={0}
              controls={false}
              prefix="₹"
              formatter={rupeeFormatter}
              parser={digitsOnly}
              placeholder="4,999"
              style={{ width: "100%" }}
            />
          </Form.Item>
          <Form.Item name="durationDays" label="Duration" rules={numberRules(3650)}>
            <InputNumber
              min={1}
              max={3650}
              precision={0}
              controls={false}
              suffix="days"
              placeholder="90"
              style={{ width: "100%" }}
            />
          </Form.Item>
        </Grid>
        <Picks role="group" aria-label="Common durations">
          {DURATION_PICKS.map((p) => (
            <Pick
              key={p.days}
              type="button"
              aria-pressed={values?.durationDays === p.days}
              $on={values?.durationDays === p.days}
              disabled={saving}
              onClick={() => form.setFieldsValue({ durationDays: p.days })}
            >
              {p.label}
            </Pick>
          ))}
        </Picks>

        <Grid>
          <Form.Item name="jobSlots" label="Live job slots" rules={numberRules(1000)}>
            <InputNumber
              min={1}
              max={1000}
              precision={0}
              controls={false}
              suffix="jobs"
              placeholder="10"
              style={{ width: "100%" }}
            />
          </Form.Item>
          <Form.Item name="recruiterSeats" label="Recruiter seats" rules={numberRules(1000)}>
            <InputNumber
              min={1}
              max={1000}
              precision={0}
              controls={false}
              suffix="seats"
              placeholder="5"
              style={{ width: "100%" }}
            />
          </Form.Item>
        </Grid>

        <Preview values={values} />

        <Footer>
          <Hint>
            {!filled
              ? "Fill in all five fields to continue."
              : isEdit
                ? "Companies that already bought this plan keep what they paid for."
                : "New plans are visible to companies straight away."}
          </Hint>
          <Buttons>
            <Button onClick={onCancel} disabled={saving}>
              Cancel
            </Button>
            <Button type="primary" htmlType="submit" loading={saving} disabled={!filled || !changed}>
              {isEdit ? "Save changes" : "Create plan"}
            </Button>
          </Buttons>
        </Footer>
      </Card>
    </ConfigProvider>
  );
}

/** Live card in the words a company reads when choosing a plan. Empty fields show a dash. */
function Preview({ values }: { values?: Partial<PlanInput> }) {
  const price = values?.priceRupees;
  const days = values?.durationDays;
  const slots = values?.jobSlots;
  const seats = values?.recruiterSeats;
  // A "month" = 30 days (the 30-day plan is the baseline companies compare against).
  const perMonth = price && days && days !== 30 ? Math.round((price * 30) / days) : null;
  const dash = <Dim>—</Dim>;

  return (
    <PreviewCard aria-label="What companies see" aria-live="polite">
      <Label as="p">What companies see</Label>
      <PreviewTop>
        <PlanName>{values?.name?.trim() || <Dim>Plan name</Dim>}</PlanName>
        <Price>{price ? formatRupees(price) : dash}</Price>
      </PreviewTop>
      <Sub>
        for {days ? `${formatCount(days)} ${days === 1 ? "day" : "days"}` : "— days"}
        {perMonth !== null && <> · ≈ {formatRupees(perMonth)} / month</>}
      </Sub>
      <Perks>
        <li>
          <Check aria-hidden />
          {slots ? formatCount(slots) : dash} live {slots === 1 ? "job" : "jobs"} at a time
        </li>
        <li>
          <Check aria-hidden />
          {seats ? formatCount(seats) : dash} recruiter {seats === 1 ? "seat" : "seats"}
        </li>
      </Perks>
    </PreviewCard>
  );
}

const Card = styled(Form<PlanInput>)`
  && {
    display: flex;
    flex-direction: column;
    gap: ${s(12)};
  }

  && .ant-form-item-label {
    padding-bottom: ${s(4)};
  }

  && .ant-form-item {
    margin-bottom: 0;
  }

  && .ant-form-item-extra {
    font-size: ${s(12)};
    line-height: ${s(16)};
    margin-top: ${s(4)};
  }
`;

const Label = styled.h3`
  margin: 0;
  font-size: ${s(11)};
  line-height: ${s(16)};
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--faint);
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: ${s(12)};
`;

/* Quick durations: small pills under the fields; the one matching the field is highlighted. */
const Picks = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${s(6)};
  margin-top: calc(-1 * ${s(2)});
`;

const Pick = styled.button<{ $on: boolean }>`
  height: ${s(26)};
  padding: 0 ${s(10)};
  border-radius: 999px;
  border: 1px solid ${({ $on }) => ($on ? "var(--focus)" : "var(--line)")};
  background: ${({ $on }) => ($on ? "var(--nav-active)" : "transparent")};
  color: ${({ $on }) => ($on ? "var(--ink)" : "var(--muted)")};
  font: inherit;
  font-size: ${s(12)};
  font-weight: 600;
  cursor: pointer;
  transition:
    color var(--motion-fast) var(--motion-ease),
    border-color var(--motion-fast) var(--motion-ease);

  &:hover:not(:disabled) {
    color: var(--ink);
    border-color: var(--faint);
  }

  &:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }
`;

const PreviewCard = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${s(2)};
  padding: ${s(10)} ${s(14)};
  border-radius: ${s(16)};
  background: var(--glass);
  border: 1px solid var(--line);
`;

const PreviewTop = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: ${s(12)};
  min-width: 0;
`;

const PlanName = styled.span`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: ${s(16)};
  font-weight: 700;
`;

const Price = styled.span`
  flex: none;
  font-size: ${s(18)};
  line-height: ${s(24)};
  font-weight: 700;
  font-variant-numeric: tabular-nums;
`;

const Sub = styled.p`
  margin: 0;
  font-size: ${s(13)};
  line-height: ${s(18)};
  color: var(--muted);
`;

const Perks = styled.ul`
  list-style: none;
  margin: ${s(2)} 0 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: ${s(4)} ${s(16)};
  font-size: ${s(13)};
  line-height: ${s(18)};

  li {
    display: inline-flex;
    align-items: center;
    gap: ${s(6)};
  }

  svg {
    width: ${s(14)};
    height: ${s(14)};
    color: var(--ok);
  }
`;

const Dim = styled.span`
  color: var(--muted);
  font-weight: 400;
`;

const Footer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${s(8)};
`;

const Buttons = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: ${s(10)};
`;

const Hint = styled.p`
  margin: 0;
  font-size: ${s(13)};
  line-height: ${s(18)};
  color: var(--muted);
`;
