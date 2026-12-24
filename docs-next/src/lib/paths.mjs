// Shared by astro.config.mjs and the content loaders. Module pages are read from
// the existing /docs folder, so there is only one copy of the content.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const contentUrl = new URL('../../../docs/', import.meta.url);
const contentBase = fileURLToPath(contentUrl);

/** "Advanced Git & CICD Engineering" -> "advanced-git-cicd-engineering" (same URLs as the Hugo site). */
export const slugify = (name) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/[\s-]+/g, '-');

const frontmatter = (file) => {
  const head = fs.readFileSync(file, 'utf8').split(/^---\s*$/m)[1] ?? '';
  const get = (key) => head.match(new RegExp(`^${key}:\\s*(.+?)\\s*$`, 'm'))?.[1]?.replace(/^(["'])(.*)\1$/, '$2');
  return { title: get('title') ?? '', weight: Number(get('weight') ?? 0) };
};

const english = path.join(contentBase, 'content');

/** The last part of a module URL comes from its English title, not its folder name. */
const moduleSlug = (week, dir) => slugify(frontmatter(path.join(english, 'docs', week, dir, 'index.md')).title);

/** "content-te/docs/Week-01/RAG Foundations/index.md" -> "te/docs/week-01/rag-foundations" */
export const entryToId = (entry) => {
  const [root, section, week, dir] = entry.replace(/\\/g, '/').split('/');
  const slug = [section.replace(/\.md$/, '')];
  if (week) slug.push(slugify(week));
  if (dir && !dir.endsWith('.md')) slug.push(moduleSlug(week, dir));
  return (root === 'content-te' ? 'te/' : '') + slug.join('/');
};

/** Sidebar groups, one per week, ordered by the `weight` in each file. */
export const buildSidebar = () => {
  const root = path.join(english, 'docs');
  const byWeight = (a, b) => a.weight - b.weight;
  return fs
    .readdirSync(root, { withFileTypes: true })
    .filter((dir) => dir.isDirectory())
    .map((dir) => ({ dir: dir.name, ...frontmatter(path.join(root, dir.name, '_index.md')) }))
    .sort(byWeight)
    .map((week) => ({
      label: week.title.replace(/^Week (\d+) - /, '$1. '),
      collapsed: true,
      items: fs
        .readdirSync(path.join(root, week.dir), { withFileTypes: true })
        .filter((dir) => dir.isDirectory())
        .map((dir) => ({ dir: dir.name, ...frontmatter(path.join(root, week.dir, dir.name, 'index.md')) }))
        .sort(byWeight)
        .map((mod) => ({ slug: `docs/${slugify(week.dir)}/${slugify(mod.title)}`, attrs: { 'data-module': '' } })),
    }));
};
