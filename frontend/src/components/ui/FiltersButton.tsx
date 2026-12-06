"use client";

import { useState } from "react";
import { Badge, Button, Popover } from "antd";
import { SlidersHorizontal } from "lucide-react";
import styled from "styled-components";
import { s } from "@/styles/scale";

// "Filters" toolbar button: the less-used filters of a list live in one popover instead of more toolbar
// controls (the toolbar keeps tabs, the main picker and search). Every change applies at once (URL-driven
// lists); Done just closes it.

type FiltersButtonProps = {
  /** How many filters in the popover are set: shown on the button. */
  count: number;
  onClear: () => void;
  children: React.ReactNode;
};

export default function FiltersButton({ count, onClear, children }: FiltersButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <Popover
      trigger="click"
      placement="bottomLeft"
      arrow={false}
      open={open}
      onOpenChange={setOpen}
      content={
        <Panel>
          <Head>
            <span>Filters</span>
            {count > 0 && <small>{count} set</small>}
          </Head>
          <Body>{children}</Body>
          <Foot>
            <Button type="text" size="small" disabled={!count} onClick={onClear}>
              Clear all
            </Button>
            <Button type="primary" size="small" onClick={() => setOpen(false)}>
              Done
            </Button>
          </Foot>
        </Panel>
      }
    >
      <Button
        icon={<SlidersHorizontal size={16} aria-hidden />}
        aria-label={count ? `Filters, ${count} set` : "Filters"}
      >
        Filters
        {count > 0 && <Badge count={count} size="small" color="var(--ac)" />}
      </Button>
    </Popover>
  );
}

/** One titled control inside the popover (full width). */
export function FilterField({ label, children }: { label: string; children: React.ReactNode }) {
  // A group, not a <label>: a click on a label's empty space would press its first button (date presets).
  // Every control inside carries its own aria-label.
  return (
    <Field role="group" aria-label={label}>
      <span aria-hidden>{label}</span>
      {children}
    </Field>
  );
}

const Panel = styled.div`
  width: ${s(300)};
  display: flex;
  flex-direction: column;
`;

const Head = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: ${s(2)} ${s(4)} ${s(10)};
  border-bottom: 1px solid var(--line);

  span {
    font-size: ${s(15)};
    line-height: ${s(22)};
    font-weight: 600;
  }
  small {
    font-size: ${s(12)};
    color: var(--ac);
    font-weight: 600;
  }
`;

const Body = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${s(16)};
  padding: ${s(14)} ${s(4)};
`;

const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${s(8)};

  /* Same voice as the table column headers. */
  > span {
    font-size: ${s(11)};
    line-height: ${s(16)};
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--faint);
  }

  /* Controls fill the panel (toolbar rules give them fixed widths). */
  && .ant-select,
  && .ant-picker {
    width: 100%;
  }
`;

const Foot = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${s(8)};
  padding: ${s(10)} ${s(4)} 0;
  border-top: 1px solid var(--line);

  .ant-btn-primary {
    min-width: ${s(72)};
  }
`;
