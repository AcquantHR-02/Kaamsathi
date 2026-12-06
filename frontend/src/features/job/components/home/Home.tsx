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
import { useJobFacetsQuery, useJobStatsQuery, useSearchJobsQuery } from "../../api/jobApi";
import JobCard, { JobCardSkeleton } from "../JobCard";
import HomeBrowse from "./HomeBrowse";
import HomeDiscover from "./HomeDiscover";
import HomeHero from "./HomeHero";
import HomeInfo from "./HomeInfo";
import { Grid, H2, Section, SectionHead, reveal } from "./homeParts";
import { p } from "@/styles/scale";

// Public Home (template 05-job/Main + 13-mobile/MobileHome), extended with the shortcuts job portals put under
// the search: categories, work types, cities, companies, how it works and FAQ. Real numbers: stats (hero facts)
// and facets (counts on tiles) — one call each, shared by the sections.

const LATEST = 6;

export default function Home() {
  const latest = useSearchJobsQuery({ page: 0, size: LATEST });
  const stats = useJobStatsQuery();
  const facets = useJobFacetsQuery();

  return (
    <Page>
      <ScrollProgress />
      <Glow tone="a" size={520} top={-220} left={-140} />
      <Glow tone="b" size={440} top={80} right={-180} opacity={0.12} />

      <HomeHero stats={stats.data} liveJobs={latest.data?.totalItems} />
      <HomeBrowse facets={facets.data} facetsLoading={facets.isLoading} />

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

      <HomeDiscover facets={facets.data} facetsLoading={facets.isLoading} />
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
