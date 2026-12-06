"use client";

import styled from "styled-components";
import { enterFade } from "@/styles/motion";

/**
 * Soft fade-in of a new page's content (used by the route groups' template.tsx, which re-mounts on every page
 * change but not on query changes, so filters and search never flash). CSS, not Motion: the content is
 * visible in the server HTML before JS loads. Reduced motion: GlobalStyles shortens it to nothing.
 */
const PageFade = styled.div`
  ${enterFade};
  /* Invisible to layout: the page's own blocks (header, content…) keep the shell's column and gap exactly as
     before. Children never grow: growing spread the leftover height between them (big gap above settings). */
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: inherit;
`;

export default PageFade;
