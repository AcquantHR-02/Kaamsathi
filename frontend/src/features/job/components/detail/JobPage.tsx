"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Button, Skeleton, Tooltip } from "antd";
import { ArrowLeft, Bookmark, Briefcase, Building2, SearchX } from "lucide-react";
import styled from "styled-components";
import ErrorState from "@/components/ui/ErrorState";
import Glow from "@/components/ui/Glow";
import { Cap, Card, Chip, CompanyLogo, Glass, Small, Tag, Wrap } from "@/components/ui/PublicParts";
import StateCard from "@/components/ui/StateCard";
import { ROUTES } from "@/config/constants";
import { useAuth } from "@/features/auth";
import { CompanyFacts, ReplyScoreCard, usePublicCompanyQuery, companyLogoUrl } from "@/features/company";
import { formatDate } from "@/lib/format";
import { fadeRise, stagger } from "@/styles/motion";
import { useJobDetailQuery } from "../../api/jobApi";
import type { JobSummary } from "../../types/job.types";
import { formatExperience, formatSalary, isClosingSoon } from "../../utils/jobFormat";
import { JOB_TYPE_LABEL, WORK_MODE_LABEL } from "../../utils/jobLabels";
import { searchHref } from "../../utils/searchUrl";
import JobDescription from "./JobDescription";
import { p } from "@/styles/scale";

// Public job page (template 05-job/JobDetail + 13-mobile/MobileJob). Applying itself arrives with the seeker
// module (Step 5): until then signed-out visitors are sent to sign in and come back here.

const PROMISES = [
  "You'll see when the recruiter opens your application.",
  "Every move — shortlist, interview, decision — shows with its date.",
  "No action in 14 days? It closes and we tell you, so you're never left guessing.",
];

const isNotFound = (error: unknown) => (error as { status?: unknown } | undefined)?.status === 404;

export default function JobPage({ id }: { id: string }) {
  const { data, isLoading, error, refetch } = useJobDetailQuery(id);
  const job = data?.job;
  const company = usePublicCompanyQuery(job?.company.id ?? "", { skip: !job });

  if (error) {
    return (
      <Wrap style={{ paddingTop: 48, paddingBottom: 64 }}>
        {isNotFound(error) ? (
          <StateCard
            role="alert"
            icon={<SearchX size={24} />}
            title="This job isn't open any more"
            action={
              <Link href={ROUTES.JOBS}>
                <Button type="primary">Browse open jobs</Button>
              </Link>
            }
          >
            It may have been filled, closed or reached its end date. Plenty of similar jobs are still open.
          </StateCard>
        ) : (
          <ErrorState error={error} onRetry={refetch} />
        )}
      </Wrap>
    );
  }

  if (isLoading || !data || !job) return <JobPageSkeleton />;

  const salary = formatSalary(job.salaryMin, job.salaryMax);
  const facts: [string, string][] = [
    ["Salary", salary ?? "Not disclosed"],
    ["Location", job.city?.name ?? "Remote (India)"],
    ["Work mode", WORK_MODE_LABEL[job.workMode]],
    ["Experience", formatExperience(job.experienceMin, job.experienceMax, true)],
    ["Job type", JOB_TYPE_LABEL[job.jobType]],
  ];
  const companyHref = `${ROUTES.COMPANIES}/${job.company.id}`;

  return (
    <Page>
      <Glow tone="a" size={520} top={-220} left={-120} opacity={0.16} />
      <Main as={motion.div} variants={stagger(0.06)} initial="hidden" animate="show">
        <motion.div variants={fadeRise}>
          <BackLink />
        </motion.div>

        <Header as={motion.section} variants={fadeRise} aria-labelledby="job-title">
          <Top>
            <CompanyLogo name={job.company.name} src={companyLogoUrl(job.company)} size={56} />
            <TitleBlock>
              <H1 id="job-title">{job.title}</H1>
              <Byline>
                <CompanyLink href={companyHref}>{job.company.name}</CompanyLink>
                <Tag $tone="ok">✓ Verified company</Tag>
                {isClosingSoon(job.expiresAt) && <Tag $tone="warn">◷ Closing soon</Tag>}
                <Small as="span">
                  · Posted {formatDate(job.createdAt)} · Open until {formatDate(job.expiresAt)}
                </Small>
              </Byline>
            </TitleBlock>
            <TopActions>
              <ApplyActions job={job} />
            </TopActions>
          </Top>
          <Facts>
            {facts.map(([label, value]) => (
              <Fact key={label}>
                <Cap>{label}</Cap>
                <b>{value}</b>
              </Fact>
            ))}
          </Facts>
        </Header>

        <Columns>
          <Article as={motion.article} variants={fadeRise}>
            <JobDescription text={data.description} />
            {job.skills.length > 0 && (
              <>
                <h2>Skills</h2>
                <SkillList>
                  {job.skills.map((s) => (
                    <Chip as={Link} key={s.id} href={searchHref({ skillId: s.id, skillName: s.name })}>
                      {s.name}
                    </Chip>
                  ))}
                </SkillList>
              </>
            )}
            <ArticleFoot>
              <Small as="span">
                Category: <Link href={searchHref({ categoryId: job.category.id })}>{job.category.name}</Link>
              </Small>
            </ArticleFoot>
          </Article>

          <Aside as={motion.aside} variants={fadeRise} aria-label="About applying and the company">
            <ReplyScoreCard score={job.employerScore} />

            <SideCard as="section" aria-labelledby="when-apply">
              <H3 id="when-apply">When you apply</H3>
              <Promises>
                {PROMISES.map((p, i) => (
                  <li key={p}>
                    <span aria-hidden>{i + 1}</span>
                    {p}
                  </li>
                ))}
              </Promises>
            </SideCard>

            <SideCard as="section" aria-labelledby="about-company">
              <H3 id="about-company">About {job.company.name}</H3>
              {company.data ? (
                <CompanyFacts company={company.data} />
              ) : company.isError ? null : (
                <Skeleton active title={false} paragraph={{ rows: 4 }} />
              )}
              <MoreLink href={companyHref}>
                <Building2 size={16} aria-hidden />
                See company page
                {company.data && company.data.liveJobs > 1 ? ` · ${company.data.liveJobs} open jobs` : ""}
              </MoreLink>
            </SideCard>
          </Aside>
        </Columns>
      </Main>

      {/* Phones: the action stays in reach while reading (template MobileJob). */}
      <MobileBar>
        <div>
          <b>{salary ?? JOB_TYPE_LABEL[job.jobType]}</b>
          <Small>{job.company.name}</Small>
        </div>
        <ApplyActions job={job} compact />
      </MobileBar>
    </Page>
  );
}

/** "Back to results" returns to the exact search when we came from it; else opens the search. */
function BackLink() {
  const router = useRouter();
  return (
    <Back
      href={ROUTES.JOBS}
      onClick={(e) => {
        const fromSearch = document.referrer.startsWith(`${window.location.origin}${ROUTES.JOBS}`);
        if (fromSearch && window.history.length > 1) {
          e.preventDefault();
          router.back();
        }
      }}
    >
      <ArrowLeft size={16} aria-hidden />
      Back to results
    </Back>
  );
}

/** Save + Apply by who is looking. Signed out → sign in and come back; staff can't apply. */
function ApplyActions({ job, compact }: { job: JobSummary; compact?: boolean }) {
  const { user, isReady } = useAuth();
  const signIn = `${ROUTES.LOGIN}?next=${encodeURIComponent(`/jobs/${job.id}`)}`;

  if (!isReady) return <Actions aria-hidden style={{ minWidth: compact ? 120 : 220 }} />;

  if (!user) {
    return (
      <Actions>
        {!compact && (
          <Link href={signIn}>
            <Button size="large" icon={<Bookmark size={16} />}>
              Save
            </Button>
          </Link>
        )}
        <Link href={signIn}>
          <Button size="large" type="primary">
            Sign in to apply
          </Button>
        </Link>
      </Actions>
    );
  }

  if (user.role !== "SEEKER") {
    return compact ? null : (
      <Actions>
        <Small as="span">
          <Briefcase size={14} aria-hidden style={{ verticalAlign: -2 }} /> Only job seeker accounts can apply.
        </Small>
      </Actions>
    );
  }

  // Seeker apply + save are wired in Step 5 (ApplyFlow, SavedJobs).
  return (
    <Actions>
      <Tooltip title="Applying from Kaamsathi opens very soon">
        <Button size="large" type="primary" disabled>
          Apply now
        </Button>
      </Tooltip>
    </Actions>
  );
}

function JobPageSkeleton() {
  return (
    <Main aria-busy="true" aria-label="Loading job">
      <Skeleton.Button active size="small" style={{ width: 140 }} />
      <Header>
        <Skeleton avatar={{ shape: "square", size: 56 }} active paragraph={{ rows: 1 }} />
        <Facts>
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton.Node key={i} active style={{ width: "100%", height: 64, borderRadius: 12 }} />
          ))}
        </Facts>
      </Header>
      <Columns>
        <Article>
          <Skeleton active paragraph={{ rows: 10 }} />
        </Article>
        <Aside>
          <Skeleton.Node active style={{ width: "100%", height: 180, borderRadius: 16 }} />
        </Aside>
      </Columns>
    </Main>
  );
}

const Page = styled.div`
  position: relative;
  overflow: clip;
`;

const Main = styled(Wrap)`
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: ${p(24)};
  padding-top: ${p(24)};
  padding-bottom: ${p(64)};

  @media (max-width: 767px) {
    gap: ${p(16)};
    padding-top: ${p(16)};
    padding-bottom: ${p(104)};
  }
`;

const Back = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: ${p(6)};
  font-size: ${p(14)};
  font-weight: 600;
  color: var(--muted);

  &:hover {
    color: var(--ink);
  }
`;

const Header = styled(Glass)`
  padding: ${p(32)};
  border-radius: ${p(24)};
  display: flex;
  flex-direction: column;
  gap: ${p(24)};

  @media (max-width: 767px) {
    padding: ${p(20)};
    border-radius: ${p(16)};
    gap: ${p(20)};
  }
`;

const Top = styled.div`
  display: flex;
  gap: ${p(20)};
  align-items: flex-start;
  flex-wrap: wrap;
`;

const TitleBlock = styled.div`
  flex: 1 1 ${p(400)};
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: ${p(6)};

  @media (max-width: 767px) {
    flex-basis: ${p(220)};
  }
`;

const H1 = styled.h1`
  margin: 0;
  font-size: ${p(28)};
  line-height: ${p(36)};
  font-weight: 700;
  letter-spacing: -0.01em;
  overflow-wrap: anywhere;

  @media (max-width: 767px) {
    font-size: ${p(22)};
    line-height: ${p(30)};
  }
`;

const Byline = styled.div`
  display: flex;
  gap: ${p(8)};
  align-items: center;
  flex-wrap: wrap;
  color: var(--muted);
`;

const CompanyLink = styled(Link)`
  font-weight: 600;
`;

const Actions = styled.div`
  display: flex;
  gap: ${p(8)};
  align-items: center;
  flex-wrap: wrap;
`;

/** Phones use the bottom bar instead. */
const TopActions = styled.div`
  @media (max-width: 767px) {
    display: none;
  }
`;

const Facts = styled.div`
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: ${p(12)};

  @media (max-width: 1023px) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  @media (max-width: 560px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

const Fact = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${p(4)};
  padding: ${p(12)} ${p(14)};
  border-radius: ${p(12)};
  background: var(--sunken);
  border: 1px solid var(--line);
  min-width: 0;

  b {
    font-weight: 600;
    overflow-wrap: anywhere;
  }
`;

const Columns = styled.div`
  display: flex;
  gap: ${p(24)};
  flex-wrap: wrap;
  align-items: flex-start;
`;

const Article = styled(Card)`
  flex: 999 1 ${p(560)};
  min-width: 0;
  padding: ${p(32)};

  h2 {
    margin: ${p(28)} 0 ${p(10)};
    font-size: ${p(18)};
    line-height: ${p(26)};
    font-weight: 600;
  }
  h2:first-child {
    margin-top: 0;
  }
  p,
  li {
    color: var(--muted);
    font-size: ${p(15)};
    line-height: ${p(26)};
  }
  p {
    margin: 0 0 ${p(12)};
  }
  ul {
    margin: 0 0 ${p(12)};
    padding-left: ${p(20)};
  }
  li + li {
    margin-top: ${p(6)};
  }

  @media (max-width: 767px) {
    padding: ${p(20)};
  }
`;

const SkillList = styled.div`
  display: flex;
  gap: ${p(8)};
  flex-wrap: wrap;
`;

const ArticleFoot = styled.div`
  margin-top: ${p(32)};
  padding-top: ${p(20)};
  border-top: 1px solid var(--line);

  a {
    text-decoration: underline;
    text-decoration-color: var(--line2);
    text-underline-offset: ${p(3)};
  }
`;

const Aside = styled.div`
  flex: 1 1 ${p(360)};
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: ${p(24)};

  @media (max-width: 767px) {
    gap: ${p(16)};
  }
`;

const SideCard = styled(Card)`
  padding: ${p(24)};
  display: flex;
  flex-direction: column;
  gap: ${p(12)};
`;

const H3 = styled.h3`
  margin: 0;
  font-size: ${p(16)};
  line-height: ${p(24)};
  font-weight: 600;
`;

const Promises = styled.ol`
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: ${p(12)};
  font-size: ${p(14)};
  line-height: ${p(20)};

  li {
    display: flex;
    gap: ${p(10)};
  }
  span {
    flex: none;
    width: ${p(20)};
    color: var(--ac);
    font-weight: 700;
  }
`;

const MoreLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: ${p(8)};
  margin-top: ${p(4)};
  font-size: ${p(14)};
  font-weight: 600;
`;

const MobileBar = styled.div`
  display: none;

  @media (max-width: 767px) {
    position: fixed;
    inset: auto 0 0;
    z-index: 20;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: ${p(12)};
    padding: ${p(12)} ${p(16)} calc(${p(12)} + env(safe-area-inset-bottom));
    background: var(--surface);
    border-top: 1px solid var(--line);
    box-shadow: var(--shadow);

    > div:first-child {
      min-width: 0;
      display: flex;
      flex-direction: column;
    }
    p {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }
`;
