"use client";

import { useState } from "react";
import { motion } from "motion/react";
import styled, { keyframes } from "styled-components";
import { EASE_OUT } from "@/styles/tokens";
import { AXIS_TEXT, SrTable, Tooltip, Swatch } from "./ChartParts";
import { compactIndian, labelIndexes, niceTicks } from "./scale";
import { useElementWidth } from "./useElementWidth";

// Time series (dataviz specs): 2px lines, hairline grid, one y-axis, crosshair + tooltip on hover/keyboard.
// One series → soft area wash (~10%); several → lines only, so overlaps stay readable.

export type LineSeries = { key: string; label: string; color: string; values: number[] };

type LineChartProps = {
  /** Full label per point (tooltip + table), e.g. "29 Nov 2026". */
  labels: string[];
  /** Short label for the x-axis, e.g. "29 Nov". */
  ticks: string[];
  series: LineSeries[];
  /** Accessible name: what is plotted, over which period. */
  title: string;
  height?: number;
  format?: (n: number) => string;
};

const PAD = { top: 10, right: 12, bottom: 24, left: 40 };

export default function LineChart({ labels, ticks, series, title, height = 220, format = String }: LineChartProps) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);

  const count = labels.length;
  const max = Math.max(0, ...series.flatMap((s) => s.values));
  const yTicks = niceTicks(max);
  const top = yTicks[yTicks.length - 1];
  const innerW = Math.max(0, width - PAD.left - PAD.right);
  const innerH = height - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (count <= 1 ? innerW / 2 : (i / (count - 1)) * innerW);
  const y = (v: number) => PAD.top + innerH - (v / top) * innerH;

  const line = (values: number[]) => values.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join("");
  const area = (values: number[]) => `${line(values)}L${x(count - 1)},${y(0)}L${x(0)},${y(0)}Z`;

  /** Nearest point to the pointer (the whole plot is the hit area, not the thin line). */
  const pick = (clientX: number, box: DOMRect) => {
    // Pointer is in screen px, the chart in its own px: they differ under the display zoom (lib/displayZoom).
    const rel = (clientX - box.left) * (width / Math.max(1, box.width)) - PAD.left;
    const i = Math.round((rel / Math.max(1, innerW)) * (count - 1));
    setHover(Math.min(count - 1, Math.max(0, i)));
  };

  const tipLeft = hover === null ? 0 : Math.min(Math.max(x(hover) + 12, 0), Math.max(0, width - 180));

  return (
    <Wrap ref={ref} style={{ height }}>
      {width > 0 && count > 0 && (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={title}
          tabIndex={0}
          onMouseMove={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
          onMouseLeave={() => setHover(null)}
          onFocus={() => setHover(count - 1)}
          onBlur={() => setHover(null)}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") setHover((h) => Math.max(0, (h ?? count - 1) - 1));
            if (e.key === "ArrowRight") setHover((h) => Math.min(count - 1, (h ?? 0) + 1));
          }}
        >
          {yTicks.map((t) => (
            <g key={t}>
              <line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={y(t)}
                y2={y(t)}
                stroke={t === 0 ? "var(--chart-axis)" : "var(--chart-grid)"}
                shapeRendering="crispEdges"
              />
              <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" {...AXIS_TEXT}>
                {compactIndian(t)}
              </text>
            </g>
          ))}

          {labelIndexes(count).map((i) => (
            <text
              key={i}
              x={x(i)}
              y={height - 6}
              textAnchor={i === 0 ? "start" : i === count - 1 ? "end" : "middle"}
              {...AXIS_TEXT}
            >
              {ticks[i]}
            </text>
          ))}

          {/* No clipPath: values never pass the top tick, and Chrome kept a stale clip after the width settled. */}
          <g>
            {series.length === 1 && (
              <motion.path
                key={`area-${series[0].key}-${count}`}
                d={area(series[0].values)}
                fill={series[0].color}
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.12 }}
                transition={{ duration: 0.6, delay: 0.2, ease: EASE_OUT }}
              />
            )}
            {series.map((s) => (
              // pathLength=1 lets the browser normalise the length, so the draw-in stays whole when the width
              // changes (Motion's pathLength measured once and cut the line short after a resize).
              <path
                key={`${s.key}-${count}`}
                className="line"
                pathLength={1}
                d={line(s.values)}
                fill="none"
                stroke={s.color}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ))}
          </g>

          {/* End dots: where each series is now (ring in the surface colour keeps them legible). */}
          {hover === null &&
            series.map((s) => (
              <circle
                key={`end-${s.key}`}
                cx={x(count - 1)}
                cy={y(s.values[count - 1] ?? 0)}
                r={4}
                fill={s.color}
                stroke="var(--surface)"
                strokeWidth={2}
              />
            ))}

          {hover !== null && (
            <g pointerEvents="none">
              <line
                x1={x(hover)}
                x2={x(hover)}
                y1={PAD.top}
                y2={PAD.top + innerH}
                stroke="var(--chart-axis)"
                shapeRendering="crispEdges"
              />
              {series.map((s) => (
                <circle
                  key={s.key}
                  cx={x(hover)}
                  cy={y(s.values[hover] ?? 0)}
                  r={5}
                  fill={s.color}
                  stroke="var(--surface)"
                  strokeWidth={2}
                />
              ))}
            </g>
          )}
        </svg>
      )}

      {hover !== null && (
        <Tooltip style={{ left: tipLeft, top: PAD.top }} aria-hidden>
          <div className="title">{labels[hover]}</div>
          {series.map((s) => (
            <div key={s.key} className="row">
              <Swatch style={{ background: s.color }} />
              {s.label}
              <b>{format(s.values[hover] ?? 0)}</b>
            </div>
          ))}
        </Tooltip>
      )}

      <SrTable
        caption={title}
        columns={["Date", ...series.map((s) => s.label)]}
        rows={labels.map((label, i) => [label, ...series.map((s) => format(s.values[i] ?? 0))])}
      />
    </Wrap>
  );
}

const draw = keyframes`
  from { stroke-dashoffset: 1; }
`;

const Wrap = styled.div`
  position: relative;
  width: 100%;

  .line {
    stroke-dasharray: 1;
    stroke-dashoffset: 0;
    animation: ${draw} 900ms var(--motion-ease) backwards;
  }

  svg {
    display: block;
    overflow: visible;
    outline: none;
    cursor: crosshair;
  }

  svg:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 4px;
    border-radius: 8px;
  }
`;
