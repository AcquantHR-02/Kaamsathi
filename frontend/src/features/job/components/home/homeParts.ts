"use client";

import styled from "styled-components";
import { Wrap } from "@/components/ui/PublicParts";
import { p } from "@/styles/scale";

// Shared layout of the Home sections: one rhythm (56px between sections, 16px heading gap) so the page reads
// as one piece. Sizes are a notch below the template: on a 1280px laptop (150% Windows scale) the template's
// 56px hero pushed everything below the fold.

/** Sections reveal once as they scroll in. */
export const reveal = {
  initial: "hidden",
  whileInView: "show",
  viewport: { once: true, margin: "-60px" },
} as const;

export const Section = styled(Wrap)`
  position: relative;
  z-index: 1;
  padding-bottom: ${p(56)};
  /* Footer links jump here (#how, #faq…): clear the sticky header. */
  scroll-margin-top: ${p(88)};

  @media (max-width: 767px) {
    padding-bottom: ${p(48)};
  }
`;

export const SectionHead = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: ${p(8)} ${p(16)};
  margin-bottom: ${p(16)};

  > div {
    display: flex;
    flex-direction: column;
    gap: ${p(6)};
  }
`;

export const H2 = styled.h2`
  margin: 0;
  font-size: ${p(24)};
  line-height: ${p(32)};
  font-weight: 700;
  letter-spacing: -0.01em;

  @media (max-width: 767px) {
    font-size: ${p(20)};
    line-height: ${p(28)};
  }
`;

export const H3 = styled.h3`
  margin: 0;
  font-size: ${p(15)};
  line-height: ${p(22)};
  font-weight: 600;
`;

export const Grid = styled.div<{ $cols: number; $min?: number }>`
  display: grid;
  grid-template-columns: repeat(${({ $cols }) => $cols}, minmax(0, 1fr));
  gap: ${p(16)};

  @media (max-width: 1023px) {
    grid-template-columns: repeat(${({ $cols }) => Math.min($cols, 2)}, minmax(0, 1fr));
  }
  @media (max-width: 560px) {
    grid-template-columns: minmax(0, 1fr);
    gap: ${p(12)};
  }
`;

export const IconTile = styled.span<{ $size?: number }>`
  flex: none;
  width: ${({ $size = 40 }) => p($size)};
  height: ${({ $size = 40 }) => p($size)};
  border-radius: ${p(12)};
  display: grid;
  place-items: center;
  background: var(--infot);
  color: var(--ac);
`;
