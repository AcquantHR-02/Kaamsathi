"use client";

import { useState } from "react";
import { motion } from "motion/react";
import styled from "styled-components";
import { formatCount } from "@/lib/format";
import { s as size } from "@/styles/scale";
import { EASE_OUT } from "@/styles/tokens";
import { Legend, SrTable } from "./ChartParts";
import { sum } from "./scale";

// Part-of-whole for a few categories (≤ 5). Ring segments with a 2px surface gap; the centre shows the total,
// or the hovered part. Legend (with value + share) is always present, so colour never carries identity alone.

export type DonutPart = { key: string; label: string; color: string; value: number };

type DonutProps = {
  parts: DonutPart[];
  /** Under the centre number, e.g. "users". */
  caption: string;
  title: string;
  diameter?: number;
  thickness?: number;
};

const GAP = 2;

export default function Donut({ parts, caption, title, diameter = 168, thickness = 18 }: DonutProps) {
  const [active, setActive] = useState<string | null>(null);
  const total = sum(parts.map((p) => p.value));
  const r = (diameter - thickness) / 2;
  const circumference = 2 * Math.PI * r;
  const share = (v: number) => (total ? `${Math.round((v / total) * 100)}%` : "0%");
  const shown = parts.find((p) => p.key === active);

  // Each part = one circle stroke: dash = its arc (minus the gap), offset = where the previous parts ended.
  const lengths = parts.map((p) => (total ? (p.value / total) * circumference : 0));
  const gap = parts.filter((p) => p.value > 0).length > 1 ? GAP : 0;
  const arcs = parts.map((p, i) => ({
    ...p,
    dash: Math.max(0, lengths[i] - gap),
    offset: lengths.slice(0, i).reduce((a, b) => a + b, 0),
  }));

  return (
    <Wrap>
      <Ring style={{ width: diameter, height: diameter }}>
        <svg width={diameter} height={diameter} role="img" aria-label={`${title}: ${formatCount(total)} ${caption}`}>
          <circle
            cx={diameter / 2}
            cy={diameter / 2}
            r={r}
            fill="none"
            stroke="var(--chart-grid)"
            strokeWidth={thickness}
          />
          <g transform={`rotate(-90 ${diameter / 2} ${diameter / 2})`}>
            {arcs.map(
              (a, i) =>
                a.value > 0 && (
                  <motion.circle
                    key={a.key}
                    cx={diameter / 2}
                    cy={diameter / 2}
                    r={r}
                    fill="none"
                    stroke={a.color}
                    strokeWidth={active === a.key ? thickness + 4 : thickness}
                    strokeDashoffset={-a.offset}
                    initial={{ strokeDasharray: `0 ${circumference}` }}
                    animate={{
                      strokeDasharray: `${a.dash} ${circumference}`,
                      opacity: active && active !== a.key ? 0.35 : 1,
                    }}
                    transition={{ duration: 0.8, delay: i * 0.08, ease: EASE_OUT }}
                    onMouseEnter={() => setActive(a.key)}
                    onMouseLeave={() => setActive(null)}
                    style={{ cursor: "default", transition: "stroke-width 160ms" }}
                  />
                ),
            )}
          </g>
        </svg>
        <Centre aria-hidden>
          <b>{formatCount(shown ? shown.value : total)}</b>
          <span>{shown ? `${shown.label} · ${share(shown.value)}` : caption}</span>
        </Centre>
      </Ring>

      <Legend
        items={parts.map((p) => ({
          key: p.key,
          label: p.label,
          color: p.color,
          value: formatCount(p.value),
          share: share(p.value),
        }))}
        active={active}
        onHover={setActive}
      />

      <SrTable
        caption={title}
        columns={["Part", "Count", "Share"]}
        rows={parts.map((p) => [p.label, formatCount(p.value), share(p.value)])}
      />
    </Wrap>
  );
}

const Wrap = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${size(16)};

  ul {
    flex-direction: column;
    align-self: stretch;
    gap: ${size(8)};
  }

  li {
    justify-content: flex-start;
  }

  li .value {
    margin-left: auto;
  }

  li .share {
    min-width: ${size(36)};
    text-align: right;
  }
`;

const Ring = styled.div`
  position: relative;
  flex: none;

  svg {
    display: block;
    overflow: visible;
  }
`;

const Centre = styled.div`
  position: absolute;
  inset: 0;
  display: grid;
  place-content: center;
  text-align: center;
  pointer-events: none;

  b {
    font-size: ${size(26)};
    line-height: ${size(32)};
    font-weight: 700;
    letter-spacing: -0.01em;
  }

  span {
    max-width: ${size(110)};
    font-size: ${size(12)};
    line-height: ${size(16)};
    color: var(--muted);
  }
`;
