/** Avatar letters: "Priya Sharma" → "PS"; an email (account without a name) → its first two letters. */
export function initials(label: string): string {
  const words = label.includes("@") ? [label] : label.trim().split(/\s+/);
  return (words.length > 1 ? words[0][0] + words[1][0] : words[0].slice(0, 2)).toUpperCase();
}
