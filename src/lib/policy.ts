/** Splits policy text into sections. Lines starting with "## " become headings. */
export function parsePolicy(text: string): { heading: string; body: string[] }[] {
  const sections: { heading: string; body: string[] }[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("## ")) sections.push({ heading: line.slice(3), body: [] });
    else {
      if (!sections.length) sections.push({ heading: "", body: [] });
      sections[sections.length - 1].body.push(line);
    }
  }
  return sections;
}
