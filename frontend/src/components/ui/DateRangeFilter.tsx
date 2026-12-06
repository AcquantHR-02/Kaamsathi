"use client";

import { Button, DatePicker } from "antd";
import { ArrowRight } from "lucide-react";
import dayjs, { type Dayjs } from "dayjs";
import styled from "styled-components";
import { s } from "@/styles/scale";

// Date filter for admin lists. Backend takes IST calendar dates (yyyy-MM-dd, both ends inclusive) and converts
// them itself, so we send plain dates — never instants.
// - toolbar (default): one range picker, presets beside the two-month calendar.
// - stacked (inside ui/FiltersButton): preset chips + From / To pickers with a one-month calendar each; the
//   calendar renders inside the popover, so it sits above it and picking a day doesn't close it (user).

const API_FORMAT = "YYYY-MM-DD";

export type DateRange = { from?: string; to?: string };

type DateRangeFilterProps = DateRange & {
  /** What the dates mean, for screen readers: "Joined", "Posted", "Sent"… */
  label: string;
  onChange: (range: DateRange) => void;
  /** Popover layout (see top). */
  stacked?: boolean;
};

const PRESETS: { label: string; value: () => [Dayjs, Dayjs] }[] = [
  { label: "Today", value: () => [dayjs(), dayjs()] },
  { label: "Last 7 days", value: () => [dayjs().subtract(6, "day"), dayjs()] },
  { label: "Last 30 days", value: () => [dayjs().subtract(29, "day"), dayjs()] },
  { label: "This month", value: () => [dayjs().startOf("month"), dayjs()] },
];

const parse = (value?: string) => (value && dayjs(value).isValid() ? dayjs(value) : null);
const toApi = (day: Dayjs | null | undefined) => day?.format(API_FORMAT);
/** Nothing after today can have happened yet. */
const future = (day: Dayjs) => day.isAfter(dayjs(), "day");

export default function DateRangeFilter({ from, to, label, onChange, stacked }: DateRangeFilterProps) {
  const start = parse(from);
  const end = parse(to);

  if (stacked) {
    const active = PRESETS.find((p) => {
      const [a, b] = p.value();
      return toApi(a) === from && toApi(b) === to;
    });
    return (
      <Stack role="group" aria-label={label}>
        <Chips>
          {PRESETS.map((p) => (
            <Button
              key={p.label}
              size="small"
              type={active === p ? "primary" : "default"}
              aria-pressed={active === p}
              onClick={() => {
                const [a, b] = p.value();
                onChange({ from: toApi(a), to: toApi(b) });
              }}
            >
              {p.label}
            </Button>
          ))}
        </Chips>
        <Pair>
          <DatePicker
            aria-label={`${label} from`}
            placeholder="From"
            format="D MMM YYYY"
            value={start}
            disabledDate={(day) => future(day) || (!!end && day.isAfter(end, "day"))}
            getPopupContainer={(trigger) => trigger.parentElement ?? document.body}
            placement="bottomLeft"
            onChange={(day) => onChange({ from: toApi(day), to })}
          />
          <ArrowRight size={14} aria-hidden />
          <DatePicker
            aria-label={`${label} to`}
            placeholder="To"
            format="D MMM YYYY"
            value={end}
            disabledDate={(day) => future(day) || (!!start && day.isBefore(start, "day"))}
            getPopupContainer={(trigger) => trigger.parentElement ?? document.body}
            placement="bottomRight"
            onChange={(day) => onChange({ from, to: toApi(day) })}
          />
        </Pair>
      </Stack>
    );
  }

  return (
    <Picker
      aria-label={label}
      value={[start, end]}
      format="D MMM YYYY"
      placeholder={[`${label} from`, "to"]}
      allowEmpty={[true, true]}
      disabledDate={future}
      // Right-hand panel = this month (it opened on the two months before today).
      defaultPickerValue={[dayjs().subtract(1, "month"), dayjs()]}
      presets={PRESETS.map((p) => ({ label: p.label, value: p.value() }))}
      onChange={(range) => onChange({ from: toApi(range?.[0]), to: toApi(range?.[1]) })}
    />
  );
}

const Picker = styled(DatePicker.RangePicker)`
  && {
    width: ${s(248)};
  }
`;

const Stack = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${s(8)};
`;

/* 2 × 2, equal widths: no lone chip on a second row. Picked preset = filled. */
const Chips = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: ${s(6)};

  .ant-btn {
    border-radius: 999px;
  }
`;

/* The calendars render inside this box (getPopupContainer): relative so they anchor to it. */
const Pair = styled.div`
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: ${s(6)};

  > svg {
    color: var(--faint);
  }
`;
