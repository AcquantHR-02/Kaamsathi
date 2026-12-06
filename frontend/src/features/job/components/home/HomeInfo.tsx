"use client";

import Link from "next/link";
import { useRef } from "react";
import { motion, motionValue, type MotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import styled from "styled-components";
import { Button } from "antd";
import { BellRing, Check, ChevronDown, Eye, Search, Send, Timer, UserRoundPlus } from "lucide-react";
import { Cap, Card, Glass, Small } from "@/components/ui/PublicParts";
import { ROUTES } from "@/config/constants";
import { useViewportProgress } from "@/lib/useViewportProgress";
import { fadeRise, stagger } from "@/styles/motion";
import { Grid, H2, H3, IconTile, Section, SectionHead, reveal } from "./homeParts";
import { p } from "@/styles/scale";

// The explaining half of Home: how it works, why Kaamsathi (template), employer pitch (template), FAQ.
// Every promise here matches a backend rule (14-day auto-close, day-10 nudge, 4-day / 90-day reply score,
// admin verification, 5 free posts, 60-day expiry). Change the copy only together with those rules.

const STEPS = [
  {
    icon: UserRoundPlus,
    title: "Create your profile",
    text: "Add your skills, experience and resume once. It takes about five minutes.",
  },
  {
    icon: Search,
    title: "Find jobs that reply",
    text: "Search by skill, city or salary. Every job shows how fast its company answers.",
  },
  {
    icon: Send,
    title: "Apply and track",
    text: "Apply with your profile and follow every step, with dates, until the decision.",
  },
];

const WHY = [
  {
    icon: Eye,
    title: "See every step, with dates",
    text: "Applied, Viewed, Shortlisted, Interview, Decision. You see the moment a recruiter opens your application.",
  },
  {
    icon: BellRing,
    title: "Never left waiting",
    text: "No reply in 14 days? Your application closes politely and you can move on. Recruiters get a nudge on day 10.",
  },
  {
    icon: Timer,
    title: "Know who really replies",
    text: "Each company shows the share of applicants it answered within 4 days over the last 90 days — with the count behind it.",
  },
];

const EMPLOYER_TICKS = [
  "Verified company badge on every job",
  "Team of recruiters sharing one company account",
  "Pipeline with notes, ratings and a full history",
  "Reminders before jobs expire after 60 days",
];

const FAQ = [
  {
    q: "What does “no ghosting” mean here?",
    a: "Every application gets an answer. If a company doesn't move your application within 14 days, it closes on its own and we tell you — you're never left guessing.",
  },
  {
    q: "How is the reply score worked out?",
    a: "It's the share of applicants a company answered within 4 days, over the last 90 days. A reply means the recruiter moved or rejected the application; just opening it doesn't count. Companies with fewer than 10 applications show “New employer”.",
  },
  {
    q: "Do I need an account to search?",
    a: "No. Anyone can search jobs and see company pages. You need a free job seeker account to apply and track your applications.",
  },
  {
    q: "Are the companies real?",
    a: "Every company is checked by our team before it can post a job, and its jobs carry the Verified badge.",
  },
  {
    q: "I'm hiring. How do I start?",
    a: "Register your company. Once our team verifies it, you can post jobs — the first 5 are free — and invite your recruiters.",
  },
];

/* Line follows the scroll and is full by the time the track reaches the middle of the screen (it used to need
   the whole section scrolled past, so it often sat half-way). Each dot fills as the line reaches it; scrolling
   back reverses both. Reduced motion: the line is simply full. */
/** Reduced motion: every dot already filled. */
const FULL = motionValue(1);

const dotAt = (i: number) => i / (STEPS.length - 1);

function TrackDot({ i, progress }: { i: number; progress: MotionValue<number> }) {
  const at = dotAt(i);
  // The line starts at the first dot, so that one is simply filled. The others fill (and pop) in a short
  // window just as the line arrives.
  const fill = useTransform(progress, [at - 0.06, at], at === 0 ? [1, 1] : [0, 1]);
  const scale = useTransform(progress, [at - 0.06, at, at + 0.08], at === 0 ? [1, 1, 1] : [1, 1.4, 1]);
  return (
    <Dot style={{ left: `${at * 100}%`, scale }}>
      <motion.b style={{ opacity: fill }} />
    </Dot>
  );
}

/** The three steps with a line above them that fills, dot by dot, as the section scrolls in. */
function StepsWithTrack() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  // 0 when the track's top is at 90% of the screen height, 1 when it reaches 45%.
  const raw = useViewportProgress(ref, (rect, h) => (0.9 * h - rect.top) / (0.45 * h));
  const smooth = useSpring(raw, { stiffness: 180, damping: 32, restDelta: 0.001 });
  const progress = reduce ? raw : smooth;

  return (
    <div ref={ref}>
      <Track aria-hidden>
        <motion.span style={{ scaleX: reduce ? 1 : progress }} />
        {STEPS.map((s, i) => (
          <TrackDot key={s.title} i={i} progress={reduce ? FULL : progress} />
        ))}
      </Track>
      <Steps>
        {STEPS.map(({ icon: Icon, title, text }, i) => (
          <StepCard as={motion.li} key={title} variants={fadeRise}>
            <StepNo aria-hidden>{i + 1}</StepNo>
            <IconTile aria-hidden>
              <Icon size={18} />
            </IconTile>
            <H3>{title}</H3>
            <Small>{text}</Small>
          </StepCard>
        ))}
      </Steps>
    </div>
  );
}

export default function HomeInfo() {
  return (
    <>
      <Section as={motion.section} {...reveal} variants={stagger(0.08)} id="how" aria-labelledby="how-title">
        <SectionHead>
          <div>
            <Cap>How it works</Cap>
            <H2 id="how-title">From search to answer in three steps</H2>
          </div>
        </SectionHead>
        <StepsWithTrack />
      </Section>

      <Section as={motion.section} {...reveal} variants={stagger(0.08)} aria-labelledby="why-title">
        <SectionHead>
          <div>
            <Cap>Why Kaamsathi</Cap>
            <H2 id="why-title">You&apos;ll always know where you stand</H2>
          </div>
        </SectionHead>
        <Grid $cols={3}>
          {WHY.map(({ icon: Icon, title, text }) => (
            <WhyCard as={motion.div} key={title} variants={fadeRise}>
              <IconTile aria-hidden>
                <Icon size={18} />
              </IconTile>
              <H3>{title}</H3>
              <Small>{text}</Small>
            </WhyCard>
          ))}
        </Grid>
      </Section>

      <Section as={motion.section} {...reveal} variants={fadeRise} id="employers" aria-labelledby="employers-title">
        <Employers>
          <EmployerText>
            <Cap>For employers</Cap>
            <H2 id="employers-title">Hiring? Your first 5 job posts are free.</H2>
            <p>
              Register your company, get verified by our team, invite your recruiters and move candidates through a
              simple pipeline. A fast reply score brings you more applicants.
            </p>
            <Actions>
              <Link href={ROUTES.REGISTER_COMPANY}>
                <Button type="primary" size="large">
                  Register your company
                </Button>
              </Link>
              <Link href={ROUTES.LOGIN}>
                <Button type="text" size="large">
                  Employer sign in
                </Button>
              </Link>
            </Actions>
          </EmployerText>
          <Ticks>
            {EMPLOYER_TICKS.map((t) => (
              <li key={t}>
                <Check size={18} aria-hidden />
                {t}
              </li>
            ))}
          </Ticks>
        </Employers>
      </Section>

      <Section as={motion.section} {...reveal} variants={fadeRise} id="faq" aria-labelledby="faq-title">
        <FaqLayout>
          <div>
            <Cap>Questions</Cap>
            <H2 id="faq-title">Good to know</H2>
            <Small style={{ marginTop: 8 }}>The short answers to what people ask us most.</Small>
          </div>
          <FaqList>
            {FAQ.map(({ q, a }) => (
              <details key={q}>
                <summary>
                  {q}
                  <ChevronDown size={18} aria-hidden />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </FaqList>
        </FaqLayout>
      </Section>
    </>
  );
}

/* Line sits over the card centres: columns are equal, so dots go at 1/6, 3/6, 5/6 of the width. */
const Track = styled.div`
  position: relative;
  height: ${p(10)};
  margin: 0 calc(100% / 6) ${p(14)};
  border-radius: 999px;

  &::before,
  > span {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    top: 50%;
    height: 2px;
    margin-top: -1px;
    border-radius: 999px;
  }
  &::before {
    background: var(--line);
  }
  > span {
    display: block;
    background: var(--btn-primary);
    transform-origin: left;
  }

  @media (max-width: 767px) {
    display: none;
  }
`;

const Dot = styled(motion.i)`
  position: absolute;
  top: 50%;
  width: ${p(10)};
  height: ${p(10)};
  margin: ${p(-5)} 0 0 ${p(-5)};
  border-radius: 999px;
  background: var(--surface);
  border: 2px solid var(--av);

  b {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: var(--av);
  }
`;

const Steps = styled.ol`
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: ${p(16)};
  counter-reset: none;

  @media (max-width: 767px) {
    grid-template-columns: minmax(0, 1fr);
    gap: ${p(12)};
  }
`;

const StepCard = styled(Glass)`
  position: relative;
  padding: ${p(20)};
  display: flex;
  flex-direction: column;
  gap: ${p(10)};
  overflow: hidden;
`;

const StepNo = styled.span`
  position: absolute;
  top: ${p(8)};
  right: ${p(16)};
  font-size: ${p(56)};
  line-height: 1;
  font-weight: 800;
  letter-spacing: -0.04em;
  background: var(--gradient-text);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  opacity: 0.22;
`;

const WhyCard = styled(Card)`
  padding: ${p(20)};
  display: flex;
  flex-direction: column;
  gap: ${p(10)};
`;

const Employers = styled(Glass)`
  border-radius: ${p(24)};
  padding: ${p(36)} ${p(40)};
  display: flex;
  gap: ${p(40)};
  align-items: center;
  flex-wrap: wrap;

  @media (max-width: 767px) {
    padding: ${p(24)} ${p(20)};
    gap: ${p(24)};
  }
`;

const EmployerText = styled.div`
  flex: 1 1 ${p(420)};
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: ${p(12)};

  p {
    margin: 0;
    color: var(--muted);
    font-size: ${p(15)};
    line-height: ${p(24)};
  }
`;

const Actions = styled.div`
  display: flex;
  gap: ${p(12)};
  flex-wrap: wrap;
  margin-top: ${p(4)};
`;

const Ticks = styled.ul`
  flex: 1 1 ${p(340)};
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: ${p(12)};
  font-size: ${p(15)};

  li {
    display: flex;
    gap: ${p(12)};
    align-items: flex-start;
  }
  svg {
    flex: none;
    color: var(--ok);
    margin-top: ${p(3)};
  }
`;

const FaqLayout = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
  gap: ${p(40)};
  align-items: start;

  > div:first-child {
    display: flex;
    flex-direction: column;
    gap: ${p(6)};
  }

  @media (max-width: 1023px) {
    grid-template-columns: minmax(0, 1fr);
    gap: ${p(20)};
  }
`;

const FaqList = styled.div`
  border: 1px solid var(--line);
  border-radius: ${p(16)};
  background: var(--surface);
  overflow: hidden;

  details + details {
    border-top: 1px solid var(--line);
  }
  summary {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: ${p(16)};
    padding: ${p(16)} ${p(20)};
    font-size: ${p(15)};
    font-weight: 600;
    cursor: pointer;
    list-style: none;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  summary:hover {
    color: var(--av);
  }
  summary:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: -2px;
  }
  summary svg {
    flex: none;
    color: var(--faint);
    transition: transform var(--motion-base) var(--motion-ease);
  }
  details[open] summary svg {
    transform: rotate(180deg);
  }
  p {
    margin: 0;
    padding: 0 ${p(20)} ${p(16)};
    font-size: ${p(14)};
    line-height: ${p(22)};
    color: var(--muted);
  }
`;
