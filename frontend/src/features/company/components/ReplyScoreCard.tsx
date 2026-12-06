"use client";

import { motion } from "motion/react";
import styled from "styled-components";
import { Cap, Glass, Small } from "@/components/ui/PublicParts";
import { formatCount } from "@/lib/format";
import type { EmployerScore } from "@/types";
import { p } from "@/styles/scale";

// "How fast they reply" (templates JobDetail aside, CompanyProfile). Always shows the count behind the % —
// a score without its basis would be a marketing number, not a promise.

export default function ReplyScoreCard({ score }: { score: EmployerScore }) {
  const pct = score.newEmployer ? null : score.replyRatePercent;

  return (
    <Box as="section" aria-labelledby="reply-score-title">
      <Cap id="reply-score-title">How fast they reply</Cap>
      {pct === null ? (
        <>
          <Line>
            <Big $muted>New</Big>
            <strong>employer on Kaamsathi</strong>
          </Line>
          <Small>
            Fewer than 10 applications in the last 90 days, so there&apos;s no score yet. Every application still gets
            an answer within 14 days.
          </Small>
        </>
      ) : (
        <>
          <Line>
            <Big>{pct}%</Big>
            <strong>replied within 4 days</strong>
          </Line>
          <Track role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Reply rate">
            <motion.span
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: pct / 100 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            />
          </Track>
          <Small>Based on {formatCount(score.basedOnApplications)} applications in the last 90 days.</Small>
        </>
      )}
    </Box>
  );
}

const Box = styled(Glass)`
  padding: ${p(24)};
  display: flex;
  flex-direction: column;
  gap: ${p(12)};
`;

const Line = styled.div`
  display: flex;
  align-items: baseline;
  gap: ${p(10)};
  flex-wrap: wrap;
`;

const Big = styled.span<{ $muted?: boolean }>`
  font-size: ${p(44)};
  line-height: ${p(52)};
  font-weight: 700;
  letter-spacing: -0.02em;
  color: ${({ $muted }) => ($muted ? "var(--muted)" : "var(--ac)")};
`;

const Track = styled.div`
  height: ${p(8)};
  border-radius: 999px;
  background: var(--neut);
  overflow: hidden;

  span {
    display: block;
    height: 100%;
    background: var(--btn-primary);
    transform-origin: left;
  }
`;
