"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Briefcase, MapPin, Users } from "lucide-react";
import styled from "styled-components";
import { CompanyLogo, Glass, Small, Tag } from "@/components/ui/PublicParts";
import { ROUTES } from "@/config/constants";
import { formatCount } from "@/lib/format";
import { hoverLift } from "@/styles/motion";
import { companyLogoUrl } from "../../api/companyApi";
import type { PublicCompany } from "../../types/company.types";
import { p } from "@/styles/scale";

// One company in the public list (/companies). Same card language as the job tiles; the whole card opens the
// company page through the name link's ::after, so there is one link per card for screen readers.

export const companyHref = (id: string) => `${ROUTES.COMPANIES}/${id}`;

export default function CompanyCard({ company }: { company: PublicCompany }) {
  const { responseScore: score } = company;
  const replies = !score.newEmployer && score.replyRatePercent !== null;
  const facts = [
    company.location && { key: "place", icon: <MapPin size={14} aria-hidden />, text: company.location },
    company.size && { key: "size", icon: <Users size={14} aria-hidden />, text: `${company.size} people` },
  ].filter((f): f is { key: string; icon: React.ReactElement; text: string } => !!f);

  return (
    <Shell as={motion.article} whileHover={hoverLift}>
      <Head>
        <CompanyLogo name={company.name} src={companyLogoUrl(company)} />
        <HeadText>
          <Name href={companyHref(company.id)} prefetch={false}>
            {company.name}
          </Name>
          <Small>{company.industry ?? "Company"}</Small>
        </HeadText>
        <Tag $tone="ok" $small>
          ✓ Verified
        </Tag>
      </Head>

      {facts.length > 0 && (
        <Facts>
          {facts.map((f) => (
            <span key={f.key}>
              {f.icon}
              {f.text}
            </span>
          ))}
        </Facts>
      )}

      <Foot>
        <Reply $on={replies}>{replies ? `Replies to ${score.replyRatePercent}% in 4 days` : "New employer"}</Reply>
        <Jobs $on={company.liveJobs > 0}>
          <Briefcase size={14} aria-hidden />
          {company.liveJobs > 0
            ? `${formatCount(company.liveJobs)} open ${company.liveJobs === 1 ? "job" : "jobs"}`
            : "No open jobs"}
        </Jobs>
      </Foot>
    </Shell>
  );
}

const Shell = styled(Glass)`
  position: relative;
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: ${p(12)};
  padding: ${p(20)};
  transition: border-color var(--motion-fast) var(--motion-ease);

  &:hover {
    border-color: var(--line2);
  }
  &:has(a:focus-visible) {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
`;

const Head = styled.div`
  display: flex;
  align-items: flex-start;
  gap: ${p(12)};
`;

const HeadText = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;

  p {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

const Name = styled(Link)`
  color: var(--ink);
  font-size: ${p(16)};
  line-height: ${p(24)};
  font-weight: 600;
  text-decoration: none;
  overflow-wrap: anywhere;
  outline: none;

  &:hover {
    color: var(--av);
  }
  /* Stretched link: the whole card opens the company. */
  &::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
  }
`;

const Facts = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${p(4)} ${p(16)};
  font-size: ${p(13)};
  line-height: ${p(20)};
  color: var(--muted);

  span {
    display: inline-flex;
    align-items: center;
    gap: ${p(6)};
    min-width: 0;
  }
  svg {
    flex: none;
    color: var(--faint);
  }
`;

const Foot = styled.div`
  margin-top: auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: ${p(4)} ${p(8)};
  padding-top: ${p(12)};
  border-top: 1px solid var(--line);
  font-size: ${p(13)};
  line-height: ${p(20)};
`;

const Reply = styled.span<{ $on: boolean }>`
  font-weight: 600;
  color: ${({ $on }) => ($on ? "var(--ac)" : "var(--muted)")};
`;

const Jobs = styled.span<{ $on: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: ${p(6)};
  font-weight: ${({ $on }) => ($on ? 600 : 400)};
  color: ${({ $on }) => ($on ? "var(--ink)" : "var(--faint)")};

  svg {
    color: var(--faint);
  }
`;

/** Placeholder while companies load (same height as a card). */
export const CompanyCardSkeleton = styled(Glass)`
  height: ${p(164)};
  background: linear-gradient(90deg, var(--neut) 25%, var(--glass2) 50%, var(--neut) 75%);
  background-size: 200% 100%;
  animation: ks-shimmer 1.4s ease-in-out infinite;

  @keyframes ks-shimmer {
    to {
      background-position: -200% 0;
    }
  }
`;
