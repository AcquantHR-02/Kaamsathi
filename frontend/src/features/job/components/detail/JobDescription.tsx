import { parseDescription } from "../../utils/description";

// Recruiter's plain text → headings / paragraphs / lists (styled by the job page's Article).
// Starts with "About the role" unless the recruiter wrote their own first heading (template JobDetail).

export default function JobDescription({ text }: { text: string }) {
  const blocks = parseDescription(text);
  const ownHeading = blocks[0]?.kind === "heading";

  return (
    <>
      {!ownHeading && <h2>About the role</h2>}
      {blocks.map((block, i) => {
        if (block.kind === "heading") return <h2 key={i}>{block.text}</h2>;
        if (block.kind === "list")
          return (
            <ul key={i}>
              {block.items.map((item, j) => (
                <li key={j}>{item}</li>
              ))}
            </ul>
          );
        return <p key={i}>{block.text}</p>;
      })}
    </>
  );
}
