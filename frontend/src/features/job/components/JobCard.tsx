"use client";

import Link from "next/link";
import { motion } from "motion/react";
import styled, { css } from "styled-components";
import { Briefcase, MapPin } from "lucide-react";
import { CompanyLogo, Glass, Small, Tag } from "@/components/ui/PublicParts";
import { companyLogoUrl } from "@/features/company";
import { hoverLift } from "@/styles/motion";
import type { JobSummary } from "../types/job.types";
import {
  formatExperience,
  formatPlace,
  formatPosted,
  formatReply,
  formatSalary,
  isClosingSoon,
} from "../utils/jobFormat";
import { JOB_TYPE_LABEL } from "../utils/jobLabels";
import { p } from "@/styles/scale";

// One public job card. `row` = search results (template JobSearch), `tile` = Home "Latest jobs" (template Main).
// The whole card is clickable through the title link's ::after, so there is one link per card for screen readers.

type JobCardProps = {
  job: JobSummary;
  layout?: "row" | "tile";
  /** Max skills shown (rest = "+N"). */
  maxSkills?: number;
};

export const jobHref = (id: string) => `/jobs/${id}`;

export default function JobCard({ job, layout = "row", maxSkills = 4 }: JobCardProps) {
  const salary = formatSalary(job.salaryMin, job.salaryMax);
  const reply = formatReply(job.employerScore);
  const replies = !job.employerScore.newEmployer && job.employerScore.replyRatePercent !== null;
  const skills = job.skills.slice(0, maxSkills);
  const more = job.skills.length - skills.length;
  const posted = formatPosted(job.createdAt);
  const meta = [formatPlace(job), formatExperience(job.experienceMin, job.experienceMax), JOB_TYPE_LABEL[job.jobType]];

  const title = (
    <Title href={jobHref(job.id)} prefetch={false}>
      {job.title}
    </Title>
  );
  const skillTags = skills.length > 0 && (
    <Skills aria-label="Skills">
      {skills.map((s) => (
        <Tag key={s.id}>{s.name}</Tag>
      ))}
      {more > 0 && <Tag>+{more}</Tag>}
    </Skills>
  );

  if (layout === "tile") {
    return (
      <Shell as={motion.article} whileHover={hoverLift} $layout="tile">
        <Head>
          <CompanyLogo name={job.company.name} src={companyLogoUrl(job.company)} />
          <HeadText>
            {title}
            <Small>{job.company.name}</Small>
          </HeadText>
        </Head>
        <Small>{meta.join(" · ")}</Small>
        <Salary>{salary ?? "Salary not disclosed"}</Salary>
        {skillTags}
        <Foot>
          <Reply $on={replies}>{reply}</Reply>
          <Faint>{posted}</Faint>
        </Foot>
      </Shell>
    );
  }

  return (
    <Shell as={motion.article} whileHover={hoverLift} $layout="row">
      <CompanyLogo name={job.company.name} src={companyLogoUrl(job.company)} />
      <Body>
        <TitleLine>
          {title}
          {isClosingSoon(job.expiresAt) && (
            <Tag $tone="warn" $small>
              ◷ Closing soon
            </Tag>
          )}
        </TitleLine>
        <Meta>
          <span>
            <Briefcase size={14} aria-hidden />
            {job.company.name}
          </span>
          <span>
            <MapPin size={14} aria-hidden />
            {meta[0]}
          </span>
          <span>{meta[1]}</span>
          <span>{meta[2]}</span>
        </Meta>
        {skillTags}
      </Body>
      <Side>
        <Salary>{salary ?? "Not disclosed"}</Salary>
        <Reply $on={replies}>{reply}</Reply>
        <Faint>{posted}</Faint>
      </Side>
    </Shell>
  );
}

const Shell = styled(Glass)<{ $layout: "row" | "tile" }>`
  position: relative;
  display: flex;
  transition: border-color var(--motion-fast) var(--motion-ease);

  &:hover {
    border-color: var(--line2);
  }
  &:has(a:focus-visible) {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }

  ${({ $layout }) =>
    $layout === "row"
      ? css`
          gap: ${p(16)};
          padding: ${p(20)};
          align-items: flex-start;

          @media (max-width: 640px) {
            flex-wrap: wrap;
            padding: ${p(16)};
          }
        `
      : css`
          flex-direction: column;
          gap: ${p(10)};
          padding: ${p(20)};
          height: 100%;
        `}
`;

const Title = styled(Link)`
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
  /* Stretched link: the whole card opens the job. */
  &::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
  }
`;

const Head = styled.div`
  display: flex;
  gap: ${p(12)};
`;

const HeadText = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
`;

const Body = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: ${p(8)};
`;

const TitleLine = styled.div`
  display: flex;
  gap: ${p(8)};
  align-items: center;
  flex-wrap: wrap;
`;

const Meta = styled.div`
  display: flex;
  gap: ${p(4)} ${p(16)};
  flex-wrap: wrap;
  font-size: ${p(13)};
  line-height: ${p(20)};
  color: var(--muted);

  span {
    display: inline-flex;
    align-items: center;
    gap: ${p(6)};
  }
  svg {
    color: var(--faint);
  }
`;

const Skills = styled.div`
  display: flex;
  gap: ${p(6)};
  flex-wrap: wrap;
`;

const Side = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: ${p(8)};
  text-align: right;
  flex: none;

  @media (max-width: 640px) {
    flex-basis: 100%;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    padding-top: ${p(12)};
    border-top: 1px solid var(--line);
    text-align: left;
  }
`;

const Salary = styled.span`
  font-weight: 600;
`;

const Reply = styled.span<{ $on: boolean }>`
  font-size: ${p(13)};
  line-height: ${p(20)};
  font-weight: 600;
  color: ${({ $on }) => ($on ? "var(--ac)" : "var(--muted)")};
`;

const Faint = styled.span`
  font-size: ${p(13)};
  line-height: ${p(20)};
  color: var(--faint);
`;

const Foot = styled.div`
  margin-top: auto;
  display: flex;
  justify-content: space-between;
  gap: ${p(8)};
  padding-top: ${p(12)};
  border-top: 1px solid var(--line);
`;

/** Placeholder while jobs load (same height as a row card). */
export const JobCardSkeleton = styled(Glass)<{ $layout?: "row" | "tile" }>`
  height: ${({ $layout }) => p($layout === "tile" ? 224 : 132)};
  background: linear-gradient(90deg, var(--neut) 25%, var(--glass2) 50%, var(--neut) 75%);
  background-size: 200% 100%;
  animation: ks-shimmer 1.4s ease-in-out infinite;

  @keyframes ks-shimmer {
    to {
      background-position: -200% 0;
    }
  }
`;
