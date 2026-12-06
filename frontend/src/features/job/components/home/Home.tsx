"use client";

import Link from "next/link";
import { motion } from "motion/react";
import styled from "styled-components";
import { ArrowRight } from "lucide-react";
import Glow from "@/components/ui/Glow";
import ScrollProgress from "@/components/ui/ScrollProgress";
import { Cap, Card } from "@/components/ui/PublicParts";
import { ROUTES } from "@/config/constants";
import { fadeRise, stagger } from "@/styles/motion";
import { useSearchJobsQuery } from "../../api/jobApi";
import JobCard, { JobCardSkeleton } from "../JobCard";
import HomeBrowse from "./HomeBrowse";
import HomeHero from "./HomeHero";
import HomeInfo from "./HomeInfo";
import { Grid, H2, Section, SectionHead, reveal } from "./homeParts";
import { p } from "@/styles/scale";

// Public Home (template 05-job/Main + 13-mobile/MobileHome), extended with the shortcuts job portals put under
// the search: categories, work types, how it works and FAQ. One search call feeds both the "live jobs" fact
// (totalItems) and the latest-jobs grid.

const LATEST = 6;

export default function Home() {
  const latest = useSearchJobsQuery({ page: 0, size: LATEST });

  return (
    <Page>
      <ScrollProgress />
      <Glow tone="a" size={520} top={-220} left={-140} />
      <Glow tone="b" size={440} top={80} right={-180} opacity={0.12} />

      <HomeHero liveJobs={latest.data?.totalItems} />
      <HomeBrowse />

      <Section as={motion.section} {...reveal} variants={stagger(0.05)} aria-labelledby="latest-title">
        <SectionHead>
          <div>
            <Cap>Fresh this week</Cap>
            <H2 id="latest-title">Latest jobs</H2>
          </div>
          <SeeAll href={ROUTES.JOBS}>
            See all jobs <ArrowRight size={16} aria-hidden />
          </SeeAll>
        </SectionHead>
        {latest.isLoading ? (
          <Grid $cols={3} aria-busy="true" aria-label="Loading latest jobs">
            {Array.from({ length: LATEST }, (_, i) => (
              <JobCardSkeleton key={i} $layout="tile" />
            ))}
          </Grid>
        ) : latest.data?.items.length ? (
          <Grid $cols={3}>
            {latest.data.items.map((job) => (
              <motion.div key={job.id} variants={fadeRise} initial="hidden" animate="show">
                <JobCard job={job} layout="tile" maxSkills={3} />
              </motion.div>
            ))}
          </Grid>
        ) : (
          <Quiet>
            {latest.isError
              ? "We couldn't load the latest jobs right now. Try the search instead."
              : "New jobs are on their way. Check back soon."}
          </Quiet>
        )}
      </Section>

      <HomeInfo />
    </Page>
  );
}

const Page = styled.div`
  position: relative;
  overflow: clip;
`;

const SeeAll = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: ${p(6)};
  font-size: ${p(14)};
  font-weight: 600;
`;

const Quiet = styled(Card)`
  padding: ${p(32)};
  text-align: center;
  color: var(--muted);
`;
