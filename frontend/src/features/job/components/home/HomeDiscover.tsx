"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, MapPin } from "lucide-react";
import styled from "styled-components";
import { Cap, Card } from "@/components/ui/PublicParts";
import { ROUTES } from "@/config/constants";
import { CompanyCard, CompanyCardSkeleton, usePublicCompaniesQuery } from "@/features/company";
import { formatCount } from "@/lib/format";
import { fadeRise, stagger } from "@/styles/motion";
import type { JobFacets } from "../../types/job.types";
import { searchHref } from "../../utils/searchUrl";
import { Grid, H2, Section, SectionHead, linkCard, reveal, TileCount } from "./homeParts";
import { p } from "@/styles/scale";

// "Jobs in top cities" (facets: cities with live jobs, biggest first) + "Top companies hiring" (public company
// list, backend order = most open jobs first). A section with nothing to show is left out, never shown empty.

const TOP_CITIES = 8;
const TOP_COMPANIES = 6;

type HomeDiscoverProps = {
  facets?: JobFacets;
  facetsLoading: boolean;
};

export default function HomeDiscover({ facets, facetsLoading }: HomeDiscoverProps) {
  const companies = usePublicCompaniesQuery({ page: 0, size: TOP_COMPANIES });
  const cities = (facets?.cities ?? []).slice(0, TOP_CITIES);
  const hiring = (companies.data?.items ?? []).filter((c) => c.liveJobs > 0);

  return (
    <>
      {(facetsLoading || cities.length > 0) && (
        <Section as={motion.section} {...reveal} variants={stagger(0.03)} aria-labelledby="cities-title">
          <SectionHead>
            <div>
              <Cap>Near you</Cap>
              <H2 id="cities-title">Jobs in top cities</H2>
            </div>
          </SectionHead>
          <Grid $cols={4} aria-busy={facetsLoading}>
            {facetsLoading
              ? Array.from({ length: TOP_CITIES }, (_, i) => <Placeholder key={i} />)
              : cities.map((city) => {
                  // "Pune, Maharashtra" → city in bold, state below.
                  const [name, ...rest] = city.name.split(",");
                  return (
                    <motion.div key={city.id} variants={fadeRise} initial="hidden" animate="show">
                      <CityTile href={searchHref({ cityId: city.id, cityName: city.name })}>
                        <MapPin size={18} aria-hidden className="pin" />
                        <span className="text">
                          <strong>{name}</strong>
                          {rest.length > 0 && <small>{rest.join(",").trim()}</small>}
                        </span>
                        <TileCount>
                          {formatCount(city.count)} {city.count === 1 ? "job" : "jobs"}
                        </TileCount>
                        <ArrowRight size={16} aria-hidden className="go" />
                      </CityTile>
                    </motion.div>
                  );
                })}
          </Grid>
        </Section>
      )}

      {(companies.isLoading || hiring.length > 0) && (
        <Section as={motion.section} {...reveal} variants={stagger(0.05)} aria-labelledby="companies-title">
          <SectionHead>
            <div>
              <Cap>Verified employers</Cap>
              <H2 id="companies-title">Top companies hiring</H2>
            </div>
            <SeeAll href={ROUTES.COMPANIES}>
              See all companies <ArrowRight size={16} aria-hidden />
            </SeeAll>
          </SectionHead>
          <Grid $cols={3} aria-busy={companies.isLoading}>
            {companies.isLoading
              ? Array.from({ length: TOP_COMPANIES }, (_, i) => <CompanyCardSkeleton key={i} />)
              : hiring.map((company) => (
                  <motion.div key={company.id} variants={fadeRise} initial="hidden" animate="show">
                    <CompanyCard company={company} />
                  </motion.div>
                ))}
          </Grid>
        </Section>
      )}
    </>
  );
}

const CityTile = styled(Link)`
  ${linkCard};
  padding: ${p(12)} ${p(14)};

  .pin {
    flex: none;
    color: var(--ac);
  }
  .text {
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  strong,
  small {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  strong {
    font-size: ${p(14)};
    line-height: ${p(20)};
    font-weight: 600;
  }
  small {
    font-size: ${p(12)};
    line-height: ${p(16)};
    color: var(--faint);
  }
`;

/* Same count as the category tiles: takes the free space, the hover arrow sits right after it. */
const SeeAll = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: ${p(6)};
  font-size: ${p(14)};
  font-weight: 600;
`;

const Placeholder = styled(Card)`
  height: ${p(66)};
  background: var(--neut);
`;
