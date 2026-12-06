"use client";

import { motion } from "motion/react";
import { EASE_OUT } from "@/styles/tokens";

// Tiny trend line for a stat tile (decorative: the tile's number + hint carry the meaning, so aria-hidden).

type SparklineProps = { values: number[]; color?: string; width?: number; height?: number };

export default function Sparkline({ values, color = "var(--chart1)", width = 96, height = 28 }: SparklineProps) {
  if (values.length < 2) return null;
  const max = Math.max(1, ...values);
  const x = (i: number) => (i / (values.length - 1)) * (width - 4) + 2;
  const y = (v: number) => height - 3 - (v / max) * (height - 6);
  const d = values.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join("");
  const last = values.length - 1;

  return (
    <svg width={width} height={height} aria-hidden style={{ display: "block", overflow: "visible" }}>
      <path d={`${d}L${x(last)},${height}L${x(0)},${height}Z`} fill={color} opacity={0.12} />
      <motion.path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.9, ease: EASE_OUT }}
      />
      <circle cx={x(last)} cy={y(values[last])} r={3} fill={color} stroke="var(--glass2)" strokeWidth={1.5} />
    </svg>
  );
}
