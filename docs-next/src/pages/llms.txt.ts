// A plain-text index for AI assistants, linking to the Markdown version of each module.
import type { APIRoute } from 'astro';
import { getCurriculum } from '~/lib/curriculum';

export const GET: APIRoute = async ({ site }) => {
  const weeks = await getCurriculum('en');
  const sections = weeks.map(
    (week) =>
      `## Week ${week.number}: ${week.title}\n\n` +
      week.modules.map((mod) => `- [${mod.title}](${new URL(`${mod.href}index.md`, site)})${mod.description ? `: ${mod.description}` : ''}`).join('\n')
  );
  return new Response(
    `# AI Platform Engineering Handbook\n\n> An 18-week, 77-module handbook from cloud-native DevOps and MLOps to RAG, agentic systems, AI security, GPU infrastructure, and enterprise delivery.\n\n${sections.join('\n\n')}\n`
  );
};
