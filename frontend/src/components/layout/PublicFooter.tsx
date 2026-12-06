"use client";

import Link from "next/link";
import styled from "styled-components";
import { Clock4, ShieldCheck } from "lucide-react";
import BrandMark from "@/components/ui/BrandMark";
import { pageColumn } from "@/components/ui/PublicParts";
import { ROUTES } from "@/config/constants";
import { p } from "@/styles/scale";

// Public footer: brand + promise, three link columns (job portal convention), bottom bar.
// Only links to pages that exist; Home sections are reached by anchor (#how, #faq, #employers).

const COLUMNS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Job seekers",
    links: [
      { label: "Find jobs", href: ROUTES.JOBS },
      { label: "Companies", href: ROUTES.COMPANIES },
      { label: "Remote jobs", href: `${ROUTES.JOBS}?mode=REMOTE` },
      { label: "Fresher jobs", href: `${ROUTES.JOBS}?exp=0` },
      { label: "Internships", href: `${ROUTES.JOBS}?type=INTERNSHIP` },
      { label: "Create account", href: ROUTES.REGISTER },
    ],
  },
  {
    title: "Employers",
    links: [
      { label: "Register your company", href: ROUTES.REGISTER_COMPANY },
      { label: "Employer sign in", href: ROUTES.LOGIN },
      { label: "Why hire here", href: "/#employers" },
    ],
  },
  {
    title: "Kaamsathi",
    links: [
      { label: "How it works", href: "/#how" },
      { label: "Questions", href: "/#faq" },
      { label: "Sign in", href: ROUTES.LOGIN },
    ],
  },
];

export default function PublicFooter() {
  return (
    <Footer>
      <Wrap>
        <Top>
          <Brand>
            <Link href={ROUTES.HOME} aria-label="Kaamsathi home">
              <BrandMark size="sm" />
            </Link>
            <p>
              The no-ghosting job portal for India. Every application gets an answer — and every company shows how fast
              it replies.
            </p>
            <Promises>
              <li>
                <ShieldCheck size={14} aria-hidden />
                Verified companies only
              </li>
              <li>
                <Clock4 size={14} aria-hidden />
                An answer within 14 days
              </li>
            </Promises>
          </Brand>

          {COLUMNS.map((col) => (
            <Column key={col.title} aria-label={col.title}>
              <h2>{col.title}</h2>
              <ul>
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link href={l.href}>{l.label}</Link>
                  </li>
                ))}
              </ul>
            </Column>
          ))}
        </Top>

        <Bottom>
          <span>© {new Date().getFullYear()} Kaamsathi. Made in India.</span>
          <span>Your work companion.</span>
        </Bottom>
      </Wrap>
    </Footer>
  );
}

const Footer = styled.footer`
  position: relative;
  z-index: 1;
  border-top: 1px solid var(--line);
  background: var(--sunken);
`;

const Wrap = styled.div`
  ${pageColumn};
`;

const Top = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) repeat(3, minmax(0, 1fr));
  gap: ${p(32)};
  padding: ${p(44)} 0 ${p(36)};

  @media (max-width: 900px) {
    grid-template-columns: repeat(3, minmax(0, 1fr));

    > :first-child {
      grid-column: 1 / -1;
    }
  }
  @media (max-width: 560px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: ${p(28)} ${p(16)};
    padding: ${p(32)} 0 ${p(28)};
  }
`;

const Brand = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: ${p(12)};
  max-width: ${p(360)};

  p {
    margin: 0;
    font-size: ${p(14)};
    line-height: ${p(22)};
    color: var(--muted);
  }
`;

const Promises = styled.ul`
  list-style: none;
  margin: ${p(4)} 0 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: ${p(8)};

  li {
    display: inline-flex;
    align-items: center;
    gap: ${p(6)};
    height: ${p(28)};
    padding: 0 ${p(10)};
    border-radius: 999px;
    border: 1px solid var(--line);
    background: var(--glass2);
    font-size: ${p(12)};
    font-weight: 600;
    color: var(--muted);
  }
  svg {
    color: var(--ac);
  }
`;

const Column = styled.nav`
  h2 {
    margin: 0 0 ${p(14)};
    font-size: ${p(12)};
    line-height: ${p(16)};
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--faint);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: ${p(10)};
  }
  a {
    font-size: ${p(14)};
    line-height: ${p(20)};
    color: var(--muted);
    transition: color var(--motion-fast) var(--motion-ease);
  }
  a:hover {
    color: var(--ink);
  }
`;

const Bottom = styled.div`
  display: flex;
  justify-content: space-between;
  gap: ${p(8)} ${p(16)};
  flex-wrap: wrap;
  padding: ${p(18)} 0 ${p(22)};
  border-top: 1px solid var(--line);
  font-size: ${p(13)};
  line-height: ${p(20)};
  color: var(--faint);
`;
