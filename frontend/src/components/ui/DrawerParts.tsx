"use client";

import { useId, type ReactNode } from "react";
import { Info } from "lucide-react";
import styled from "styled-components";
import { s } from "@/styles/scale";

// Building blocks of a detail drawer (admin user / company): profile card, state notice, titled sections,
// 2-column facts, small number tiles. One look for every "details" drawer.

type DrawerProfileProps = {
  /** An AntD <Avatar size={52}>. */
  avatar: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  /** StatusBadges, laid out in equal columns. */
  badges?: ReactNode;
};

/** Top card: avatar, name, one quiet line, badges. */
export function DrawerProfile({ avatar, title, sub, badges }: DrawerProfileProps) {
  return (
    <Profile>
      <Hero>
        {avatar}
        <div>
          <ProfileTitle>{title}</ProfileTitle>
          {sub && <Sub>{sub}</Sub>}
        </div>
      </Hero>
      {badges && <Badges>{badges}</Badges>}
    </Profile>
  );
}

const NOTICE_TONE = {
  bad: { bg: "var(--badt)", line: "var(--badl)", icon: "var(--bad)" },
  warn: { bg: "var(--warnt)", line: "var(--warnl)", icon: "var(--warn)" },
  info: { bg: "var(--infot)", line: "var(--infol)", icon: "var(--ac)" },
} as const;

export type NoticeTone = keyof typeof NOTICE_TONE;

/** One plain sentence about the current state ("Suspended — …"), most urgent first. */
export function DrawerNotice({ tone, children }: { tone: NoticeTone; children: ReactNode }) {
  return (
    <NoticeBox $tone={tone} role="status">
      <Info aria-hidden="true" />
      <span>{children}</span>
    </NoticeBox>
  );
}

/** One titled block: hairline on top, small caps heading. */
export function DrawerSection({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <Section aria-labelledby={id}>
      <SectionTitle id={id}>{title}</SectionTitle>
      {children}
    </Section>
  );
}

/** Quiet one-line text: empty states, hints, load errors. */
export const DrawerNote = styled.p`
  margin: 0;
  font-size: ${s(14)};
  color: var(--muted);
`;

/**
 * AntD Drawer `styles` for a details drawer: the body fades out just above the footer so cut-off content reads
 * as "scroll for more", not as broken. Colour-free (mask), so it works in both themes; the bottom padding lets
 * the last row scroll fully clear of the fade.
 */
export const DETAIL_DRAWER_STYLES = {
  body: {
    paddingBottom: 28,
    maskImage: "linear-gradient(to bottom, #000 calc(100% - 24px), transparent)",
  },
} as const;

/** Body column of a drawer. */
export const DrawerBody = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${s(12)};
`;

/** <dl> in two columns; children are <DrawerFact>. */
export const DrawerFacts = styled.dl`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: ${s(6)} ${s(16)};
  margin: 0;
`;

type DrawerFactProps = {
  label: string;
  children: ReactNode;
  /** Full row (ids, long text). */
  wide?: boolean;
  /** "—", "None"… read quieter. */
  muted?: boolean;
};

export function DrawerFact({ label, children, wide, muted }: DrawerFactProps) {
  return (
    <Fact $wide={wide} $muted={muted}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </Fact>
  );
}

/** <dl> of small number tiles, three per row. While loading render it `as="div"` (a dl holds only dt/dd). */
export const DrawerTiles = styled.dl`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: ${s(8)};
  margin: 0;

  .ant-skeleton-button {
    height: ${s(50)} !important;
    border-radius: ${s(12)} !important;
  }
`;

const TILE_TONE = { warn: "var(--warn)", bad: "var(--bad)", ok: "var(--ok)" } as const;

export type DrawerTileProps = {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: keyof typeof TILE_TONE;
};

export function DrawerTile({ label, value, hint, tone }: DrawerTileProps) {
  return (
    <Tile $tone={tone}>
      <dt>{label}</dt>
      <dd>
        <strong>{value}</strong>
        {hint && <small>{hint}</small>}
      </dd>
    </Tile>
  );
}

// Compact pass (user 2026-12-06): tighter paddings / gaps / tile numbers so a whole record needs little scrolling.
const Profile = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${s(8)};
  padding: ${s(10)} ${s(12)};
  border-radius: ${s(16)};
  background: var(--glass);
  border: 1px solid var(--line);
`;

const Hero = styled.div`
  display: flex;
  align-items: center;
  gap: ${s(12)};
  min-width: 0;

  > div {
    min-width: 0;
  }

  .ant-avatar {
    flex: none;
    font-size: ${s(15)};
    font-weight: 700;
    color: var(--brand-on-logo);
    background: var(--brand-logo);
    border: 0;
  }
`;

const ProfileTitle = styled.h2`
  margin: 0;
  font-size: ${s(16)};
  line-height: ${s(22)};
  font-weight: 700;
  overflow-wrap: anywhere;
`;

/* div, not p: callers may pass several lines. */
const Sub = styled.div`
  font-size: ${s(13)};
  line-height: ${s(18)};
  color: var(--muted);
`;

// Equal columns: every badge gets the same width; a 4th badge wraps onto a new row of the grid.
const Badges = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: ${s(8)};
`;

const NoticeBox = styled.div<{ $tone: NoticeTone }>`
  display: flex;
  gap: ${s(10)};
  padding: ${s(8)} ${s(12)};
  border-radius: ${s(12)};
  background: ${({ $tone }) => NOTICE_TONE[$tone].bg};
  border: 1px solid ${({ $tone }) => NOTICE_TONE[$tone].line};
  font-size: ${s(13)};
  line-height: ${s(20)};
  color: var(--ink);

  svg {
    flex: none;
    width: ${s(16)};
    height: ${s(16)};
    margin-top: ${s(2)};
    color: ${({ $tone }) => NOTICE_TONE[$tone].icon};
  }
`;

const Section = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${s(6)};
  padding-top: ${s(10)};
  border-top: 1px solid var(--line);
`;

const SectionTitle = styled.h3`
  margin: 0;
  font-size: ${s(11)};
  line-height: ${s(16)};
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--faint);
`;

const Fact = styled.div<{ $wide?: boolean; $muted?: boolean }>`
  min-width: 0;
  ${({ $wide }) => $wide && "grid-column: 1 / -1;"}

  dt {
    font-size: ${s(12)};
    line-height: ${s(16)};
    color: var(--faint);
  }

  dd {
    margin: 0;
    font-size: ${s(14)};
    line-height: ${s(20)};
    color: ${({ $muted }) => ($muted ? "var(--muted)" : "var(--ink)")};
    overflow-wrap: anywhere;
  }

  /* In-sentence link: soft underline (WCAG: not colour alone). */
  a {
    color: var(--ac);
    text-decoration: underline;
    text-decoration-color: color-mix(in srgb, currentColor 40%, transparent);
    text-underline-offset: 3px;
  }

  .mono {
    font-family: var(--font-mono);
    font-size: ${s(12)};
  }
`;

const Tile = styled.div<{ $tone?: keyof typeof TILE_TONE }>`
  min-width: 0;
  padding: ${s(6)} ${s(10)};
  background: var(--glass);
  border: 1px solid var(--line);
  border-radius: ${s(10)};

  dt {
    font-size: ${s(12)};
    line-height: ${s(16)};
    color: var(--faint);
  }

  dd {
    margin: 0;
    display: flex;
    flex-direction: column;
  }

  strong {
    font-size: ${s(16)};
    line-height: ${s(22)};
    font-weight: 700;
    color: ${({ $tone }) => ($tone ? TILE_TONE[$tone] : "var(--ink)")};
    overflow-wrap: anywhere;
  }

  small {
    font-size: ${s(11)};
    line-height: ${s(14)};
    color: var(--muted);
  }
`;
