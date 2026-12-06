"use client";

import Link from "next/link";
import { useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion, useTransform } from "motion/react";
import styled, { css } from "styled-components";
import { Clock4, MapPin, ShieldCheck, Timer } from "lucide-react";
import { Chip, CompanyLogo, Glass, Small, Tag, Wrap } from "@/components/ui/PublicParts";
import CountUp from "@/components/ui/CountUp";
import { useViewportProgress } from "@/lib/useViewportProgress";
import { enterRise } from "@/styles/motion";
import type { JobStats } from "../../types/job.types";
import { searchHref, type SearchState } from "../../utils/searchUrl";
import JobSearchBar from "../JobSearchBar";
import { p } from "@/styles/scale";

// Home hero (template 05-job/Main): promise, search, popular searches, a preview of the tracker, and a strip of
// facts. Sized to fit above the fold on a 1280×~650 laptop viewport.

const POPULAR: { label: string; href: string }[] = [
  { label: "Java developer", href: searchHref({ q: "java developer" }) },
  { label: "Data analyst", href: searchHref({ q: "data analyst" }) },
  { label: "Sales executive", href: searchHref({ q: "sales executive" }) },
  { label: "Remote", href: searchHref({ workMode: "REMOTE" }) },
  { label: "Fresher", href: searchHref({ experience: 0 }) },
];

const STEPS = [
  { label: "Applied", date: "17 Nov", state: "done" },
  { label: "Viewed", date: "18 Nov", state: "done" },
  { label: "Shortlisted", date: "19 Nov", state: "now" },
  { label: "Interview", state: "todo" },
  { label: "Decision", state: "todo" },
] as const;

type HomeHeroProps = {
  /** Live facts (GET /jobs/stats); undefined while loading or if it failed. */
  stats?: JobStats;
  /** Fallback for the live-jobs fact: the latest-jobs search total. */
  liveJobs?: number;
};

export default function HomeHero({ stats, liveJobs }: HomeHeroProps) {
  const router = useRouter();
  const search = (next: Partial<SearchState>) => router.push(searchHref(next));

  // Gentle parallax: the preview drifts up a little slower than the page while the hero scrolls away.
  const heroRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  // 0 with the hero's top at the top of the screen, 1 once its bottom has scrolled past it.
  const heroProgress = useViewportProgress(heroRef, (rect) => -rect.top / rect.height);
  const previewY = useTransform(heroProgress, [0, 1], [0, reduce ? 0 : -48]);

  const count = (n?: number) => (n === undefined ? "—" : <CountUp value={n} />);
  const answered = stats?.applicationsAnsweredPercent;
  const facts = [
    { value: count(stats?.liveJobs ?? liveJobs), label: "live jobs right now" },
    { value: count(stats?.verifiedCompanies), label: "verified companies" },
    { value: count(stats?.jobsPostedThisWeek), label: "new jobs this week" },
    // Platform reply rate once there is something to count; until then the promise it is measured against.
    answered === null || answered === undefined
      ? { value: "14 days", label: "longest you'll ever wait" }
      : { value: `${answered}%`, label: "applications answered within 4 days" },
  ];

  return (
    <Hero ref={heroRef} role="region" aria-labelledby="hero-title">
      <Top>
        <Text>
          <Rise $i={0}>
            <Tag $tone="info">
              <ShieldCheck size={13} aria-hidden />
              The no-ghosting job portal for India
            </Tag>
          </Rise>
          <H1 $i={1} id="hero-title">
            Find the right job.
            <br />
            <span>Hear back every time.</span>
          </H1>
          <Lead $i={2}>
            Every application gets an answer within 14 days — or it closes on its own and we tell you. Every company
            shows how fast it really replies.
          </Lead>
          <Rise $i={3}>
            <JobSearchBar onSearch={search} />
          </Rise>
          <Popular $i={4}>
            <Small as="span">Popular:</Small>
            {POPULAR.map((item) => (
              <Chip as={Link} key={item.label} href={item.href}>
                {item.label}
              </Chip>
            ))}
          </Popular>
        </Text>

        <Preview
          style={{ y: previewY }}
          $i={2}
          role="img"
          aria-label="Example: a job card with its reply score, and an application tracker at the Shortlisted step"
        >
          <PreviewCard
            as={motion.div}
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          >
            <Row>
              <CompanyLogo name="TechNova Labs" size={44} />
              <div>
                <PreviewTitle>Java Backend Developer</PreviewTitle>
                <Small as="div">
                  TechNova Labs{" "}
                  <Tag $tone="ok" $small>
                    ✓ Verified
                  </Tag>
                </Small>
              </div>
            </Row>
            <Small as="div" style={{ display: "flex", gap: 16 }}>
              <IconText>
                <MapPin size={14} aria-hidden /> Pune · Hybrid
              </IconText>
              <IconText>
                <Clock4 size={14} aria-hidden /> 2–5 yrs
              </IconText>
            </Small>
            <strong>₹8–14 LPA</strong>
            <ReplyLine>
              <Timer size={14} aria-hidden /> Replies to 86% of applicants within 4 days
            </ReplyLine>
          </PreviewCard>
          <Tracker>
            <Row style={{ justifyContent: "space-between" }}>
              <strong>Your application</strong>
              <Tag $tone="ok">✓ Shortlisted</Tag>
            </Row>
            <Steps>
              {STEPS.map((s, i) => (
                <Step key={s.label} $state={s.state} $last={i === STEPS.length - 1} />
              ))}
            </Steps>
            <StepLabels>
              {STEPS.map((s) => (
                <span key={s.label} data-now={s.state === "now" || undefined}>
                  {s.label}
                  {"date" in s && (
                    <>
                      <br />
                      {s.date}
                    </>
                  )}
                </span>
              ))}
            </StepLabels>
          </Tracker>
        </Preview>
      </Top>

      <Facts $i={5}>
        {facts.map((f) => (
          <div key={f.label}>
            <dt>{f.label}</dt>
            <dd>{f.value}</dd>
          </div>
        ))}
      </Facts>
    </Hero>
  );
}

/* CSS entrance (not Motion's initial="hidden"): the hero is visible in the server HTML before JS loads. */
type Staggered = { $i: number };
const rise = ({ $i }: Staggered) => css`
  ${enterRise};
  animation-delay: ${$i * 70}ms;
`;

const Rise = styled.div<Staggered>`
  ${rise};
`;

const Hero = styled(Wrap)`
  position: relative;
  z-index: 1;
  padding-top: ${p(40)};
  padding-bottom: ${p(48)};
  display: flex;
  flex-direction: column;
  gap: ${p(32)};

  @media (max-width: 767px) {
    padding-top: ${p(28)};
    padding-bottom: ${p(44)};
    gap: ${p(32)};
  }
`;

const Top = styled.div`
  display: flex;
  gap: ${p(48)};
  align-items: center;
  flex-wrap: wrap;
`;

const Text = styled.div`
  flex: 1 1 ${p(520)};
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: ${p(16)};
`;

const H1 = styled.h1<Staggered>`
  ${rise};
  margin: 0;
  font-size: clamp(${p(32)}, 3.4vw, ${p(48)});
  line-height: 1.15;
  font-weight: 700;
  letter-spacing: -0.02em;

  span {
    background: var(--gradient-text);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }
`;

const Lead = styled.p<Staggered>`
  ${rise};
  margin: 0;
  max-width: ${p(520)};
  font-size: ${p(16)};
  line-height: ${p(26)};
  color: var(--muted);
`;

const Popular = styled.div<Staggered>`
  ${rise};
  display: flex;
  gap: ${p(8)};
  flex-wrap: wrap;
  align-items: center;
`;

const Preview = styled(motion.div)<Staggered>`
  ${rise};
  flex: 1 1 ${p(360)};
  min-width: 0;
  max-width: ${p(420)};
  margin-left: auto;
  display: flex;
  flex-direction: column;
  gap: ${p(14)};

  @media (max-width: 1023px) {
    display: none;
  }
`;

const PreviewCard = styled(Glass)`
  padding: ${p(20)};
  display: flex;
  flex-direction: column;
  gap: ${p(10)};
  font-size: ${p(14)};
`;

const Row = styled.div`
  display: flex;
  gap: ${p(12)};
  align-items: center;
`;

const PreviewTitle = styled.div`
  font-size: ${p(15)};
  line-height: ${p(22)};
  font-weight: 600;
`;

const IconText = styled.span`
  display: inline-flex;
  align-items: center;
  gap: ${p(6)};
`;

const ReplyLine = styled.div`
  display: flex;
  align-items: center;
  gap: ${p(8)};
  padding-top: ${p(10)};
  border-top: 1px solid var(--line);
  color: var(--ac);
  font-size: ${p(13)};
  font-weight: 600;
`;

const Tracker = styled(Glass)`
  margin-left: ${p(32)};
  padding: ${p(16)} ${p(18)};
  display: flex;
  flex-direction: column;
  gap: ${p(14)};
  font-size: ${p(14)};
`;

const Steps = styled.div`
  display: flex;
  align-items: center;
`;

const Step = styled.span<{ $state: "done" | "now" | "todo"; $last: boolean }>`
  display: flex;
  align-items: center;
  flex: ${({ $last }) => ($last ? "none" : 1)};

  &::before {
    content: "";
    flex: none;
    width: ${p(12)};
    height: ${p(12)};
    border-radius: 999px;
    background: ${({ $state }) =>
      $state === "todo" ? "transparent" : $state === "now" ? "var(--focus)" : "var(--brand-logo)"};
    border: ${({ $state }) => ($state === "todo" ? "2px solid var(--line2)" : "0")};
    box-shadow: ${({ $state }) => ($state === "now" ? `0 0 0 ${p(4)} var(--neut)` : "none")};
  }
  &::after {
    content: "";
    display: ${({ $last }) => ($last ? "none" : "block")};
    flex: 1;
    height: ${p(3)};
    background: ${({ $state }) => ($state === "done" ? "var(--btn-primary)" : "var(--line)")};
  }
`;

const StepLabels = styled.div`
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  font-size: ${p(11)};
  line-height: ${p(15)};
  color: var(--muted);

  span {
    text-align: center;
  }
  span:first-child {
    text-align: left;
  }
  span:last-child {
    text-align: right;
  }
  span[data-now] {
    color: var(--ac);
    font-weight: 600;
  }
`;

const Facts = styled.dl<Staggered>`
  ${rise};
  margin: 0;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  border: 1px solid var(--line);
  border-radius: ${p(16)};
  background: var(--glass);
  overflow: hidden;

  > div {
    display: flex;
    flex-direction: column-reverse;
    gap: 2px;
    padding: ${p(16)} ${p(20)};
  }
  > div + div {
    border-left: 1px solid var(--line);
  }
  dd {
    margin: 0;
    font-size: ${p(22)};
    line-height: ${p(30)};
    font-weight: 700;
    letter-spacing: -0.01em;
  }
  dt {
    font-size: ${p(13)};
    line-height: ${p(18)};
    color: var(--muted);
  }

  @media (max-width: 767px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));

    > div:nth-child(3) {
      border-left: 0;
    }
    > div:nth-child(n + 3) {
      border-top: 1px solid var(--line);
    }
  }
`;
