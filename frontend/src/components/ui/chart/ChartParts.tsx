"use client";

import styled from "styled-components";
import { s } from "@/styles/scale";

// Pieces every chart shares: legend, hover tooltip, and the screen-reader data table (the chart's "table view").

export type LegendItem = { key: string; label: string; color: string; value?: string; share?: string };

/** Always shown for 2+ series. Text stays in text tokens; the swatch beside it carries identity. */
export function Legend({
  items,
  active,
  onHover,
}: {
  items: LegendItem[];
  active?: string | null;
  onHover?: (key: string | null) => void;
}) {
  return (
    <LegendList>
      {items.map((item) => (
        <li
          key={item.key}
          data-dim={active && active !== item.key ? "" : undefined}
          onMouseEnter={() => onHover?.(item.key)}
          onMouseLeave={() => onHover?.(null)}
        >
          <Swatch style={{ background: item.color }} aria-hidden />
          <span className="label">{item.label}</span>
          {item.value && <span className="value">{item.value}</span>}
          {item.share && <span className="share">{item.share}</span>}
        </li>
      ))}
    </LegendList>
  );
}

/** Visually hidden table with every value: the accessible alternative to the drawing. */
export function SrTable({
  caption,
  columns,
  rows,
}: {
  caption: string;
  columns: string[];
  rows: (string | number)[][];
}) {
  return (
    <HiddenTable>
      <caption>{caption}</caption>
      <thead>
        <tr>
          {columns.map((c) => (
            <th key={c} scope="col">
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i}>
            {row.map((cell, j) => (
              <td key={j}>{cell}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </HiddenTable>
  );
}

const LegendList = styled.ul`
  display: flex;
  flex-wrap: wrap;
  gap: ${s(6)} ${s(16)};
  margin: 0;
  padding: 0;
  list-style: none;

  li {
    display: inline-flex;
    align-items: center;
    gap: ${s(6)};
    font-size: ${s(13)};
    line-height: ${s(18)};
    color: var(--muted);
    transition: opacity var(--motion-fast) var(--motion-ease);
  }

  li[data-dim] {
    opacity: 0.45;
  }

  .label {
    color: var(--ink);
  }

  .value {
    font-weight: 700;
    color: var(--ink);
    font-variant-numeric: tabular-nums;
  }

  .share {
    color: var(--faint);
    font-variant-numeric: tabular-nums;
  }
`;

export const Swatch = styled.span`
  flex: none;
  width: ${s(10)};
  height: ${s(10)};
  border-radius: ${s(3)};
`;

/** Floating hover card. Positioned by the chart; never takes pointer events (no flicker). */
export const Tooltip = styled.div`
  position: absolute;
  z-index: 2;
  min-width: ${s(140)};
  padding: ${s(8)} ${s(10)};
  border-radius: ${s(10)};
  border: 1px solid var(--line);
  background: var(--surface);
  box-shadow: var(--shadow);
  font-size: ${s(12)};
  line-height: ${s(18)};
  color: var(--muted);
  pointer-events: none;
  white-space: nowrap;

  .title {
    margin-bottom: ${s(4)};
    font-weight: 700;
    color: var(--ink);
  }

  .row {
    display: flex;
    align-items: center;
    gap: ${s(6)};
  }

  .row b {
    margin-left: auto;
    padding-left: ${s(12)};
    color: var(--ink);
    font-variant-numeric: tabular-nums;
  }
`;

/** SVG axis text: recessive, tabular so ticks line up. */
export const AXIS_TEXT = {
  fontSize: 11,
  fill: "var(--faint)",
  style: { fontVariantNumeric: "tabular-nums" as const },
};

const HiddenTable = styled.table`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
`;
