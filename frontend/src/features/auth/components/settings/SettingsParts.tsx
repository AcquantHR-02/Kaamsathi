"use client";

import styled from "styled-components";
import { s } from "@/styles/scale";

// Shared building blocks of the Account settings cards (user 2026-12-06): a tinted banner on top, then settings
// rows (label · value · action). Every role's settings (admin now, employer / seeker later) uses them.

type Tone = "calm" | "danger";

type SettingsBannerProps = {
  /** Photo or icon tile on the left. */
  media: React.ReactNode;
  children: React.ReactNode;
  tone?: Tone;
};

export function SettingsBanner({ media, children, tone = "calm" }: SettingsBannerProps) {
  return (
    <Banner $tone={tone}>
      {media}
      <BannerText>{children}</BannerText>
    </Banner>
  );
}

/** 48px icon tile for banners without a photo (security, delete). */
export const BannerIcon = styled.span<{ $tone?: Tone }>`
  flex: none;
  width: ${s(48)};
  height: ${s(48)};
  border-radius: ${s(14)};
  display: grid;
  place-items: center;
  background: var(--surface);
  color: ${({ $tone }) => ($tone === "danger" ? "var(--bad)" : "var(--av)")};
  box-shadow: 0 0 0 1px var(--line);

  svg {
    width: ${s(22)};
    height: ${s(22)};
  }
`;

/** Big line of the banner (name, email). */
export const BannerTitle = styled.div`
  display: flex;
  align-items: center;
  gap: ${s(10)};
  min-width: 0;
  font-size: ${s(18)};
  line-height: ${s(26)};
  font-weight: 700;
  color: var(--ink);

  > span:first-child {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

export const BannerLine = styled.span`
  font-size: ${s(14)};
  line-height: ${s(20)};
  color: var(--muted);
`;

type SettingsRowProps = {
  label: string;
  /** Buttons / links on the right. */
  action?: React.ReactNode;
  children?: React.ReactNode;
};

/**
 * One `dt`/`dd` pair (screen readers read "label: value") + its action. Use inside `SettingsRows`.
 * The action is a second `dd`: a `dl` group may hold only `dt`/`dd` (axe "definition-list").
 */
export function SettingsRow({ label, action, children }: SettingsRowProps) {
  return (
    <Row>
      <dt>{label}</dt>
      <dd>{children}</dd>
      {action && <Action>{action}</Action>}
    </Row>
  );
}

export const SettingsRows = styled.dl`
  margin: 0;
`;

/** Quiet explanation under / instead of a row's value. */
export const RowSub = styled.span`
  display: block;
  font-size: ${s(13)};
  line-height: ${s(20)};
  font-weight: 400;
  color: var(--muted);
`;

/** Card body: banner + rows with the card's side padding. */
export const SettingsBody = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${s(8)};
  padding: 0 ${s(20)} ${s(8)};
`;

const Banner = styled.div<{ $tone: Tone }>`
  display: flex;
  align-items: center;
  gap: ${s(18)};
  padding: ${s(18)} ${s(20)};
  border: 1px solid ${({ $tone }) => ($tone === "danger" ? "var(--badl)" : "var(--line)")};
  border-radius: ${s(16)};
  background: linear-gradient(
    120deg,
    ${({ $tone }) => ($tone === "danger" ? "var(--badt)" : "var(--vt)")},
    transparent 75%
  );
`;

const BannerText = styled.div`
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: ${s(2)};
`;

const Row = styled.div`
  display: grid;
  grid-template-columns: ${s(170)} minmax(0, 1fr) auto;
  align-items: center;
  gap: ${s(16)};
  min-height: ${s(64)};
  padding: ${s(12)} 0;

  & + & {
    border-top: 1px solid var(--line);
  }

  dt {
    font-size: ${s(13)};
    line-height: ${s(20)};
    font-weight: 600;
    color: var(--muted);
  }

  > dd:first-of-type {
    margin: 0;
    min-width: 0;
    max-width: ${s(560)};
    font-size: ${s(14)};
    line-height: ${s(20)};
    font-weight: 600;
    color: var(--ink);
    overflow-wrap: anywhere;
  }

  @media (max-width: 639px) {
    grid-template-columns: minmax(0, 1fr);
    gap: ${s(6)};
  }
`;

/* Compact buttons (signed-in UI): 36px, 14px text — the global size is the 48px form one. */
const Action = styled.dd`
  margin: 0;
  grid-column: 3;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: ${s(8)};

  .ant-btn {
    height: ${s(36)};
    padding: 0 ${s(14)};
    border-radius: ${s(10)};
    font-size: ${s(14)};
    font-weight: 600;
  }

  .ant-btn.quiet {
    color: var(--muted);
  }

  .ant-btn.quiet:hover {
    color: var(--bad);
  }

  @media (max-width: 639px) {
    grid-column: 1;
    justify-content: flex-start;
  }
`;
