"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import styled from "styled-components";
import { s } from "@/styles/scale";

// Section card with a title row and an optional "Open queue →" link (template 11-admin .panel).

type PanelProps = {
  title: string;
  /** One quiet line under the title (e.g. what a chart counts). */
  subtitle?: React.ReactNode;
  link?: { href: string; label: string };
  /** Controls on the right of the title row (chart tabs, range picker). */
  actions?: React.ReactNode;
  children: React.ReactNode;
};

export default function Panel({ title, subtitle, link, actions, children }: PanelProps) {
  return (
    <Card>
      <Head>
        <div>
          <Title>{title}</Title>
          {subtitle && <Subtitle>{subtitle}</Subtitle>}
        </div>
        {(actions || link) && (
          <End>
            {actions}
            {link && (
              <MoreLink href={link.href}>
                {link.label} <ArrowRight size={16} aria-hidden />
              </MoreLink>
            )}
          </End>
        )}
      </Head>
      {children}
    </Card>
  );
}

/** Padded body for charts and summaries (lists use PanelRow instead). */
export const PanelBody = styled.div`
  padding: 0 ${s(20)} ${s(20)};
`;

/** One line in a panel list: icon/logo, text, action (template .qrow). */
export const PanelRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${s(12)};
  padding: ${s(14)} ${s(20)};
  border-top: 1px solid var(--line);
`;

const Card = styled.section`
  min-width: 0;
  overflow: hidden;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: ${s(16)};
`;

const Head = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: ${s(12)};
  padding: ${s(20)};
`;

const Title = styled.h2`
  margin: 0;
  font-size: ${s(20)};
  line-height: ${s(28)};
  font-weight: 600;
`;

const Subtitle = styled.p`
  margin: ${s(2)} 0 0;
  font-size: ${s(13)};
  line-height: ${s(18)};
  color: var(--muted);
`;

const End = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: ${s(8)} ${s(16)};
`;

const MoreLink = styled(Link)`
  && {
    display: inline-flex;
    align-items: center;
    gap: ${s(6)};
    font-size: ${s(14)};
    font-weight: 600;
    text-decoration: none;
    color: var(--ac);
  }

  svg {
    transition: transform var(--motion-fast) var(--motion-ease);
  }

  &:hover svg {
    transform: translateX(3px);
  }
`;
