// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import { satteri } from '@astrojs/markdown-satteri';
import tailwindcss from '@tailwindcss/vite';
import { buildSidebar } from './src/lib/paths.mjs';

const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;

const site = process.env.SITE_URL ?? (vercelHost ? `https://${vercelHost}` : 'http://localhost:4321');

export default defineConfig({
  site,
  trailingSlash: 'always',
  redirects: { '/en/': '/' },
  markdown: {
    // Telugu headings carry explicit ids: "## ... {#the-big-picture-first}"
    processor: satteri({ features: { headingAttributes: true } }),
  },
  integrations: [
    starlight({
      title: 'AI Platform Engineering Handbook',
      favicon: '/favicon.svg',
      head: [
        { tag: 'meta', attrs: { property: 'og:image', content: `${site}/cover.png` } },
        { tag: 'link', attrs: { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' } },
        // Lets phones install the site as an app, without the address bar
        { tag: 'link', attrs: { rel: 'manifest', href: '/manifest.webmanifest' } },
        { tag: 'meta', attrs: { name: 'theme-color', content: '#0d0d1f' } },
      ],
      locales: {
        root: { label: 'English', lang: 'en' },
        te: { label: 'తెలుగు', lang: 'te' },
      },
      social: [
        { icon: 'github', label: 'GitHub', href: 'https://github.com/NotHarshhaa/ai-platform-engineering-handbook' },
      ],
      sidebar: buildSidebar(),
      disable404Route: true,
      tableOfContents: { minHeadingLevel: 2, maxHeadingLevel: 3 },
      markdown: { processedDirs: ['../docs/content', '../docs/content-te'] },
      expressiveCode: {
        // No bundled highlighter for these two
        shiki: { langAlias: { promql: 'txt', rego: 'txt' } },
        themes: ['github-dark-default', 'github-light-default'],
        styleOverrides: {
          borderRadius: '0',
          borderWidth: '0',
          codeBackground: 'var(--hb-card)',
          codeFontFamily: 'var(--font-mono)',
          codeFontSize: '0.95rem',
          frames: { frameBoxShadowCssValue: 'none', terminalBackground: 'var(--hb-card)', editorBackground: 'var(--hb-card)' },
        },
      },
      customCss: ['./src/styles/global.css'],
      components: {
        Head: './src/components/Head.astro',
        Header: './src/components/Header.astro',
        Hero: './src/components/Hero.astro',
        PageTitle: './src/components/PageTitle.astro',
        Sidebar: './src/components/Sidebar.astro',
        Footer: './src/components/Footer.astro',
      },
    }),
  ],
  vite: { plugins: [tailwindcss()] },
});
