const QUESTION_SECTION = /^(EASY|MEDIUM|HARD)\s+QUESTIONS$/i;

function splitByH2(text) {
  const matches = [...text.matchAll(/^##\s+(.+)$/gm)];
  if (matches.length === 0) return [];

  const sections = [];
  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    const start = m.index;
    const end = matches[i + 1] ? matches[i + 1].index : text.length;
    const block = text.slice(start, end);
    const titleMatch = block.match(/^##\s+(.+)$/m);
    if (!titleMatch) continue;
    const title = titleMatch[1].trim();
    const body = block.slice(titleMatch[0].length).trim();
    sections.push({ title, body });
  }
  return sections;
}

function splitByH3(text) {
  const matches = [...text.matchAll(/^###\s+(.+)$/gm)];
  if (matches.length === 0) return [];

  const items = [];
  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    const start = m.index;
    const end = matches[i + 1] ? matches[i + 1].index : text.length;
    const block = text.slice(start, end);
    const titleMatch = block.match(/^###\s+(.+)$/m);
    if (!titleMatch) continue;
    const title = titleMatch[1].trim();
    const body = block.slice(titleMatch[0].length).trim();
    items.push({ title, body });
  }
  return items;
}

/**
 * Parse interview markdown into grouped accordion items.
 * - ## EASY|MEDIUM|HARD QUESTIONS → inner ### become Q&A accordions
 * - Other ## blocks (e.g. Problem 1, design scenarios) → one accordion per block with full body (may include ### as markdown)
 */
export function parseInterviewMarkdown(md) {
  const h1Match = md.match(/^#\s+(.+)$/m);
  const h1 = h1Match ? h1Match[1].trim() : 'Interview';

  const rest = md.replace(/^#\s+[^\n]+\n*/, '').trim();
  const h2Blocks = splitByH2(rest);

  const groups = [];
  for (const { title, body } of h2Blocks) {
    if (QUESTION_SECTION.test(title)) {
      const items = splitByH3(body);
      if (items.length > 0) {
        groups.push({ sectionTitle: title, items });
      } else if (body.trim()) {
        groups.push({
          sectionTitle: title,
          items: [{ title: 'Overview', body: body.trim() }],
        });
      }
    } else {
      groups.push({
        sectionTitle: null,
        items: [{ title, body }],
      });
    }
  }

  return { h1, groups };
}

export function flattenTocEntries(groups) {
  const entries = [];
  let idx = 0;
  groups.forEach((g) => {
    g.items.forEach((item) => {
      const id = `interview-q-${idx}`;
      idx += 1;
      entries.push({
        id,
        sectionTitle: g.sectionTitle,
        title: item.title,
      });
    });
  });
  return entries;
}
