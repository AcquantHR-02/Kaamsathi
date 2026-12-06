"use client";

import styled from "styled-components";
import { formatDate } from "@/lib/format";
import type { PublicCompany } from "../../types/company.types";
import { p } from "@/styles/scale";

// Key–value list about a company (template JobDetail "About {company}" + CompanyProfile). Empty fields are skipped.

/** Shows "acme.in" but links to the full URL; adds https:// when the owner typed a bare domain. */
export function websiteLink(raw: string) {
  const href = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  const label = raw
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/$/, "");
  return { href, label };
}

export default function CompanyFacts({ company, memberSince }: { company: PublicCompany; memberSince?: boolean }) {
  const site = company.website ? websiteLink(company.website) : null;
  const rows: [string, React.ReactNode][] = [
    ["Industry", company.industry],
    ["Company size", company.size],
    ["Head office", company.location],
    [
      "Website",
      site && (
        <a href={site.href} target="_blank" rel="noopener noreferrer nofollow">
          {site.label}
        </a>
      ),
    ],
    ...(memberSince ? ([["On Kaamsathi since", formatDate(company.memberSince)]] as [string, React.ReactNode][]) : []),
  ];

  return (
    <List>
      {rows
        .filter(([, value]) => value)
        .map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
    </List>
  );
}

const List = styled.dl`
  margin: 0;

  > div {
    display: flex;
    justify-content: space-between;
    gap: ${p(16)};
    padding: ${p(10)} 0;
    border-top: 1px solid var(--line);
    font-size: ${p(14)};
    line-height: ${p(20)};
  }
  dt {
    color: var(--muted);
  }
  dd {
    margin: 0;
    font-weight: 600;
    text-align: right;
    overflow-wrap: anywhere;
  }
  a {
    text-decoration: underline;
    text-decoration-color: var(--line2);
    text-underline-offset: ${p(3)};
  }
`;
