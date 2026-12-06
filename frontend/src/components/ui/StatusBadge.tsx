"use client";

import styled from "styled-components";
import { s } from "@/styles/scale";

// Pill badge (template .badge / .b-ok / .b-warn / .b-bad). Backend statuses are shown as-is.

export type BadgeTone =
  "ok" | "warn" | "bad" | "info" | "neutral" | "role" | "pink" | "blue" | "indigo" | "slate" | "violet" | "solid";

const TONES: Record<BadgeTone, { bg: string; line: string; fg: string }> = {
  ok: { bg: "var(--okt)", line: "var(--okl)", fg: "var(--ok)" },
  warn: { bg: "var(--warnt)", line: "var(--warnl)", fg: "var(--warn)" },
  bad: { bg: "var(--badt)", line: "var(--badl)", fg: "var(--bad)" },
  info: { bg: "var(--infot)", line: "var(--infol)", fg: "var(--ac)" },
  neutral: { bg: "var(--neut)", line: "var(--line)", fg: "var(--muted)" },
  /* Who someone is (Seeker, Recruiter…), not a state: soft brand tint (template .b-role). */
  role: { bg: "var(--brand-icon-bg)", line: "var(--line2)", fg: "var(--av)" },
  pink: { bg: "var(--pinkt)", line: "var(--pinkl)", fg: "var(--pink)" },
  blue: { bg: "var(--bluet)", line: "var(--bluel)", fg: "var(--blue)" },
  indigo: { bg: "var(--indigot)", line: "var(--indigol)", fg: "var(--indigo)" },
  slate: { bg: "var(--slatet)", line: "var(--slatel)", fg: "var(--slate)" },
  violet: { bg: "var(--violett)", line: "var(--violetl)", fg: "var(--violet)" },
  /* Filled pill (Admin role): the one badge that is solid, so it stands apart from every tinted one. */
  solid: { bg: "var(--slate)", line: "var(--slate)", fg: "var(--surface)" },
};

type StatusBadgeProps = {
  tone?: BadgeTone;
  /** "dot" = coloured dot + plain label, for a state (Active, Suspended) next to a filled "pill" (role, type),
   *  so the two columns never read as the same kind of thing. */
  variant?: "pill" | "dot";
  /** Inside text (next to a name), not a table column: hug the label instead of the shared column width. */
  inline?: boolean;
  /** Fixed width (template px) for a column of long labels (Audit log actions): every pill the same size; a
   *  label that still doesn't fit ends in "…" with the full text as a tooltip. */
  width?: number;
  children: React.ReactNode;
};

export default function StatusBadge({ tone = "neutral", variant = "pill", inline, width, children }: StatusBadgeProps) {
  // data-tone: lets tests target a tone (e2e skips the accepted light-theme red contrast on "bad").
  if (variant === "dot")
    return (
      <DotLabel $tone={tone} data-tone={tone}>
        {children}
      </DotLabel>
    );
  return (
    <Pill
      $tone={tone}
      $inline={inline}
      $width={width}
      data-tone={tone}
      title={width && typeof children === "string" ? children : undefined}
    >
      {width ? <Fit>{children}</Fit> : children}
    </Pill>
  );
}

/* Centered like the other columns. */
const DotLabel = styled.span<{ $tone: BadgeTone }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: ${s(8)};
  height: ${s(22)};
  font-size: ${s(13)};
  line-height: ${s(16)};
  font-weight: 600;
  white-space: nowrap;
  color: var(--ink);

  &::before {
    content: "";
    flex: none;
    width: ${s(8)};
    height: ${s(8)};
    border-radius: 999px;
    background: ${({ $tone }) => TONES[$tone].fg};
    /* Soft halo in the same hue: reads as a status light, not a bullet. */
    box-shadow: 0 0 0 ${s(3)} ${({ $tone }) => TONES[$tone].bg};
  }
`;

const Pill = styled.span<{ $tone: BadgeTone; $inline?: boolean; $width?: number }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  /* Same width for every badge: must fit the longest label ("Company owner"), else that one grows and the
     column looks uneven. */
  min-width: ${({ $inline }) => ($inline ? "0" : s(124))};
  ${({ $width }) => ($width ? `width: ${s($width)}; max-width: 100%;` : "")}
  flex: none;
  gap: ${s(4)};
  height: ${s(22)};
  padding: 0 ${s(10)};
  border-radius: 999px;
  font-size: ${s(12)};
  line-height: ${s(16)};
  font-weight: 600;
  white-space: nowrap;
  border: 1px solid ${({ $tone }) => TONES[$tone].line};
  background: ${({ $tone }) => TONES[$tone].bg};
  color: ${({ $tone }) => TONES[$tone].fg};
`;

/* Label inside a fixed-width pill: one line, ellipsis when too long. */
const Fit = styled.span`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
`;
