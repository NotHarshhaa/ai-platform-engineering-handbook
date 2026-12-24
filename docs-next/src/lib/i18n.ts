import te from '~/i18n/te.json';
import teClient from '~/i18n/te-client.json';

export type Locale = 'en' | 'te';
const strings = { ...te, ...teClient } as Record<string, string>;

/** Returns a translator keyed by the English text. `%d` / `%s` are filled in order. */
export const translator =
  (locale: Locale) =>
  (text: string, ...values: (string | number)[]): string => {
    const found = (locale === 'te' && strings[text]) || text;
    let next = 0;
    return found.replace(/%(?:\[(\d+)\])?[ds]/g, (_, position) => String(values[position ? Number(position) - 1 : next++] ?? ''));
  };

export const localeOf = (url: URL): Locale => (/^\/te(\/|$)/.test(url.pathname) ? 'te' : 'en');
export const prefixOf = (locale: Locale) => (locale === 'te' ? '/te' : '');
