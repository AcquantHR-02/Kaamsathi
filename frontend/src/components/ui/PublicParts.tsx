"use client";

import { useState } from "react";
import styled, { css } from "styled-components";
import { initials } from "@/lib/initials";
import { p } from "@/styles/scale";

// Building blocks of the public pages (templates 05-job/*, 03-company/CompanyProfile). Public pages use the
// template's plain px (no s() scaling): visitors' screens vary, and the marketing layout is fluid already.

/**
 * Side gutter of every public page (header, content, footer line up on it): grows with the screen so a
 * 1280 laptop gets real margins (user 2026-12-06), content stops at 1200px on big screens.
 */
export const pageColumn = css`
  width: min(1200px, calc(100% - 2 * clamp(16px, 5vw, 96px)));
  margin-inline: auto;
`;

/** Centred content column (template .wrap, with roomier gutters). */
export const Wrap = styled.div`
  ${pageColumn};
`;

const glassLook = css`
  background: var(--glass);
  border: 1px solid var(--line);
  backdrop-filter: blur(${p(14)});
  -webkit-backdrop-filter: blur(${p(14)});
  box-shadow: var(--shadow);
`;

/** Frosted card (template .glass). */
export const Glass = styled.div`
  ${glassLook};
  border-radius: ${p(16)};
`;

/** Solid card (template .panel). */
export const Card = styled.div`
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: ${p(16)};
`;

/** Small uppercase label (template .cap). */
export const Cap = styled.span`
  font-size: ${p(12)};
  line-height: ${p(16)};
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--faint);
`;

/** Muted 13/20 line (template .small). */
export const Small = styled.p`
  margin: 0;
  font-size: ${p(13)};
  line-height: ${p(20)};
  color: var(--muted);
`;

/** Rounded chip, 30px (template .chip). Use `as={Link}` / `as="button"` for clickable ones. */
export const Chip = styled.span`
  display: inline-flex;
  align-items: center;
  gap: ${p(6)};
  height: ${p(30)};
  padding: 0 ${p(12)};
  border-radius: 999px;
  font-size: ${p(13)};
  font-weight: 500;
  color: var(--ink);
  background: var(--glass2);
  border: 1px solid var(--line);
  white-space: nowrap;
  transition:
    border-color var(--motion-fast) var(--motion-ease),
    color var(--motion-fast) var(--motion-ease);

  &:is(a, button) {
    cursor: pointer;
    font-family: inherit;
  }
  &:is(a, button):hover {
    border-color: var(--line2);
    color: var(--av);
  }
`;

const TAG_TONES = {
  neutral: css`
    color: var(--muted);
    background: var(--neut);
    border-color: var(--line);
  `,
  ok: css`
    color: var(--ok);
    background: var(--okt);
    border-color: var(--okl);
  `,
  warn: css`
    color: var(--warn);
    background: var(--warnt);
    border-color: var(--warnl);
  `,
  info: css`
    color: var(--ac);
    background: var(--infot);
    border-color: var(--infol);
  `,
};

/** Pill badge (template .badge): skills, "✓ Verified", "◷ Closing soon". */
export const Tag = styled.span<{ $tone?: keyof typeof TAG_TONES; $small?: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: ${p(4)};
  height: ${({ $small }) => p($small ? 20 : 24)};
  padding: 0 ${({ $small }) => p($small ? 8 : 10)};
  border-radius: 999px;
  border: 1px solid;
  font-size: ${p(12)};
  line-height: ${p(16)};
  font-weight: 600;
  white-space: nowrap;
  ${({ $tone = "neutral" }) => TAG_TONES[$tone]};
`;

type CompanyLogoProps = {
  name: string;
  /** Logo URL when the company has one; initials otherwise (and if the image fails). */
  src?: string | null;
  size?: number;
};

/** Company square: logo or initials on the brand tint (template .logo). */
export function CompanyLogo({ name, src, size = 48 }: CompanyLogoProps) {
  const [broken, setBroken] = useState(false);
  return (
    <LogoBox $size={size} aria-hidden>
      {src && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element -- same-origin BFF image; next/image adds nothing here
        <img src={src} alt="" onError={() => setBroken(true)} />
      ) : (
        initials(name)
      )}
    </LogoBox>
  );
}

const LogoBox = styled.span<{ $size: number }>`
  flex: none;
  width: ${({ $size }) => p($size)};
  height: ${({ $size }) => p($size)};
  border-radius: ${({ $size }) => p(Math.round($size / 6))};
  display: grid;
  place-items: center;
  overflow: hidden;
  font-size: ${({ $size }) => p(Math.round($size * 0.3))};
  font-weight: 700;
  color: var(--ink);
  background: var(--logo-tint);
  border: 1px solid var(--line);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;
