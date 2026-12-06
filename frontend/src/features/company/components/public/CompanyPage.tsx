"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Button, Skeleton } from "antd";
import { Building2 } from "lucide-react";
import styled from "styled-components";
import ErrorState from "@/components/ui/ErrorState";
import Glow from "@/components/ui/Glow";
import { Cap, Card, CompanyLogo, Glass, Small, Tag, Wrap } from "@/components/ui/PublicParts";
import StateCard from "@/components/ui/StateCard";
import { ROUTES } from "@/config/constants";
import { formatCount } from "@/lib/format";
import { fadeRise, stagger } from "@/styles/motion";
import { companyLogoUrl, usePublicCompanyQuery } from "../../api/companyApi";
import CompanyFacts, { websiteLink } from "./CompanyFacts";
import { p } from "@/styles/scale";

// Public company page (template 03-company/CompanyProfile). Only VERIFIED companies exist publicly (else 404).
// The open-jobs list comes in as `jobs` (job feature's CompanyJobs, wired by the route) so the two features
// never import each other.

const isNotFound = (error: unknown) => (error as { status?: unknown } | undefined)?.status === 404;

type CompanyPageProps = {
  id: string;
  /** This company's live jobs list. */
  jobs: React.ReactNode;
};

export default function CompanyPage({ id, jobs }: CompanyPageProps) {
  const { data: company, isLoading, error, refetch } = usePublicCompanyQuery(id);

  if (error) {
    return (
      <Wrap style={{ paddingTop: 48, paddingBottom: 64 }}>
        {isNotFound(error) ? (
          <StateCard
            role="alert"
            icon={<Building2 size={24} />}
            title="This company page isn't available"
            action={
              <Link href={ROUTES.JOBS}>
                <Button type="primary">Browse jobs</Button>
              </Link>
            }
          >
            The link may be wrong, or the company isn&apos;t verified on Kaamsathi right now.
          </StateCard>
        ) : (
          <ErrorState error={error} onRetry={refetch} />
        )}
      </Wrap>
    );
  }

  if (isLoading || !company) {
    return (
      <Main aria-busy="true" aria-label="Loading company">
        <Hero>
          <Skeleton avatar={{ shape: "square", size: 88 }} active paragraph={{ rows: 1 }} />
        </Hero>
      </Main>
    );
  }

  const score = company.responseScore;
  const pct = score.newEmployer ? null : score.replyRatePercent;
  const site = company.website ? websiteLink(company.website) : null;
  const summary = [company.industry, company.size && `${company.size} people`, company.location].filter(Boolean);

  return (
    <Page>
      <Glow tone="a" size={520} top={-220} left={-120} opacity={0.16} />
      <Glow tone="b" size={420} top={40} right={-180} opacity={0.12} />
      <Main as={motion.div} variants={stagger(0.06)} initial="hidden" animate="show">
        <Hero as={motion.section} variants={fadeRise} aria-labelledby="company-name">
          <CompanyLogo name={company.name} src={companyLogoUrl(company)} size={88} />
          <Intro>
            <NameLine>
              <H1 id="company-name">{company.name}</H1>
              <Tag $tone="ok">✓ Verified company</Tag>
            </NameLine>
            <Muted>
              {summary.join(" · ")}
              {site && (
                <>
                  {summary.length > 0 && " · "}
                  <a href={site.href} target="_blank" rel="noopener noreferrer nofollow">
                    {site.label}
                  </a>
                </>
              )}
            </Muted>
          </Intro>
          <Score>
            {pct === null ? (
              <>
                <Big $muted>New</Big>
                <b>employer</b>
                <Small as="span">No reply score yet</Small>
              </>
            ) : (
              <>
                <Big>{pct}%</Big>
                <b>replied within 4 days</b>
                <Small as="span">{formatCount(score.basedOnApplications)} applications · last 90 days</Small>
              </>
            )}
          </Score>
        </Hero>

        <Columns>
          <JobsCard as={motion.section} variants={fadeRise} aria-labelledby="open-jobs">
            <H2 id="open-jobs">
              Open jobs <span>· {formatCount(company.liveJobs)}</span>
            </H2>
            {jobs}
          </JobsCard>

          <Aside as={motion.aside} variants={fadeRise} aria-label="Company details">
            <Card style={{ padding: 24 }}>
              <H2 as="h2" $small>
                Company details
              </H2>
              <CompanyFacts company={company} memberSince />
            </Card>
            <Glass style={{ padding: 24, display: "flex", flexDirection: "column", gap: 10 }}>
              <Cap>About the reply score</Cap>
              <Small>
                A reply means the recruiter moved or rejected an application. Just opening it doesn&apos;t count.
                Applications that closed after 14 days of silence count as “no reply”.
              </Small>
            </Glass>
          </Aside>
        </Columns>
      </Main>
    </Page>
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
  padding-top: ${p(40)};
  padding-bottom: ${p(64)};

  @media (max-width: 767px) {
    gap: ${p(16)};
    padding-top: ${p(16)};
  }
`;

const Hero = styled(Glass)`
  border-radius: ${p(24)};
  padding: ${p(32)};
  display: flex;
  gap: ${p(24)};
  align-items: center;
  flex-wrap: wrap;

  @media (max-width: 767px) {
    padding: ${p(20)};
    gap: ${p(16)};
    border-radius: ${p(16)};
  }
`;

const Intro = styled.div`
  flex: 1 1 ${p(420)};
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: ${p(8)};

  @media (max-width: 767px) {
    flex-basis: ${p(200)};
  }
`;

const NameLine = styled.div`
  display: flex;
  gap: ${p(10)};
  align-items: center;
  flex-wrap: wrap;
`;

const H1 = styled.h1`
  margin: 0;
  font-size: ${p(32)};
  line-height: ${p(40)};
  font-weight: 700;
  letter-spacing: -0.02em;
  overflow-wrap: anywhere;

  @media (max-width: 767px) {
    font-size: ${p(24)};
    line-height: ${p(32)};
  }
`;

const Muted = styled.p`
  margin: 0;
  color: var(--muted);

  a {
    text-decoration: underline;
    text-decoration-color: var(--line2);
    text-underline-offset: ${p(3)};
  }
`;

const Score = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  text-align: right;

  b {
    font-size: ${p(14)};
  }

  @media (max-width: 767px) {
    flex-basis: 100%;
    align-items: flex-start;
    text-align: left;
    padding-top: ${p(16)};
    border-top: 1px solid var(--line);
  }
`;

const Big = styled.span<{ $muted?: boolean }>`
  font-size: ${p(40)};
  line-height: ${p(48)};
  font-weight: 700;
  letter-spacing: -0.02em;
  color: ${({ $muted }) => ($muted ? "var(--muted)" : "var(--ac)")};
`;

const Columns = styled.div`
  display: flex;
  gap: ${p(24)};
  flex-wrap: wrap;
  align-items: flex-start;
`;

const JobsCard = styled(Card)`
  flex: 999 1 ${p(560)};
  min-width: 0;
  padding: ${p(20)};
  display: flex;
  flex-direction: column;
  gap: ${p(16)};
`;

const H2 = styled.h2<{ $small?: boolean }>`
  margin: 0 0 ${({ $small }) => p($small ? 12 : 0)};
  font-size: ${({ $small }) => p($small ? 16 : 20)};
  line-height: ${({ $small }) => p($small ? 24 : 28)};
  font-weight: 600;

  span {
    color: var(--faint);
    font-weight: 500;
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
