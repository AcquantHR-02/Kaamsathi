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
import { fadeRise, stagger } from "@/styles/motion";
import { searchHref, type SearchState } from "../../utils/searchUrl";
import { Grid, H2, H3, IconTile, Section, SectionHead, reveal } from "./homeParts";
import { p } from "@/styles/scale";

// "Browse by category" (admin-managed list) + "Work your way" quick filters — the shortcuts job portals put
// right under the search. Counts per category need a backend facet (BACKEND_REQUESTS #27).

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

const WAYS: { icon: LucideIcon; title: string; text: string; query: Partial<SearchState> }[] = [
  { icon: HomeIcon, title: "Remote", text: "Work from anywhere in India", query: { workMode: "REMOTE" } },
  { icon: Sprout, title: "Fresher-friendly", text: "Roles open to 0 years", query: { experience: 0 } },
  { icon: GraduationCap, title: "Internships", text: "Learn on the job", query: { jobType: "INTERNSHIP" } },
  { icon: Timer, title: "Part-time", text: "Fit work around life", query: { jobType: "PART_TIME" } },
  { icon: FileSignature, title: "Contract", text: "Project-based roles", query: { jobType: "CONTRACT" } },
  { icon: IndianRupee, title: "₹10 LPA and above", text: "Higher-paying roles", query: { salaryLpa: 10 } },
];

export default function HomeBrowse() {
  const { data: categories, isLoading } = useMasterItemsQuery({ kind: "categories" });
  const shown = (categories ?? []).slice(0, MAX_CATEGORIES);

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
          {WAYS.map(({ icon: Icon, title, text, query }) => (
            <motion.div key={title} variants={fadeRise}>
              <WayCard href={searchHref(query)}>
                <IconTile $size={44} aria-hidden>
                  <Icon size={20} />
                </IconTile>
                <div>
                  <H3 as="span">{title}</H3>
                  <Small>{text}</Small>
                </div>
                <ArrowRight size={18} aria-hidden className="go" />
              </WayCard>
            </motion.div>
          ))}
        </Grid>
      </Section>
    </>
  );
}

const linkCard = `
  display: flex;
  align-items: center;
  gap: ${p(12)};
  height: 100%;
  color: var(--ink);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: ${p(14)};
  transition:
    border-color var(--motion-fast) var(--motion-ease),
    transform var(--motion-fast) var(--motion-ease),
    box-shadow var(--motion-fast) var(--motion-ease);

  .go {
    margin-left: auto;
    flex: none;
    color: var(--faint);
    opacity: 0;
    transform: translateX(-4px);
    transition:
      opacity var(--motion-fast) var(--motion-ease),
      transform var(--motion-fast) var(--motion-ease);
  }
  &:hover {
    border-color: var(--line2);
    transform: translateY(-2px);
    box-shadow: var(--shadow);
  }
  &:hover .go,
  &:focus-visible .go {
    opacity: 1;
    transform: none;
  }
`;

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

const Placeholder = styled(Card)`
  height: ${p(66)};
  background: var(--neut);
`;
