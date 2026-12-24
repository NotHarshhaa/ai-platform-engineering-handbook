# Handbook website (Astro + Starlight + Tailwind)

The new version of the site in `../docs`. It reads the same Markdown from `../docs/content` (English)
and `../docs/content-te` (Telugu), so module pages are still edited there.

| Command | What it does |
| --- | --- |
| `npm install` | Install packages (Node 22.23.4 or newer) |
| `npm run dev` | Dev server at `localhost:4321` (search works only in a build) |
| `npm run build` | Production build in `dist/` |
| `npm run preview` | Serve the build, search included |
| `npm run check` | Type check |

Set `SITE_URL` when building anywhere other than Vercel, so the sitemap and share links are right.

- `src/components/pages/`: home, curriculum, week and 404 pages, shared by both languages
- `src/i18n/`: Telugu for the interface; `te-client.json` is the part the browser script needs
- `src/scripts/handbook.ts`: progress, bookmarks, resume, text settings, shortcuts
- `src/styles/global.css`: colours, fonts and the Starlight theme
- `src/assets/fonts/`: Iosevka cut down to the characters code blocks use (SIL OFL, licence alongside)

## Design credit

The look is inspired by [nousresearch.com](https://nousresearch.com/). Only the free typefaces are shared: Oswald and
Mona Sans (both SIL OFL). The logo and the dotted pictures in `src/assets/art/` were made for this handbook, and this
site is not connected with Nous Research.

`design-blit386.tar.gz` holds the earlier design (adapted from BLIT386, ISC License). It is only a backup and can be deleted.
