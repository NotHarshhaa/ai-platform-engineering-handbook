import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { docsSchema, i18nSchema } from '@astrojs/starlight/schema';
import { i18nLoader } from '@astrojs/starlight/loaders';
import { contentUrl, entryToId } from './lib/paths.mjs';

const generateId = ({ entry }: { entry: string }) => entryToId(entry);

// Search box messages (Pagefind's own keys), translated in src/content/i18n
const pagefindStrings = z.object(
  Object.fromEntries(
    ['many_results', 'one_result', 'zero_results', 'searching', 'load_more'].map((key) => [`pagefind.${key}`, z.string().optional()])
  )
);

export const collections = {
  docs: defineCollection({
    loader: glob({
      base: contentUrl,
      pattern: ['content/docs/**/index.md', 'content-te/docs/**/index.md', 'content/privacy.md', 'content-te/privacy.md'],
      generateId,
    }),
    schema: docsSchema({ extend: z.object({ weight: z.number().default(0) }) }),
  }),
  weeks: defineCollection({
    loader: glob({ base: contentUrl, pattern: ['content/docs/Week-*/_index.md', 'content-te/docs/Week-*/_index.md'], generateId }),
    schema: z.object({ title: z.string(), description: z.string().default(''), weight: z.number() }),
  }),
  i18n: defineCollection({ loader: i18nLoader(), schema: i18nSchema({ extend: pagefindStrings }) }),
};
