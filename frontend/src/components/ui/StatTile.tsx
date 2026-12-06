"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { animate, useReducedMotion } from "motion/react";
import styled, { css } from "styled-components";
import { formatCount } from "@/lib/format";
import { s } from "@/styles/scale";

// Dashboard number tile (template 11-admin .glass.tile): label, big number that counts up, one line.
// Optional icon, sparkline (`trend`) and link to the list the number counts.

type StatTileProps = {
  label: string;
  value: number;
  hint?: React.ReactNode;
  /** Defaults to Indian grouping (12,480); pass formatRupees for money. */
  format?: (n: number) => string;
  icon?: React.ReactNode;
  trend?: React.ReactNode;
  href?: string;
};

export default function StatTile({ label, value, hint, format = formatCount, icon, trend, href }: StatTileProps) {
  const body = (
    <>
      <Top>
        <Label>{label}</Label>
        {icon && <Icon aria-hidden>{icon}</Icon>}
      </Top>
      <div>
        <Middle>
          <CountUp value={value} format={format} />
          {trend && <Trend>{trend}</Trend>}
        </Middle>
        {hint && <Hint>{hint}</Hint>}
      </div>
    </>
  );

  return href ? (
    <Tile as={Link} href={href} $link>
      {body}
    </Tile>
  ) : (
    <Tile>{body}</Tile>
  );
}

/** Writes straight to the DOM while animating (no re-render per frame); final text is always exact. */
function CountUp({ value, format }: { value: number; format: (n: number) => string }) {
  const ref = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (reduceMotion || value === 0) {
      node.textContent = format(value);
      return;
    }
    const controls = animate(0, value, {
      duration: 0.9,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (n) => (node.textContent = format(Math.round(n))),
    });
    return () => controls.stop();
  }, [value, format, reduceMotion]);

  return <Value ref={ref}>{format(value)}</Value>;
}

const Tile = styled.div<{ $link?: boolean }>`
  position: relative;
  overflow: hidden;
  padding: ${s(18)} ${s(20)};
  display: flex;
  flex-direction: column;
  gap: ${s(8)};
  border-radius: ${s(16)};
  border: 1px solid var(--line);
  background: var(--glass);
  box-shadow: var(--shadow);
  color: inherit;
  text-decoration: none;

  &::before {
    content: "";
    position: absolute;
    inset: 0 0 auto;
    height: 3px;
    opacity: 0.7;
    background: var(--btn-primary);
  }

  ${({ $link }) =>
    $link &&
    css`
      && {
        color: inherit;
        text-decoration: none;
      }
      transition:
        transform var(--motion-base) var(--motion-ease),
        border-color var(--motion-base) var(--motion-ease);

      &:hover {
        transform: translateY(-2px);
        border-color: var(--line2);
      }
    `}
`;

const Top = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${s(8)};
`;

const Icon = styled.span`
  flex: none;
  display: grid;
  place-items: center;
  width: ${s(26)};
  height: ${s(26)};
  border-radius: ${s(8)};
  background: var(--brand-icon-bg);
  color: var(--av);
`;

const Middle = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${s(8)};
  min-width: 0;
`;

const Trend = styled.div`
  flex: 0 1 auto;
  min-width: 0;
  overflow: hidden;
`;

const Label = styled.span`
  font-size: ${s(12)};
  line-height: ${s(16)};
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  white-space: nowrap;
  color: var(--faint);
`;

const Value = styled.b`
  font-size: ${s(28)};
  line-height: ${s(36)};
  font-weight: 700;
  letter-spacing: -0.01em;
`;

const Hint = styled.span`
  font-size: ${s(13)};
  line-height: ${s(18)};
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;
