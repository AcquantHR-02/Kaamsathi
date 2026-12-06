// Turns a recruiter's plain-text description into blocks the job page can style like the template
// (headings, paragraphs, bullet lists). Plain text in, React text out: no HTML is ever injected.

export type DescriptionBlock =
  { kind: "heading"; text: string } | { kind: "paragraph"; text: string } | { kind: "list"; items: string[] };

const BULLET = /^(?:[-*•·]|\d{1,2}[.)])\s+/;
const HEADING_MAX = 60;

const isBullet = (line: string) => BULLET.test(line);

/** "What you'll do:" or a short title line right before a list. */
function isHeading(line: string, next: string | undefined): boolean {
  if (line.length > HEADING_MAX || isBullet(line)) return false;
  if (line.endsWith(":")) return true;
  return !!next && isBullet(next) && !/[.!?]$/.test(line);
}

export function parseDescription(text: string): DescriptionBlock[] {
  const lines = text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => l.trim());
  const blocks: DescriptionBlock[] = [];
  let paragraph: string[] = [];

  const flushParagraph = () => {
    if (paragraph.length) blocks.push({ kind: "paragraph", text: paragraph.join(" ") });
    paragraph = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) {
      flushParagraph();
      continue;
    }
    // Next non-empty line decides whether a short line is a heading.
    const next = lines.slice(i + 1).find(Boolean);
    if (isBullet(line)) {
      flushParagraph();
      const item = line.replace(BULLET, "");
      const last = blocks.at(-1);
      if (last?.kind === "list") last.items.push(item);
      else blocks.push({ kind: "list", items: [item] });
    } else if (paragraph.length === 0 && isHeading(line, next)) {
      blocks.push({ kind: "heading", text: line.replace(/:$/, "") });
    } else {
      paragraph.push(line);
    }
  }
  flushParagraph();
  return blocks;
}
