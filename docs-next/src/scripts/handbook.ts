// Reader features: progress, bookmarks, resume, text settings, shortcuts.
// Everything is kept in localStorage under the same keys the Hugo site used,
// so readers keep their progress when the site switches over.
import telugu from '~/i18n/te-client.json';

type Store = Record<string, any>;
const KEYS = {
  progress: 'handbook-progress',
  bookmarks: 'handbook-bookmarks',
  last: 'handbook-last',
  reading: 'handbook-reading',
  positions: 'handbook-positions',
  navHidden: 'docs-sidebar-hidden',
  theme: 'starlight-theme',
};

const root = document.documentElement;
const isTelugu = root.lang === 'te';
const prefix = isTelugu ? '/te' : '';
const path = location.pathname.endsWith('/') ? location.pathname : `${location.pathname}/`;
/** Progress is stored by the English path, so both languages share it. */
const keyOf = (href: string) => new URL(href, location.origin).pathname.replace(/^\/te(?=\/)/, '');
const isModule = (href: string) => /^\/docs\/week-\d+\/[^/]+\/$/.test(keyOf(href));

const t = (text: string, values: Record<string, string | number> = {}) =>
  ((isTelugu && (telugu as Record<string, string>)[text]) || text).replace(/\{(\w+)\}/g, (match, name) =>
    String(values[name] ?? match)
  );

const read = (key: string): Store => {
  try {
    const value = JSON.parse(localStorage.getItem(key) || 'null');
    if (value && typeof value === 'object') return value;
  } catch {
    // Storage blocked or malformed
  }
  return {};
};
const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
  } catch {
    // Storage unavailable: the page still works, nothing is remembered
  }
};

const $ = <T extends HTMLElement>(selector: string, scope: ParentNode = document) => scope.querySelector<T>(selector);
const $$ = <T extends HTMLElement>(selector: string, scope: ParentNode = document) => [...scope.querySelectorAll<T>(selector)];
const setText = (selector: string, text: string, scope: ParentNode = document) =>
  $$(selector, scope).forEach((el) => (el.textContent = text));

const total = Number($('[data-total-modules]')?.dataset.totalModules ?? 0);
const moduleKey = isModule(path) ? keyOf(path) : null;

/* ------------------------------------------------------------------ Progress */
const renderProgress = () => {
  const state = read(KEYS.progress);
  const doneKeys = Object.keys(state).filter((key) => state[key] && isModule(key));
  const done = Math.min(doneKeys.length, total);
  const percent = total ? Math.round((done / total) * 100) : 0;

  setText('[data-progress-percent]', `${percent}%`);
  setText('[data-progress-count]', t('{done} of {total} modules', { done, total }));
  $$('[data-progress-bar]').forEach((bar) => (bar.style.width = `${percent}%`));

  $$<HTMLAnchorElement>('a[data-module]').forEach((link) => link.toggleAttribute('data-done', Boolean(state[keyOf(link.href)])));

  $$('[data-week]').forEach((week) => {
    const size = Number(week.dataset.total);
    const count = Math.min(doneKeys.filter((key) => key.startsWith(keyOf(week.dataset.week!))).length, size);
    $$('[data-week-bar]', week).forEach((bar) => (bar.style.width = `${(count / size) * 100}%`));
    setText('[data-week-short]', count ? `${count}/${size}` : '', week);
    week.toggleAttribute('data-done', count === size);
    if (count) setText('[data-week-count]', t('{done} of {total} modules', { done: count, total: size }), week);
  });

  if (!moduleKey) return;
  const complete = Boolean(state[moduleKey]);
  $$('[data-complete]').forEach((button) => {
    button.setAttribute('aria-pressed', String(complete));
    button.title = t(complete ? 'Module completed; select to mark as not complete' : 'Mark this module as complete');
    setText('[data-label]', t(complete ? 'Completed' : 'Mark complete'), button);
  });
  setText('[data-end-title]', t(complete ? 'Module complete' : 'Finished this module?'));
  setText('[data-end-text]', complete ? t('{done} of {total} modules complete', { done, total }) : t('Mark it complete to keep track of your progress.'));
};

$$('[data-complete]').forEach((button) =>
  button.addEventListener('click', () => {
    if (!moduleKey) return;
    const state = read(KEYS.progress);
    if (state[moduleKey]) delete state[moduleKey];
    else state[moduleKey] = true;
    write(KEYS.progress, state);
    renderProgress();
  })
);

/* ----------------------------------------------------------------- Bookmarks */
const renderBookmarks = () => {
  const state = read(KEYS.bookmarks);
  const button = $('[data-bookmark]');
  if (button && moduleKey) {
    const saved = Boolean(state[moduleKey]);
    const label = t(saved ? 'Saved to bookmarks; select to remove' : 'Bookmark this module');
    button.setAttribute('aria-pressed', String(saved));
    button.setAttribute('aria-label', label);
    button.title = label;
    setText('[data-label]', t(saved ? 'Saved' : 'Bookmark'), button);
  }

  const box = $('[data-bookmarks]');
  if (!box) return;
  const entries = Object.entries(state).filter(([href]) => isModule(href));
  box.hidden = entries.length === 0;
  $('ul', box)!.replaceChildren(
    ...entries.map(([href, title]) => {
      const row = document.createElement('li');
      row.className = 'flex items-center gap-2';
      const link = document.createElement('a');
      link.href = prefix + href;
      link.textContent = String(title || href);
      link.className = 'flex-1 py-1.5 text-sm text-ink hover:text-brand';
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = '×';
      remove.className = 'size-9 cursor-pointer border-0 bg-transparent text-lg text-ink hover:bg-electric hover:text-paper';
      remove.setAttribute('aria-label', `${t('Remove bookmark:')} ${title || href}`);
      remove.addEventListener('click', () => {
        const next = read(KEYS.bookmarks);
        delete next[href];
        write(KEYS.bookmarks, next);
        renderBookmarks();
      });
      row.append(link, remove);
      return row;
    })
  );
};

$('[data-bookmark]')?.addEventListener('click', () => {
  if (!moduleKey) return;
  const state = read(KEYS.bookmarks);
  if (state[moduleKey]) delete state[moduleKey];
  else state[moduleKey] = $('[data-module-actions]')?.dataset.title ?? document.title;
  write(KEYS.bookmarks, state);
  renderBookmarks();
});

/* ------------------------------------------------------------- Continue link */
if (moduleKey) {
  write(KEYS.last, { href: moduleKey, title: $('[data-module-actions]')?.dataset.title ?? document.title });
} else {
  const last = read(KEYS.last);
  const slot = $('[data-continue]');
  if (slot && typeof last.href === 'string' && isModule(last.href)) {
    const link = document.createElement('a');
    link.href = prefix + keyOf(last.href);
    link.className = 'card inline-flex max-w-full items-center gap-6 px-5 py-3 text-left';
    const text = document.createElement('span');
    const label = document.createElement('span');
    label.className = 'label block';
    label.textContent = t('Continue where you left off:').replace(/:$/, '');
    const title = document.createElement('strong');
    title.className = 'heading-sm block';
    title.textContent = String(last.title || last.href);
    text.append(label, ' ', title);
    const arrow = document.createElement('span');
    arrow.className = 'arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '→';
    link.append(text, arrow);
    slot.replaceChildren(link);
  }
}

/* --------------------------------------------------------------------- Menus */
const menus = $$('[data-menu]').map((button) => ({ button, panel: document.getElementById(button.getAttribute('aria-controls')!)! }));
const setMenu = ({ button, panel }: (typeof menus)[number], open: boolean) => {
  panel.hidden = !open;
  button.setAttribute('aria-expanded', String(open));
};
menus.forEach((menu) => menu.button.addEventListener('click', () => setMenu(menu, menu.panel.hidden)));
document.addEventListener('click', (event) => {
  menus.forEach((menu) => {
    if (!menu.panel.hidden && !menu.button.parentElement!.contains(event.target as Node)) setMenu(menu, false);
  });
});
document.addEventListener('keydown', (event) => {
  const open = event.key === 'Escape' && menus.find((menu) => !menu.panel.hidden);
  if (!open) return;
  setMenu(open, false);
  open.button.focus();
});

/* ------------------------------------------------------------- Text settings */
const settings = $('[data-reading-settings]');
if (settings) {
  const saved: Store = { size: 'medium', width: 'comfortable', spacing: 'normal', ...read(KEYS.reading) };
  settings.querySelectorAll('input').forEach((input) => (input.checked = saved[input.name.replace('reading-', '')] === input.value));
  settings.addEventListener('change', (event) => {
    const input = event.target as HTMLInputElement;
    const name = input.name.replace('reading-', '');
    write(KEYS.reading, { ...read(KEYS.reading), [name]: input.value });
    root.setAttribute(`data-reading-${name}`, input.value);
  });
}

/* ---------------------------------------------------------- Course menu, theme */
const navToggle = $('[data-nav-toggle]');
const renderNavToggle = () => {
  if (!navToggle) return;
  const hidden = root.hasAttribute('data-nav-hidden');
  const label = t(hidden ? 'Show navigation' : 'Hide navigation');
  navToggle.setAttribute('aria-pressed', String(hidden));
  navToggle.setAttribute('aria-label', label);
  navToggle.title = label;
};
navToggle?.addEventListener('click', () => {
  write(KEYS.navHidden, String(root.toggleAttribute('data-nav-hidden')));
  renderNavToggle();
});

const themeToggle = $('[data-theme-toggle]');
const renderTheme = () => {
  const label = t(root.dataset.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  themeToggle?.setAttribute('aria-label', label);
  if (themeToggle) themeToggle.title = label;
  // Status bar colour on phones: same as --hb-page
  $('meta[name="theme-color"]')?.setAttribute('content', root.dataset.theme === 'dark' ? '#0d0d1f' : '#f2f2f2');
};
themeToggle?.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  write(KEYS.theme, root.dataset.theme);
  renderTheme();
});

/* ------------------------------------------------------------ Copy as Markdown */
const copyButton = $('[data-copy-markdown]');
copyButton?.addEventListener('click', async () => {
  const original = copyButton.textContent;
  try {
    const response = await fetch(`${path}index.md`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    await navigator.clipboard.writeText(await response.text());
    copyButton.textContent = t('Copied!');
  } catch (error) {
    console.error('Copy as Markdown failed:', error);
    copyButton.textContent = t('Could not copy');
  }
  setTimeout(() => (copyButton.textContent = original), 2000);
});

/* ---------------------------------------------------------- Curriculum filter */
const filter = $('[data-filter]');
if (filter) {
  const weeks = $$<HTMLDetailsElement>('details[data-week]', $('main')!);
  // One week open to begin with: the one with the last module read, or the first
  const lastRead = read(KEYS.last).href;
  const current = weeks.find((week) => typeof lastRead === 'string' && lastRead.startsWith(keyOf(week.dataset.week!))) ?? weeks[0];
  const buttons = $$('[data-track-filter]', filter);
  const input = $<HTMLInputElement>('[data-filter-text]', filter)!;
  let track = 'all';
  const apply = () => {
    const query = input.value.trim().toLowerCase();
    let shown = 0;
    weeks.forEach((week) => {
      // A match on the week's own title keeps all its modules; otherwise only the matching ones stay
      const whole = $('h3', week)!.textContent!.toLowerCase().includes(query);
      let matches = 0;
      $$('li', week).forEach((item) => {
        item.hidden = !whole && !$('a > span:nth-of-type(2)', item)!.textContent!.toLowerCase().includes(query);
        if (!item.hidden) matches += 1;
      });
      week.hidden = (track !== 'all' && week.dataset.track !== track) || matches === 0;
      week.open = query ? !week.hidden : week === current;
      if (!week.hidden) shown += 1;
    });
    $$('[data-track-group]').forEach((group) => (group.hidden = !$('details:not([hidden])', group)));
    buttons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.trackFilter === track)));
    setText('[data-filter-status]', t('{done} of {total} weeks', { done: shown, total: weeks.length }), filter);
    $('[data-filter-empty]')!.hidden = shown > 0;
    renderExpand();
  };
  buttons.forEach((button) =>
    button.addEventListener('click', () => {
      track = button.dataset.trackFilter!;
      apply();
    })
  );
  input.addEventListener('input', apply);

  const expand = $('[data-expand-all]', filter)!;
  const allOpen = () => weeks.every((week) => week.hidden || week.open);
  const renderExpand = () => {
    expand.textContent = t(allOpen() ? 'Collapse all' : 'Expand all');
    expand.hidden = weeks.every((week) => week.hidden);
  };
  expand.addEventListener('click', () => {
    const open = !allOpen();
    weeks.forEach((week) => !week.hidden && (week.open = open));
  });
  // Fires after every open or close, whatever caused it
  weeks.forEach((week) => week.addEventListener('toggle', renderExpand));
  $('[data-filter-reset]')?.addEventListener('click', () => {
    track = 'all';
    input.value = '';
    apply();
  });
  apply();
}

/* ------------------------------------------------ Reading position, time left */
const content = $('.sl-markdown-content');
if (moduleKey && content) {
  const headings = $$('h2[id], h3[id]', content);
  const minutes = Number($('[data-module-actions]')?.dataset.minutes ?? 0);

  const bar = document.createElement('div');
  bar.className = 'reading-progress print:hidden';
  bar.setAttribute('aria-hidden', 'true');
  document.body.append(bar);

  const timeLeft = document.createElement('p');
  timeLeft.className = 'm-0 mb-2 text-sm text-soft';
  $('#starlight__on-this-page')?.after(timeLeft);

  // Positions are kept per language because headings and lengths differ.
  const saved = read(KEYS.positions)[path];
  const target = saved && headings.find((heading) => heading.id === saved.id);
  const resume = $('[data-resume]');
  if (resume && target && !location.hash) {
    const link = $<HTMLAnchorElement>('a', resume)!;
    link.hash = target.id;
    $('strong', link)!.textContent = `${target.textContent!.trim()} · ${saved.pct}%`;
    resume.hidden = false;
    link.addEventListener('click', () => (resume.hidden = true));
    $('button', resume)!.addEventListener('click', () => (resume.hidden = true));
  }

  let queued = false;
  let timer = 0;
  const update = () => {
    queued = false;
    const rect = content.getBoundingClientRect();
    const length = rect.height - innerHeight;
    const ratio = length > 0 ? Math.min(Math.max(-rect.top / length, 0), 1) : 0;
    bar.style.transform = `scaleX(${ratio})`;
    const left = Math.ceil(minutes * (1 - ratio));
    timeLeft.textContent = left > 0 ? t('{min} min left', { min: left }) : '';

    // Before the second heading, keep the position from the previous visit.
    const current = headings.findLast((heading) => heading.getBoundingClientRect().top <= 180);
    if (!current || current === headings[0]) return;
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      const state = read(KEYS.positions);
      const pct = Math.round(ratio * 100);
      if (pct >= 97) delete state[path];
      else state[path] = { id: current.id, pct };
      write(KEYS.positions, state);
    }, 300);
  };
  const request = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request, { passive: true });
  update();
}

/* ----------------------------------------------------------------- Shortcuts */
const openSearch = () => $('site-search button[data-open-modal]')?.click();
$$('[data-open-search]').forEach((button) =>
  button.addEventListener('click', (event) => {
    event.stopPropagation();
    openSearch();
  })
);

// Once the search bar scrolls away, the pinned menu gets a line below it and a search button
const searchBar = $('[data-search-bar]');
if (searchBar) {
  new IntersectionObserver(([entry]) => root.toggleAttribute('data-stuck', !entry.isIntersecting), {
    rootMargin: '-76px 0px 0px',
  }).observe(searchBar);
}

const previous = $<HTMLAnchorElement>('.pagination-links [rel="prev"]');
const next = $<HTMLAnchorElement>('.pagination-links [rel="next"]');
if (previous) previous.title = t('Previous module (← or K)');
if (next) next.title = t('Next module (→ or J)');

document.addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
  const element = event.target as HTMLElement;
  if (element.isContentEditable || /^(input|textarea|select)$/i.test(element.tagName)) return;
  if (document.querySelector('dialog[open], :popover-open')) return;

  if (event.key === '/') {
    event.preventDefault();
    openSearch();
    return;
  }
  const key = event.key.toLowerCase();
  const onPage = element === document.body || element === root;
  const link = key === 'k' || (key === 'arrowleft' && onPage) ? previous : key === 'j' || (key === 'arrowright' && onPage) ? next : null;
  if (link) location.assign(link.href);
});

/* --------------------------------------------------------------------- Start */
const renderAll = () => {
  renderProgress();
  renderBookmarks();
};
renderAll();
renderTheme();
renderNavToggle();
$('.menu li [aria-current="page"]')?.scrollIntoView({ block: 'nearest' });
// Keep other open tabs in step
addEventListener('storage', renderAll);
