"use client";

import { motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import styled from "styled-components";

// Thin reading-progress line at the very top of long public pages. Decorative (aria-hidden); a spring smooths
// wheel steps. Reduced motion → follows the scroll directly, no spring.

export default function ScrollProgress() {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smooth = useSpring(scrollYProgress, { stiffness: 260, damping: 40, mass: 0.3 });

  return <Bar aria-hidden style={{ scaleX: reduce ? scrollYProgress : smooth }} />;
}

const Bar = styled(motion.div)`
  position: fixed;
  inset: 0 0 auto;
  z-index: 40;
  height: 3px;
  transform-origin: left;
  background: var(--btn-primary);
  pointer-events: none;
`;
