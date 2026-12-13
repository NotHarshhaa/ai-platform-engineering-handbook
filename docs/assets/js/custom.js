// Shared handbook utilities & state
(() => {
  'use strict';

  const PROGRESS_KEY = 'handbook-progress';
  const BOOKMARKS_KEY = 'handbook-bookmarks';
  const LAST_KEY = 'handbook-last';
  const SIDEBAR_KEY = 'docs-sidebar-hidden';
  const THEME_KEY = 'theme';
  const RING_CIRCUMFERENCE = 97.4; // r = 15.5 on a 36x36 viewBox

  const ICON_SIDEBAR =
    '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="0" /><path d="M9 4v16" /><path d="M13 12h4" /></svg>';
  const CHECK_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12l6 6L20 6" /></svg>';
  const BADGE_CHECK_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12l6 6L20 6" /></svg>';
  const STAR_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 17.75l-6.172 3.655l1.179 -6.873l-5.004 -4.867l6.9 -1.002l3.097 -6.163l3.096 6.163l6.9 1.002l-5.004 4.867l1.179 6.873z" /></svg>';

  // Telugu pages live under /te/. Progress, bookmarks and the last module are
  // stored by the English path, so they are shared between the two languages.
  const IS_TELUGU = /^te\b/.test(document.documentElement.lang);
  const LANG_PREFIX = IS_TELUGU ? '/te' : '';
  const pathKey = (path) => String(path || '').replace(/^\/te(?=\/)/, '');

  const TELUGU = {
    'Show navigation': 'Menu చూపించు',
    'Hide navigation': 'Menu దాచు',
    'Show course navigation sidebar': 'Course menu చూపించు',
    'Hide course navigation sidebar': 'Course menu దాచు',
    '{done} of {total} modules': '{total} modules లో {done} పూర్తి',
    '{done} of {total} weeks': '{total} weeks లో {done}',
    '{done} of {total} modules complete': '{total} modules లో {done} పూర్తి',
    'Handbook progress': 'మీ progress',
    '/ {total} done': '/ {total} పూర్తి',
    Completed: 'పూర్తయింది',
    'Mark complete': 'పూర్తి చేశాను',
    'Module completed; select to mark as not complete': 'ఈ module పూర్తయింది. మళ్లీ నొక్కితే mark పోతుంది',
    'Mark this module as complete': 'ఈ module పూర్తయిందని mark చేయండి',
    'Continue reading': 'చదవడం కొనసాగించండి',
    'Continue where you left off:': 'ఆపిన చోట నుంచి:',
    'Your bookmarks': 'మీ bookmarks',
    'Remove bookmark:': 'Bookmark తీసేయండి:',
    'Saved to bookmarks; select to remove': 'Bookmark చేశారు. మళ్లీ నొక్కితే తీసేస్తుంది',
    'Bookmark this module': 'ఈ module ని bookmark చేయండి',
    'Remove from bookmarks': 'Bookmark తీసేయండి',
    Saved: 'Save అయింది',
    'Previous module (← or K)': 'ముందు module (← లేదా K)',
    'Next module (→ or J)': 'తర్వాత module (→ లేదా J)',
    'Switch to light theme': 'Light theme కి మార్చండి',
    'Switch to dark theme': 'Dark theme కి మార్చండి',
    'Copied!': 'Copy అయింది!'
  };

  const t = (text, values = {}) =>
    ((IS_TELUGU && TELUGU[text]) || text).replace(/\{(\w+)\}/g, (match, name) => (name in values ? values[name] : match));

  const isModulePath = (path) => /^\/docs\/week-\d+\/[^/]+\/$/.test(pathKey(path));
  const isWeekPath = (path) => /^\/docs\/week-\d+\/$/.test(pathKey(path));

  const normalizePath = (raw = window.location.pathname) => {
    let path = raw || '/';
    if (!path.endsWith('/')) path += '/';
    return path;
  };

  const escapeHtml = (value) =>
    String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const readJson = (key, fallback) => {
    try {
      const parsed = JSON.parse(window.localStorage.getItem(key) || 'null');
      if (parsed && typeof parsed === 'object') return parsed;
    } catch {
      // Storage blocked or malformed
    }
    return fallback;
  };

  const writeJson = (key, value) => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // No-op when storage is unavailable
    }
  };

  const getCurrentModuleTitle = () => {
    const h1 = document.querySelector('.docs-content .page-header h1');
    if (h1 && h1.textContent.trim()) return h1.textContent.trim();
    return document.title.replace(/ \| .*$/, '').trim();
  };

  // ---------------------------------------------------------------------------
  // Sidebar toggle
  // ---------------------------------------------------------------------------
  const initSidebarToggle = () => {
    const sidebar = document.querySelector('.docs-sidebar');
    const pageHeader = document.querySelector('.docs-content .page-header');
    if (!sidebar || !pageHeader || pageHeader.querySelector('.docs-sidebar-toggle')) return;

    sidebar.id = 'docs-sidebar';

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'docs-sidebar-toggle';
    button.setAttribute('aria-controls', sidebar.id);

    const icon = document.createElement('span');
    icon.setAttribute('aria-hidden', 'true');
    icon.className = 'docs-sidebar-toggle__icon';
    icon.innerHTML = ICON_SIDEBAR;

    const label = document.createElement('span');
    button.append(icon, label);

    const actions = pageHeader.querySelector('#ai-dropdown')?.parentElement || document.createElement('div');
    actions.classList.add('docs-page-actions');
    if (!actions.isConnected) pageHeader.append(actions);
    actions.append(button);

    const getStored = () => {
      try {
        return window.localStorage.getItem(SIDEBAR_KEY) === 'true';
      } catch {
        return false;
      }
    };

    const setStored = (hidden) => {
      try {
        window.localStorage.setItem(SIDEBAR_KEY, String(hidden));
      } catch {
        // Storage unavailable
      }
    };

    const applyState = (isHidden) => {
      document.body.classList.toggle('docs-sidebar-hidden', isHidden);
      button.setAttribute('aria-expanded', String(!isHidden));
      button.setAttribute('aria-label', t(isHidden ? 'Show course navigation sidebar' : 'Hide course navigation sidebar'));
      label.textContent = t(isHidden ? 'Show navigation' : 'Hide navigation');
    };

    applyState(getStored());

    button.addEventListener('click', () => {
      const nextHidden = !document.body.classList.contains('docs-sidebar-hidden');
      applyState(nextHidden);
      setStored(nextHidden);
    });
  };

  // ---------------------------------------------------------------------------
  // Sidebar active scroll & week completion counts
  // ---------------------------------------------------------------------------
  // The theme renders every week's <details> open, so the sidebar is a 70-item
  // wall. Keep only the week containing the current page expanded (users can
  // still open any other week). Pages outside a week keep the theme default.
  const collapseInactiveSidebarWeeks = () => {
    document.querySelectorAll('.section-nav').forEach((nav) => {
      const weeks = [...nav.querySelectorAll(':scope details')];
      const current = weeks.find((d) => d.querySelector('a[aria-current="page"], li.active'));
      if (!current) return;
      weeks.forEach((d) => {
        if (d !== current && !d.contains(current)) d.open = false;
      });
    });
  };

  const scrollActiveSidebarItem = () => {
    const nav = document.querySelector('.docs-sidebar .section-nav');
    if (!nav) return;
    const active = nav.querySelector('a[aria-current="page"], li.active > a');
    if (active && typeof active.scrollIntoView === 'function') {
      active.scrollIntoView({ block: 'nearest' });
    }
  };

  // ---------------------------------------------------------------------------
  // Course progress, sidebar badges, course cards, navbar ring, continue row
  // ---------------------------------------------------------------------------
  const getTotalModules = () => {
    const attr = parseInt(document.body.dataset.handbookTotalModules || '0', 10);
    if (attr > 0) return attr;
    const nav = document.querySelector('.docs-sidebar .section-nav');
    if (nav) {
      return [...nav.querySelectorAll('a[href]')].filter((a) => isModulePath(a.getAttribute('href'))).length;
    }
    return 0;
  };

  const countCompletedTotal = (state) => {
    const nav = document.querySelector('.docs-sidebar .section-nav');
    if (nav) {
      const validHrefs = new Set(
        [...nav.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')).filter(isModulePath)
      );
      if (validHrefs.size > 0) {
        return [...validHrefs].filter((h) => Boolean(state[pathKey(h)])).length;
      }
    }
    const rawDone = Object.keys(state).filter((k) => Boolean(state[k]) && isModulePath(k)).length;
    const total = getTotalModules();
    return total > 0 ? Math.min(rawDone, total) : rawDone;
  };

  const renderSidebarProgress = () => {
    const navs = document.querySelectorAll('.docs-sidebar .section-nav, .doks-sidebar .section-nav');
    if (!navs.length) return;
    const state = readJson(PROGRESS_KEY, {});

    navs.forEach((nav) => {
      const links = [...nav.querySelectorAll('a[href]')].filter((a) => isModulePath(a.getAttribute('href')));
      if (!links.length) return;

      let done = 0;
      links.forEach((a) => {
        const complete = Boolean(state[pathKey(a.getAttribute('href'))]);
        a.classList.toggle('is-complete', complete);
        if (complete) done += 1;
      });

      // Week summary progress counter in sidebar
      nav.querySelectorAll('details').forEach((details) => {
        const summary = details.querySelector(':scope > summary');
        const weekLinks = [...details.querySelectorAll('ul.list-nested a[href]')].filter((a) =>
          isModulePath(a.getAttribute('href'))
        );
        if (!summary || !weekLinks.length) return;
        const weekDone = weekLinks.filter((a) => Boolean(state[pathKey(a.getAttribute('href'))])).length;
        let countEl = summary.querySelector('.sidebar-week-count');
        if (!countEl) {
          countEl = document.createElement('span');
          countEl.className = 'sidebar-week-count';
          summary.append(countEl);
        }
        countEl.textContent = weekDone + '/' + weekLinks.length;
        countEl.classList.toggle('is-done', weekDone === weekLinks.length);
      });

      let box = nav.querySelector('.docs-progress');
      if (!box) {
        box = document.createElement('div');
        box.className = 'docs-progress';
        nav.prepend(box);
      }
      const pct = Math.round((done / links.length) * 100);
      box.innerHTML =
        '<div class="docs-progress__head"><span>' +
        t('{done} of {total} modules', { done, total: links.length }) +
        '</span><strong>' +
        pct +
        '%</strong></div>' +
        '<div class="docs-progress__track" role="progressbar" aria-label="Handbook progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' +
        pct +
        '"><div class="docs-progress__bar" style="width: ' +
        pct +
        '%"></div></div>';
    });
  };

  const renderProgressBoxes = () => {
    const state = readJson(PROGRESS_KEY, {});
    document.querySelectorAll('[data-handbook-progress]').forEach((box) => {
      let done = 0;
      let total = parseInt(box.dataset.totalModules || '0', 10) || 0;
      if (box.dataset.progress === 'week') {
        const links = [...box.parentElement.querySelectorAll('a[href]')].filter((a) =>
          isModulePath(a.getAttribute('href'))
        );
        done = links.filter((a) => Boolean(state[pathKey(a.getAttribute('href'))])).length;
        total = total || links.length;
      } else {
        done = countCompletedTotal(state);
      }
      const pct = total ? Math.min(100, Math.round((done / total) * 100)) : 0;
      box.innerHTML =
        '<div class="docs-progress__head"><span>' +
        t('{done} of {total} modules', { done, total }) +
        '</span><strong>' +
        pct +
        '%</strong></div>' +
        '<div class="docs-progress__track" role="progressbar" aria-label="Course progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' +
        pct +
        '"><div class="docs-progress__bar" style="width: ' +
        pct +
        '%"></div></div>';
    });
  };

  const markCourseLinks = () => {
    const state = readJson(PROGRESS_KEY, {});
    document.querySelectorAll('.course-index a[href]').forEach((a) => {
      const href = a.getAttribute('href');
      if (!isModulePath(href)) return;
      const complete = Boolean(state[pathKey(href)]);
      a.classList.toggle('is-complete', complete);
      const stage = a.closest('.course-index__stage');
      if (stage) stage.classList.toggle('is-complete', complete);
    });
  };

  const renderNavbarRings = () => {
    const rings = document.querySelectorAll('.handbook-ring');
    if (!rings.length) return;
    const state = readJson(PROGRESS_KEY, {});
    const total = getTotalModules();
    const done = countCompletedTotal(state);
    const pct = total ? Math.min(100, Math.round((done / total) * 100)) : 0;

    rings.forEach((ring) => {
      const bar = ring.querySelector('.handbook-ring__bar');
      if (bar) bar.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - pct / 100));
      const label = ring.querySelector('.handbook-ring__label');
      if (label) label.textContent = pct + '%';
      const text = total
        ? t('Handbook progress') + ': ' + pct + '% (' + t('{done} of {total} modules complete', { done, total }) + ')'
        : t('Handbook progress');
      ring.title = text;
      ring.setAttribute('aria-label', text);
    });
  };

  const initNavbarRings = () => {
    const buildRing = () => {
      const ring = document.createElement('a');
      ring.className = 'handbook-ring';
      ring.href = LANG_PREFIX + '/docs/';
      ring.innerHTML =
        '<svg class="handbook-ring__svg" viewBox="0 0 36 36" aria-hidden="true">' +
        '<circle class="handbook-ring__track" cx="18" cy="18" r="15.5"></circle>' +
        '<circle class="handbook-ring__bar" cx="18" cy="18" r="15.5"></circle>' +
        '</svg>' +
        '<span class="handbook-ring__label">0%</span>';
      return ring;
    };

    const desktopBody = document.querySelector('#offcanvasNavMain .offcanvas-body');
    if (desktopBody && !desktopBody.querySelector('.handbook-ring')) {
      const ring = buildRing();
      ring.classList.add('d-none', 'd-lg-inline-flex');
      const search = document.getElementById('searchToggleDesktop');
      if (search) desktopBody.insertBefore(ring, search);
      else desktopBody.append(ring);
    }

    const container = document.querySelector('header.navbar > div[class*="container"]');
    if (container && !container.querySelector(':scope > .handbook-ring')) {
      const ring = buildRing();
      ring.classList.add('d-lg-none');
      const anchor = document.getElementById('searchToggleMobile');
      if (anchor) container.insertBefore(ring, anchor);
      else container.append(ring);
    }
    renderNavbarRings();
  };

  const renderCardBadges = () => {
    const state = readJson(PROGRESS_KEY, {});
    document.querySelectorAll('.course-index__card').forEach((card) => {
      const explore = card.querySelector('.course-index__explore[href]');
      const weekHref = explore ? explore.getAttribute('href') : '';
      const moduleLink = card.querySelector('h3 a[href]');
      const moduleHref = moduleLink ? moduleLink.getAttribute('href') : '';

      const ensureBadge = () => {
        let badge = card.querySelector(':scope > .course-index__card-top > .course-index__badge');
        if (!badge) {
          badge = document.createElement('span');
          badge.className = 'course-index__badge';
          const top = card.querySelector('.course-index__card-top');
          const count = top ? top.querySelector('.course-index__count') : null;
          if (count) top.insertBefore(badge, count);
          else if (top) top.append(badge);
          else return null;
        }
        return badge;
      };

      if (isWeekPath(weekHref)) {
        const total = parseInt(card.dataset.totalModules || '0', 10) || 0;
        if (!total) return;
        const moduleList = card.dataset.weekModules ? card.dataset.weekModules.split('|').filter(Boolean) : null;
        const doneRaw = moduleList
          ? moduleList.filter((h) => Boolean(state[pathKey(h)])).length
          : Object.keys(state).filter((h) => Boolean(state[h]) && h.startsWith(pathKey(weekHref)) && isModulePath(h)).length;
        const done = Math.min(doneRaw, total);
        const complete = done === total;
        const badge = ensureBadge();
        if (!badge) return;
        badge.innerHTML = '<b>' + done + '</b>&#8202;' + t('/ {total} done', { total }).replace('/ ', '/&#8202;');
        badge.dataset.state = complete ? 'done' : 'open';
        badge.setAttribute('aria-label', t('{done} of {total} modules complete', { done, total }));
        card.classList.toggle('is-complete', complete);
      } else if (isModulePath(moduleHref)) {
        const complete = Boolean(state[pathKey(moduleHref)]);
        card.classList.toggle('is-complete', complete);
        const badge = card.querySelector(':scope > .course-index__card-top > .course-index__badge');
        if (complete) {
          const target = badge || ensureBadge();
          if (!target) return;
          target.innerHTML = BADGE_CHECK_SVG + '<span>' + t('Completed') + '</span>';
          target.dataset.state = 'done';
        } else if (badge) {
          badge.remove();
        }
      }
    });
  };

  const renderContinue = () => {
    const slots = document.querySelectorAll('[data-handbook-continue]');
    if (!slots.length) return;
    const last = readJson(LAST_KEY, null);
    if (!last || !isModulePath(last.href || '')) {
      slots.forEach((slot) => {
        slot.innerHTML = '';
      });
      return;
    }
    const title = escapeHtml(last.title || t('Continue reading'));
    const href = escapeHtml(LANG_PREFIX + pathKey(last.href));
    slots.forEach((slot) => {
      const prefix = slot.dataset.continueLabel || t('Continue where you left off:');
      slot.innerHTML =
        '<a class="course-index__continue" href="' +
        href +
        '">' +
        escapeHtml(prefix) +
        ' <strong>' +
        title +
        '</strong><span aria-hidden="true">→</span></a>';
    });
  };

  const rememberLastModule = () => {
    const path = normalizePath();
    if (!isModulePath(path)) return;
    writeJson(LAST_KEY, {
      href: pathKey(path),
      title: getCurrentModuleTitle()
    });
  };

  const renderBookmarkList = () => {
    const slot = document.querySelector('[data-handbook-bookmarks]');
    if (!slot) return;
    const state = readJson(BOOKMARKS_KEY, {});
    const entries = Object.entries(state).filter(([href]) => isModulePath(href));
    if (!entries.length) {
      slot.innerHTML = '';
      return;
    }
    slot.innerHTML =
      '<div class="course-index__bookmarks"><div class="course-index__bookmarks-head">' + t('Your bookmarks') + '</div>' +
      entries
        .map(
          ([href, title]) =>
            '<div class="course-index__bookmark" data-href="' +
            escapeHtml(href) +
            '">' +
            '<a href="' +
            escapeHtml(LANG_PREFIX + href) +
            '"><span class="course-index__bookmark-star">' +
            STAR_SVG +
            '</span><strong>' +
            escapeHtml(title || href) +
            '</strong></a>' +
            '<button type="button" class="course-index__bookmark-remove" aria-label="' +
            t('Remove bookmark:') +
            ' ' +
            escapeHtml(title || href) +
            '">&times;</button>' +
            '</div>'
        )
        .join('') +
      '</div>';

    slot.querySelectorAll('.course-index__bookmark-remove').forEach((btn) => {
      btn.addEventListener('click', () => {
        const row = btn.closest('.course-index__bookmark');
        if (!row) return;
        const nextState = readJson(BOOKMARKS_KEY, {});
        delete nextState[row.dataset.href];
        writeJson(BOOKMARKS_KEY, nextState);
        renderBookmarkList();
      });
    });
  };

  const initModuleActions = () => {
    const header = document.querySelector('.docs-content .page-header');
    const path = pathKey(normalizePath());
    if (!header || !isModulePath(path)) return;

    const actions =
      header.querySelector('.docs-page-actions') ||
      (() => {
        const div = document.createElement('div');
        div.className = 'docs-page-actions';
        header.append(div);
        return div;
      })();

    // Complete toggle
    let completeBtn = header.querySelector('.docs-complete-toggle');
    if (!completeBtn) {
      completeBtn = document.createElement('button');
      completeBtn.type = 'button';
      completeBtn.className = 'docs-complete-toggle';
      const icon = document.createElement('span');
      icon.className = 'docs-complete-toggle__icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.innerHTML = CHECK_SVG;
      const label = document.createElement('span');
      label.className = 'docs-complete-toggle__label';
      completeBtn.append(icon, label);
      actions.prepend(completeBtn);

      const setDone = (done) => {
        completeBtn.classList.toggle('is-complete', done);
        completeBtn.setAttribute('aria-pressed', String(done));
        completeBtn.setAttribute(
          'aria-label',
          t(done ? 'Module completed; select to mark as not complete' : 'Mark this module as complete')
        );
        label.textContent = t(done ? 'Completed' : 'Mark complete');
      };

      setDone(Boolean(readJson(PROGRESS_KEY, {})[path]));

      completeBtn.addEventListener('click', () => {
        const state = readJson(PROGRESS_KEY, {});
        const nowDone = !state[path];
        if (nowDone) state[path] = true;
        else delete state[path];
        writeJson(PROGRESS_KEY, state);
        setDone(nowDone);
        document.dispatchEvent(new CustomEvent('handbook:progress'));
      });

      document.addEventListener('handbook:progress', () => {
        setDone(Boolean(readJson(PROGRESS_KEY, {})[path]));
      });
    }

    // Bookmark toggle
    let bookmarkBtn = header.querySelector('.docs-bookmark-toggle');
    if (!bookmarkBtn) {
      bookmarkBtn = document.createElement('button');
      bookmarkBtn.type = 'button';
      bookmarkBtn.className = 'docs-bookmark-toggle';
      const icon = document.createElement('span');
      icon.className = 'docs-bookmark-toggle__icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.innerHTML = STAR_SVG;
      const label = document.createElement('span');
      label.className = 'docs-bookmark-toggle__label';
      bookmarkBtn.append(icon, label);
      completeBtn.after(bookmarkBtn);

      const setSaved = (saved) => {
        bookmarkBtn.classList.toggle('is-bookmarked', saved);
        bookmarkBtn.setAttribute('aria-pressed', String(saved));
        bookmarkBtn.setAttribute(
          'aria-label',
          t(saved ? 'Saved to bookmarks; select to remove' : 'Bookmark this module')
        );
        bookmarkBtn.title = t(saved ? 'Remove from bookmarks' : 'Bookmark this module');
        label.textContent = t(saved ? 'Saved' : 'Bookmark');
      };

      setSaved(Boolean(readJson(BOOKMARKS_KEY, {})[path]));

      bookmarkBtn.addEventListener('click', () => {
        const state = readJson(BOOKMARKS_KEY, {});
        const nowSaved = !state[path];
        if (nowSaved) state[path] = getCurrentModuleTitle();
        else delete state[path];
        writeJson(BOOKMARKS_KEY, state);
        setSaved(nowSaved);
      });

      window.addEventListener('storage', (e) => {
        if (e.key === BOOKMARKS_KEY) {
          setSaved(Boolean(readJson(BOOKMARKS_KEY, {})[path]));
        }
      });
    }
  };

  const syncProgressUI = () => {
    renderSidebarProgress();
    renderProgressBoxes();
    markCourseLinks();
    renderNavbarRings();
    renderCardBadges();
  };

  // ---------------------------------------------------------------------------
  // Course Catalogue (/docs/) live track + keyword filter
  // ---------------------------------------------------------------------------
  const initCatalogueFilter = () => {
    const toolbar = document.querySelector('[data-catalogue-toolbar]');
    const grid = document.querySelector('.course-index:not(.course-index--week) .course-index__grid');
    if (!toolbar || !grid) return;

    const cards = [...grid.querySelectorAll('.course-index__card')];
    const buttons = [...toolbar.querySelectorAll('[data-track-filter]')];
    const searchInput = toolbar.querySelector('[data-catalogue-search]');
    const statusEl = toolbar.querySelector('[data-catalogue-status]');
    const emptyEl = document.querySelector('[data-catalogue-empty]');
    const resetBtn = document.querySelector('[data-catalogue-reset]');

    let activeTrack = 'all';
    let query = '';

    const applyFilter = () => {
      const q = query.trim().toLowerCase();
      let visibleCount = 0;

      cards.forEach((card) => {
        const track = card.dataset.track || '';
        const text = (card.dataset.searchText || card.textContent || '').toLowerCase();
        const matchesTrack = activeTrack === 'all' || track === activeTrack;
        const matchesQuery = !q || text.includes(q);
        const show = matchesTrack && matchesQuery;
        card.hidden = !show;
        if (show) visibleCount += 1;
      });

      if (statusEl) {
        statusEl.textContent = t('{done} of {total} weeks', { done: visibleCount, total: cards.length });
      }
      if (emptyEl) {
        emptyEl.hidden = visibleCount > 0;
      }
    };

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTrack = btn.dataset.trackFilter || 'all';
        buttons.forEach((b) => {
          const isCurrent = b === btn;
          b.classList.toggle('is-active', isCurrent);
          b.setAttribute('aria-pressed', String(isCurrent));
        });
        applyFilter();
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', () => {
        query = searchInput.value;
        applyFilter();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        activeTrack = 'all';
        query = '';
        if (searchInput) searchInput.value = '';
        buttons.forEach((b) => {
          const isAll = (b.dataset.trackFilter || '') === 'all';
          b.classList.toggle('is-active', isAll);
          b.setAttribute('aria-pressed', String(isAll));
        });
        applyFilter();
      });
    }

    applyFilter();
  };

  // ---------------------------------------------------------------------------
  // Reading progress bar
  // ---------------------------------------------------------------------------
  const initReadingProgress = () => {
    const content = document.querySelector('body.docs .docs-content');
    if (!content || document.querySelector('.reading-progress')) return;

    const bar = document.createElement('div');
    bar.className = 'reading-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.append(bar);

    let ticking = false;
    const update = () => {
      ticking = false;
      const rect = content.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      if (total <= 0) {
        bar.style.transform = 'scaleX(0)';
        return;
      }
      const done = Math.min(Math.max(-rect.top, 0), total);
      bar.style.transform = 'scaleX(' + done / total + ')';
    };
    const requestUpdate = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate, { passive: true });
    update();
  };

  // ---------------------------------------------------------------------------
  // Keyboard navigation between modules
  // ---------------------------------------------------------------------------
  const initKeyNav = () => {
    const nav = document.querySelector('.docs-content .page-nav');
    if (!nav) return;

    const prev = nav.querySelector('.card:not(.text-end) a');
    const next = nav.querySelector('.card.text-end a');
    if (!prev && !next) return;

    if (prev) prev.setAttribute('title', t('Previous module (← or K)'));
    if (next) next.setAttribute('title', t('Next module (→ or J)'));

    document.addEventListener('keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (document.querySelector('.modal.show, .offcanvas.show')) return;

      const target = event.target;
      if (target && (target.isContentEditable || /^(input|textarea|select)$/i.test(target.tagName))) return;

      const go = (link) => {
        if (!link) return;
        event.preventDefault();
        window.location.href = link.href;
      };

      if (event.key === 'ArrowLeft') {
        if (target && target !== document.body && target !== document.documentElement && target !== document) return;
        go(prev);
      } else if (event.key === 'ArrowRight') {
        if (target && target !== document.body && target !== document.documentElement && target !== document) return;
        go(next);
      } else if (event.key === 'j' || event.key === 'J') {
        go(next);
      } else if (event.key === 'k' || event.key === 'K') {
        go(prev);
      }
    });
  };

  // ---------------------------------------------------------------------------
  // Theme toggle + accessible state sync
  // ---------------------------------------------------------------------------
  const initThemeToggle = () => {
    const button = document.getElementById('buttonColorMode');
    if (!button || button.dataset.themeToggleBound === 'true') return;
    button.dataset.themeToggleBound = 'true';

    const resolveTheme = () => {
      const current = document.documentElement.getAttribute('data-bs-theme') || 'light';
      if (current === 'auto') {
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      }
      return current === 'dark' ? 'dark' : 'light';
    };

    const syncButtonState = () => {
      const isDark = resolveTheme() === 'dark';
      const label = t(isDark ? 'Switch to light theme' : 'Switch to dark theme');
      button.setAttribute('aria-label', label);
      button.setAttribute('aria-pressed', String(isDark));
      button.title = label;
    };

    const setTheme = (theme) => {
      document.documentElement.setAttribute('data-bs-theme', theme);
      try {
        window.localStorage.setItem(THEME_KEY, theme);
      } catch {
        // Theme still switches when storage is unavailable.
      }
      document.dispatchEvent(new CustomEvent('themeChanged', { detail: { theme, preference: theme } }));
      syncButtonState();
    };

    syncButtonState();
    document.addEventListener('themeChanged', syncButtonState);

    button.addEventListener('click', () => {
      const next = resolveTheme() === 'dark' ? 'light' : 'dark';
      setTheme(next);
    });
  };

  // ---------------------------------------------------------------------------
  // Search button keyboard shortcut badge
  // ---------------------------------------------------------------------------
  const initSearchButtonBadge = () => {
    const btn = document.getElementById('searchToggleDesktop');
    if (!btn || btn.querySelector('.search-toggle__kbd')) return;
    const isMac = /mac/i.test(navigator.platform || navigator.userAgent || '');
    const kbd = document.createElement('kbd');
    kbd.className = 'search-toggle__kbd';
    kbd.setAttribute('aria-hidden', 'true');
    kbd.textContent = isMac ? '⌘K' : 'Ctrl K';
    btn.classList.add('search-toggle--with-kbd');
    btn.append(kbd);
    btn.title = 'Search (' + (isMac ? '⌘K' : 'Ctrl+K') + ' or /)';
  };

  // ---------------------------------------------------------------------------
  // TOC ScrollSpy fallback highlight
  // ---------------------------------------------------------------------------
  const initTocHighlight = () => {
    document.addEventListener('activate.bs.scrollspy', (event) => {
      const target = event.relatedTarget;
      if (!target) return;
      if (target.matches && target.matches('#toc a, #TableOfContents a') && target.classList.contains('active')) {
        return;
      }
      const id = target.id || (target.hash ? target.hash.slice(1) : '');
      if (!id) return;
      document.querySelectorAll('#toc a.active, #TableOfContents a.active').forEach((link) => {
        link.classList.remove('active');
      });
      const selectorId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(id) : id;
      const link = document.querySelector(`#toc a[href="#${selectorId}"], #TableOfContents a[href="#${selectorId}"]`);
      if (link) link.classList.add('active');
    });
  };

  // ---------------------------------------------------------------------------
  // Code block copy button
  // ---------------------------------------------------------------------------
  const initCodeCopy = () => {
    document.querySelectorAll('.code-block__copy').forEach((button) => {
      if (button.dataset.copyBound === 'true') return;
      button.dataset.copyBound = 'true';

      let resetTimer = null;

      button.addEventListener('click', async () => {
        const block = button.closest('.code-block');
        if (!block) return;
        const code = block.querySelector('.code-block__body code') || block.querySelector('pre');
        if (!code) return;

        const text = code.innerText || code.textContent || '';
        const label = button.querySelector('.code-block__copy-text');

        const onSuccess = () => {
          if (resetTimer) clearTimeout(resetTimer);
          button.classList.add('is-copied');
          if (label) label.textContent = t('Copied!');
          resetTimer = setTimeout(() => {
            button.classList.remove('is-copied');
            if (label) label.textContent = 'Copy';
          }, 2000);
        };

        if (navigator.clipboard && navigator.clipboard.writeText) {
          try {
            await navigator.clipboard.writeText(text);
            onSuccess();
            return;
          } catch {
            // Fallback below
          }
        }

        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        try {
          if (document.execCommand('copy')) onSuccess();
        } finally {
          textarea.remove();
        }
      });
    });
  };

  // ---------------------------------------------------------------------------
  // Mobile/tablet offcanvas scroll lock (prevents background wheel/touch scroll)
  // ---------------------------------------------------------------------------
  const initOffcanvasScrollLock = () => {
    const isLocked = () =>
      window.innerWidth < 992 && Boolean(document.querySelector('.offcanvas.show, .offcanvas.showing'));

    const blockScroll = (event) => {
      if (!isLocked()) return;
      const target = event.target instanceof Element ? event.target : null;
      const scrollContainer = target ? target.closest('.offcanvas-body') : null;
      if (scrollContainer && scrollContainer.scrollHeight > scrollContainer.clientHeight) {
        return;
      }
      event.preventDefault();
    };

    document.addEventListener('wheel', blockScroll, { passive: false });
    document.addEventListener('touchmove', blockScroll, { passive: false });
  };

  // ---------------------------------------------------------------------------
  // Bootstrap initialization
  // ---------------------------------------------------------------------------
  const initAll = () => {
    initThemeToggle();
    initSearchButtonBadge();
    initSidebarToggle();
    initOffcanvasScrollLock();
    initModuleActions();
    rememberLastModule();
    initNavbarRings();
    syncProgressUI();
    collapseInactiveSidebarWeeks();
    scrollActiveSidebarItem();
    renderContinue();
    renderBookmarkList();
    initCatalogueFilter();
    initReadingProgress();
    initKeyNav();
    initTocHighlight();
    initCodeCopy();
  };

  document.addEventListener('handbook:progress', syncProgressUI);
  window.addEventListener('storage', (event) => {
    if (event.key === PROGRESS_KEY) syncProgressUI();
    if (event.key === BOOKMARKS_KEY) renderBookmarkList();
    if (event.key === LAST_KEY) renderContinue();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll, { once: true });
  } else {
    initAll();
  }
})();
