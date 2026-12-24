import { getCollection } from 'astro:content';
import { prefixOf, type Locale } from './i18n';

export const tracks = [
  { id: 'foundations', name: 'Cloud-native engineering', from: 1, to: 4 },
  { id: 'genai', name: 'Generative AI & RAG', from: 5, to: 7 },
  { id: 'agents', name: 'Agents & LLMOps', from: 8, to: 11 },
  { id: 'scale', name: 'Trusted production AI', from: 12, to: 18 },
] as const;

export const trackOf = (week: number) => tracks.find((track) => week >= track.from && week <= track.to) ?? tracks[3];

/** False for the few generic descriptions that only repeat the week number. */
export const hasText = (text: string) => Boolean(text) && !text.startsWith('AI Platform Engineering Handbook - Week');

/** Minutes to read, at the 213 words per minute the previous site used. */
export const readingMinutes = (body = '') => Math.max(1, Math.ceil((body.match(/\S+/g)?.length ?? 0) / 213));

export async function getCurriculum(locale: Locale) {
  const prefix = prefixOf(locale);
  const idPrefix = prefix ? `${prefix.slice(1)}/` : '';
  const inLocale = (id: string) => id.startsWith('te/') === (locale === 'te');
  const [weeks, docs] = await Promise.all([getCollection('weeks'), getCollection('docs')]);
  const modules = docs.filter((doc) => inLocale(doc.id) && doc.id.startsWith(`${idPrefix}docs/`));

  return weeks
    .filter((week) => inLocale(week.id))
    .sort((a, b) => a.data.weight - b.data.weight)
    .map((week) => {
      const number = Number(week.id.match(/week-(\d+)/)?.[1]);
      return {
        number,
        slug: week.id.replace(/^te\//, '').replace(/^docs\//, ''),
        href: `/${week.id}/`,
        title: week.data.title.replace(/^Week \d+ - /, ''),
        description: week.data.description,
        track: trackOf(number),
        modules: modules
          .filter((doc) => doc.id.startsWith(`${week.id}/`))
          .sort((a, b) => a.data.weight - b.data.weight)
          .map((doc) => ({
            id: doc.id,
            href: `/${doc.id}/`,
            title: doc.data.title,
            description: doc.data.description ?? '',
            minutes: readingMinutes(doc.body),
          })),
      };
    });
}

export type Week = Awaited<ReturnType<typeof getCurriculum>>[number];
