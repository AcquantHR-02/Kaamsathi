"use client";

import { useId } from "react";
import { motion } from "motion/react";
import styled from "styled-components";
import { formatCount } from "@/lib/format";
import { s } from "@/styles/scale";

// Toolbar tabs with counts (Master data lists, Plans visible / hidden). 36px tall = the toolbar's search box.
// Buttons with aria-pressed, not role="tab": each one filters the same table, no separate tab panels.

export type TabItem<K extends string> = {
  key: K;
  label: string;
  /** undefined = still loading (no badge yet, so nothing flashes "0"). */
  count?: number;
};

type TabStripProps<K extends string> = {
  items: TabItem<K>[];
  value: K;
  onChange: (key: K) => void;
  /** Names the group for screen readers, e.g. "List". */
  label: string;
};

export default function TabStrip<K extends string>({ items, value, onChange, label }: TabStripProps<K>) {
  // One sliding highlight per strip; a shared id would make two strips animate into each other.
  const layoutId = useId();

  return (
    <Strip role="group" aria-label={label}>
      {items.map((item) => {
        const selected = item.key === value;
        return (
          <TabButton
            key={item.key}
            type="button"
            aria-pressed={selected}
            $selected={selected}
            onClick={() => onChange(item.key)}
          >
            {selected && <Indicator layoutId={layoutId} transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
            <span>{item.label}</span>
            {item.count !== undefined && <Count>{formatCount(item.count)}</Count>}
          </TabButton>
        );
      })}
    </Strip>
  );
}

// 3 + 28 + 3 + borders ≈ 36px: same height as the toolbar's search box.
const Strip = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${s(4)};
  padding: ${s(3)};
  border-radius: ${s(10)};
  background: var(--sunken);
  border: 1px solid var(--line);
`;

const TabButton = styled.button<{ $selected: boolean }>`
  position: relative;
  isolation: isolate;
  height: ${s(28)};
  padding: 0 ${s(12)};
  display: inline-flex;
  align-items: center;
  gap: ${s(8)};
  border: 0;
  border-radius: ${s(8)};
  background: none;
  font: inherit;
  font-size: ${s(13)};
  font-weight: 600;
  cursor: pointer;
  color: ${({ $selected }) => ($selected ? "var(--ink)" : "var(--muted)")};
  transition: color var(--motion-fast) var(--motion-ease);

  &:hover {
    color: var(--ink);
  }

  &:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
`;

const Indicator = styled(motion.span)`
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: inherit;
  background: var(--surface);
  border: 1px solid var(--line);
  box-shadow: var(--shadow);
`;

const Count = styled.span`
  min-width: ${s(22)};
  padding: 0 ${s(6)};
  border-radius: 999px;
  font-size: ${s(12)};
  line-height: ${s(20)};
  text-align: center;
  color: var(--muted);
  background: var(--neut);
  font-variant-numeric: tabular-nums;
`;
