"use client";

import Link from "next/link";
import { motion } from "motion/react";
import styled from "styled-components";
import { formatCount } from "@/lib/format";
import { s } from "@/styles/scale";
import { EASE_OUT } from "@/styles/tokens";

// Ranked magnitudes in one hue (dataviz: bars ≤ 24px, rounded data end, value at the tip, label on the left).
// Each row can link to the list it counts, so the chart doubles as navigation.

export type BarItem = { key: string; label: string; value: number; href?: string; icon?: React.ReactNode };

type BarListProps = { items: BarItem[]; title: string; color?: string };

export default function BarList({ items, title, color = "var(--chart1)" }: BarListProps) {
  const max = Math.max(1, ...items.map((i) => i.value));

  return (
    // Every row prints its label + value as text, so the list itself is the table view.
    <List aria-label={title}>
      {items.map((item, i) => {
        const body = (
          <>
            <span className="label">
              {item.icon}
              {item.label}
            </span>
            <span className="track" aria-hidden>
              <motion.span
                className="bar"
                style={{ background: color }}
                initial={{ width: 0 }}
                animate={{ width: item.value ? `max(4px, ${(item.value / max) * 100}%)` : 0 }}
                transition={{ duration: 0.7, delay: 0.1 + i * 0.05, ease: EASE_OUT }}
              />
            </span>
            <span className="value">{formatCount(item.value)}</span>
          </>
        );
        return (
          <li key={item.key}>
            {item.href ? (
              <Link href={item.href} aria-label={`${item.label} ${formatCount(item.value)}`}>
                {body}
              </Link>
            ) : (
              <div>{body}</div>
            )}
          </li>
        );
      })}
    </List>
  );
}

const List = styled.ul`
  position: relative;
  display: flex;
  flex-direction: column;
  gap: ${s(2)};
  margin: 0;
  padding: 0;
  list-style: none;

  a,
  div {
    display: grid;
    grid-template-columns: ${s(108)} 1fr ${s(44)};
    align-items: center;
    gap: ${s(12)};
    padding: ${s(6)} ${s(8)};
    margin: 0 calc(-1 * ${s(8)});
    border-radius: ${s(8)};
    color: inherit;
    text-decoration: none;
    transition: background var(--motion-fast) var(--motion-ease);
  }

  a:hover,
  a:focus-visible {
    background: var(--neut);
  }

  .label {
    display: inline-flex;
    align-items: center;
    gap: ${s(8)};
    min-width: 0;
    font-size: ${s(13)};
    line-height: ${s(18)};
    color: var(--ink);
    white-space: nowrap;
  }

  .label svg {
    flex: none;
    color: var(--faint);
  }

  .track {
    height: ${s(10)};
    border-radius: ${s(4)};
    background: var(--chart-grid);
    overflow: hidden;
  }

  .bar {
    display: block;
    height: 100%;
    border-radius: 0 ${s(4)} ${s(4)} 0;
  }

  .value {
    text-align: right;
    font-size: ${s(13)};
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
`;
