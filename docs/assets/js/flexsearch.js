import Index from 'flexsearch';

(function () {
  'use strict';

  const index = new Index.Document({
    tokenize: 'forward',
    document: {
      id: 'id',
      index: [
        { field: 'title' },
        { field: 'section' },
        { field: 'tags' },
        { field: {{ if site.Params.doks.indexSummary }}'summary'{{ else }}'content'{{ end }} },
        { field: 'date', tokenize: 'strict', encode: false }
      ],
      store: ['title', 'section', 'summary', 'date', 'permalink']
    }
  });

  const searchInput = document.querySelector('.search-text');
  const resultsEl = document.querySelector('.search-results');
  const loadingEl = document.querySelector('.search-loading');
  const noRecentEl = document.querySelector('.search-no-recent');
  const noResultsEl = document.querySelector('.search-no-results');
  const queryNoResultsEl = document.querySelector('.query-no-results');
  const searchInputWrap = document.querySelector('.search-input');
  const searchForm = document.querySelector('.search-form');
  const templateEl = document.querySelector('#searchModal template');

  if (!searchInput || !resultsEl || !searchForm || !templateEl) return;

  let indexReady = false;
  let indexFailed = false;

  function showResults(items, queryText) {
    const template = templateEl.content;
    const fragment = document.createDocumentFragment();
    resultsEl.textContent = '';

    const keys = Object.keys(items);
    const itemsLength = keys.length;

    if (itemsLength === 0 && queryText === '') {
      if (noResultsEl) noResultsEl.classList.add('d-none');
      if (noRecentEl) noRecentEl.classList.remove('d-none');
    } else if (itemsLength === 0 && queryText !== '') {
      if (noRecentEl) noRecentEl.classList.add('d-none');
      if (queryNoResultsEl) queryNoResultsEl.textContent = queryText;
      if (noResultsEl) noResultsEl.classList.remove('d-none');
    } else {
      if (noRecentEl) noRecentEl.classList.add('d-none');
      if (noResultsEl) noResultsEl.classList.add('d-none');
    }

    keys.forEach((id) => {
      const item = items[id];
      const result = template.cloneNode(true);
      const a = result.querySelector('a');
      const time = result.querySelector('time');
      const content = result.querySelector('.content');
      const header = result.querySelector('header');

      if (a) {
        a.textContent = item.title || '';
        a.href = item.permalink || '#';
      }
      if (item.section && header) {
        const badge = document.createElement('div');
        badge.className = 'search-result__section';
        badge.textContent = item.section;
        header.prepend(badge);
      }
      if (time) {
        time.textContent = item.date || '';
      }
      if (content) {
        content.textContent = item.summary || '';
      }
      fragment.appendChild(result);
    });

    resultsEl.appendChild(fragment);
    document.dispatchEvent(new CustomEvent('handbook:search-results'));
  }

  function doSearch() {
    if (!indexReady && !indexFailed) return;
    const queryText = searchInput.value.trim();
    if (!queryText) {
      showResults({}, '');
      return;
    }

    const limit = {{ .searchLimit | default 99 }};
    const results = index.search({
      query: queryText,
      enrich: true,
      limit: limit
    });
    const items = {};

    results.forEach(function (result) {
      result.result.forEach(function (r) {
        if (r && r.doc) {
          items[r.id] = r.doc;
        }
      });
    });

    showResults(items, queryText);
  }

  function enableUI() {
    searchForm.addEventListener('submit', function (e) {
      e.preventDefault();
      doSearch();
    });
    searchForm.addEventListener('input', function () {
      doSearch();
    });
    if (searchInputWrap) searchInputWrap.classList.remove('d-none');
  }

  function buildIndex() {
    if (loadingEl) loadingEl.classList.remove('d-none');
    fetch('{{ site.LanguagePrefix }}/search-index.json')
      .then(function (response) {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.json();
      })
      .then(function (data) {
        data.forEach(function (item) {
          index.add(item);
        });
        indexReady = true;
        if (loadingEl) loadingEl.classList.add('d-none');
        if (searchInput.value.trim()) {
          doSearch();
        }
      })
      .catch(function (err) {
        indexFailed = true;
        console.error('Failed to load search index:', err);
        if (loadingEl) {
          loadingEl.textContent = 'Search index could not be loaded. Please reload and try again.';
          loadingEl.classList.remove('d-none');
        }
      });
  }

  enableUI();
  buildIndex();
})();
