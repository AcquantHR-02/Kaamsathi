"use client";

import Link from "next/link";
import { motion } from "motion/react";
import styled from "styled-components";
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Code2,
  GraduationCap,
  Headphones,
  Home as HomeIcon,
  IndianRupee,
  Megaphone,
  Palette,
  Settings2,
  Sprout,
  Stethoscope,
  Timer,
  TrendingUp,
  Truck,
  Users,
  FileSignature,
  type LucideIcon,
} from "lucide-react";
import { Cap, Card, Small } from "@/components/ui/PublicParts";
import { useMasterItemsQuery } from "@/features/masterdata";
import { formatCount } from "@/lib/format";
import { fadeRise, stagger } from "@/styles/motion";
import type { JobFacets } from "../../types/job.types";
import { searchHref, type SearchState } from "../../utils/searchUrl";
import { Grid, H2, H3, IconTile, Section, SectionHead, linkCard, reveal, TileCount } from "./homeParts";
import { p } from "@/styles/scale";

// "Browse by category" + "Work your way" quick filters — the shortcuts job portals put right under the search.
// With facets (GET /jobs/facets): only categories that have live jobs, biggest first, with counts. Without
// (loading failed): the admin-managed category list, no counts.

const MAX_CATEGORIES = 12;

/** Category icon by keyword; the list is admin-managed, so unknown names get the briefcase. */
const ICONS: [RegExp, LucideIcon][] = [
  [/software|develop|engineer|it\b|tech/i, Code2],
  [/data|analy/i, BarChart3],
  [/sales|business/i, TrendingUp],
  [/design|creative/i, Palette],
  [/market/i, Megaphone],
  [/financ|account|bank/i, IndianRupee],
  [/operation|admin/i, Settings2],
  [/hr|human|recruit/i, Users],
  [/support|customer|service/i, Headphones],
  [/health|medic|nurs|pharma/i, Stethoscope],
  [/logistic|delivery|driver|supply/i, Truck],
  [/teach|educat|train/i, GraduationCap],
];
const iconFor = (name: string) => ICONS.find(([re]) => re.test(name))?.[1] ?? Briefcase;

type Way = {
  icon: LucideIcon;
  title: string;
  text: string;
  query: Partial<SearchState>;
  /** Live-job count from the facets, where the backend counts this filter. */
  count?: (f: JobFacets) => number | undefined;
};

const WAYS: Way[] = [
  {
    icon: HomeIcon,
    title: "Remote",
    text: "Work from anywhere in India",
    query: { workMode: "REMOTE" },
    count: (f) => f.workModes.REMOTE,
  },
  { icon: Sprout, title: "Fresher-friendly", text: "Roles open to 0 years", query: { experience: 0 } },
  {
    icon: GraduationCap,
    title: "Internships",
    text: "Learn on the job",
    query: { jobType: "INTERNSHIP" },
    count: (f) => f.jobTypes.INTERNSHIP,
  },
  {
    icon: Timer,
    title: "Part-time",
    text: "Fit work around life",
    query: { jobType: "PART_TIME" },
    count: (f) => f.jobTypes.PART_TIME,
  },
  {
    icon: FileSignature,
    title: "Contract",
    text: "Project-based roles",
    query: { jobType: "CONTRACT" },
    count: (f) => f.jobTypes.CONTRACT,
  },
  { icon: IndianRupee, title: "₹10 LPA and above", text: "Higher-paying roles", query: { salaryLpa: 10 } },
];

const jobsLabel = (n: number) => `${formatCount(n)} ${n === 1 ? "job" : "jobs"}`;

type HomeBrowseProps = {
  facets?: JobFacets;
  /** Facets still loading: wait before falling back to the plain list (no flash of the wrong tiles). */
  facetsLoading: boolean;
};

export default function HomeBrowse({ facets, facetsLoading }: HomeBrowseProps) {
  const fallback = useMasterItemsQuery({ kind: "categories" }, { skip: facetsLoading || !!facets });
  const isLoading = facetsLoading || fallback.isLoading;
  const shown: { id: string; name: string; count?: number }[] = (facets?.categories ?? fallback.data ?? []).slice(
    0,
    MAX_CATEGORIES,
  );

  return (
    <>
      {(isLoading || shown.length > 0) && (
        <Section as={motion.section} {...reveal} variants={stagger(0.03)} aria-labelledby="cat-title">
          <SectionHead>
            <div>
              <Cap>Explore</Cap>
              <H2 id="cat-title">Browse by category</H2>
            </div>
          </SectionHead>
          <Grid $cols={4} aria-busy={isLoading}>
            {isLoading
              ? Array.from({ length: 8 }, (_, i) => <Placeholder key={i} />)
              : shown.map((c) => {
                  const Icon = iconFor(c.name);
                  return (
                    <motion.div key={c.id} variants={fadeRise} initial="hidden" animate="show">
                      <Tile href={searchHref({ categoryId: c.id })}>
                        <IconTile aria-hidden>
                          <Icon size={18} />
                        </IconTile>
                        <span>{c.name}</span>
                        {c.count !== undefined && <TileCount>{jobsLabel(c.count)}</TileCount>}
                        <ArrowRight size={16} aria-hidden className="go" />
                      </Tile>
                    </motion.div>
                  );
                })}
          </Grid>
        </Section>
      )}

      <Section as={motion.section} {...reveal} variants={stagger(0.04)} aria-labelledby="ways-title">
        <SectionHead>
          <div>
            <Cap>Your terms</Cap>
            <H2 id="ways-title">Work your way</H2>
          </div>
        </SectionHead>
        <Grid $cols={3}>
          {WAYS.map(({ icon: Icon, title, text, query, count }) => {
            const n = facets && count?.(facets);
            return (
              <motion.div key={title} variants={fadeRise}>
                <WayCard href={searchHref(query)}>
                  <IconTile $size={44} aria-hidden>
                    <Icon size={20} />
                  </IconTile>
                  <div>
                    <H3 as="span">{title}</H3>
                    <Small>{text}</Small>
                  </div>
                  {n !== undefined && <TileCount>{jobsLabel(n)}</TileCount>}
                  <ArrowRight size={18} aria-hidden className="go" />
                </WayCard>
              </motion.div>
            );
          })}
        </Grid>
      </Section>
    </>
  );
}

const Tile = styled(Link)`
  ${linkCard};
  padding: ${p(12)} ${p(14)};
  font-size: ${p(14)};
  font-weight: 600;

  > span:not([aria-hidden]) {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

const WayCard = styled(Link)`
  ${linkCard};
  padding: ${p(16)};

  > div {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
`;

/* Live-job count before the hover arrow; it takes the free space so the arrow sits right after it. */
const Placeholder = styled(Card)`
  height: ${p(66)};
  background: var(--neut);
`;
