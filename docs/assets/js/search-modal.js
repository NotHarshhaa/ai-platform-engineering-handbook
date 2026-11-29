import { Modal } from 'bootstrap';

(() => {
  'use strict';

  const searchToggleMobile = document.getElementById('searchToggleMobile');
  const searchToggleDesktop = document.getElementById('searchToggleDesktop');
  const searchModal = document.getElementById('searchModal');
  const searchForm = document.getElementById('search-form');
  const searchInput = document.getElementById('query');
  const searchResults = document.getElementById('searchResults');
  const noRecentEl = document.querySelector('.search-no-recent');
  const noResultsEl = document.querySelector('.search-no-results');

  if (!searchModal || !searchForm || !searchInput || !searchResults) return;

  const flexSearchModal = new Modal(searchModal, { focus: true });
  let selectedIndex = -1;

  const getArticles = () => [...searchResults.getElementsByTagName('article')];

  const clearSelection = () => {
    getArticles().forEach((el) => el.classList.remove('selected'));
    selectedIndex = -1;
  };

  const resetSearchState = () => {
    searchForm.reset();
    searchResults.textContent = '';
    clearSelection();
    if (noResultsEl) noResultsEl.classList.add('d-none');
    if (noRecentEl) noRecentEl.classList.remove('d-none');
  };

  const openModal = () => {
    flexSearchModal.show();
  };

  if (searchToggleMobile) searchToggleMobile.addEventListener('click', openModal);
  if (searchToggleDesktop) searchToggleDesktop.addEventListener('click', openModal);

  document.querySelectorAll('[data-open-search]').forEach((btn) => {
    btn.addEventListener('click', openModal);
  });

  searchModal.addEventListener('shown.bs.modal', () => {
    if (noRecentEl && !searchInput.value.trim() && !getArticles().length) {
      noRecentEl.classList.remove('d-none');
    }
    searchInput.focus();
  });

  searchModal.addEventListener('hidden.bs.modal', () => {
    resetSearchState();
  });

  document.addEventListener('handbook:search-results', () => {
    clearSelection();
  });

  const selectResultAt = (nextIndex) => {
    const articles = getArticles();
    if (!articles.length) {
      clearSelection();
      return;
    }
    if (nextIndex < 0) nextIndex = articles.length - 1;
    if (nextIndex >= articles.length) nextIndex = 0;

    articles.forEach((el) => el.classList.remove('selected'));
    selectedIndex = nextIndex;
    const selected = articles[selectedIndex];
    selected.classList.add('selected');
    selected.scrollIntoView({ block: 'nearest' });
  };

  document.addEventListener('keydown', (event) => {
    const isModK = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k';
    if (isModK) {
      event.preventDefault();
      if (searchModal.classList.contains('show')) {
        flexSearchModal.hide();
      } else {
        openModal();
      }
      return;
    }

    // Open search with "/" when not typing inside an input or overlay
    if (
      event.key === '/' &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      !searchModal.classList.contains('show') &&
      !document.querySelector('.modal.show, .offcanvas.show')
    ) {
      const target = event.target;
      if (!target || (!target.isContentEditable && !/^(input|textarea|select)$/i.test(target.tagName))) {
        event.preventDefault();
        openModal();
        return;
      }
    }

    if (!searchModal.classList.contains('show')) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      selectResultAt(selectedIndex + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      selectResultAt(selectedIndex - 1);
    } else if (event.key === 'Enter' && selectedIndex >= 0) {
      const articles = getArticles();
      const selected = articles[selectedIndex];
      const link = selected ? selected.querySelector('a') : null;
      if (link) {
        event.preventDefault();
        link.click();
      }
    }
  });

  searchResults.addEventListener('mouseover', (event) => {
    const card = event.target.closest('article.search-result');
    if (!card) return;
    const articles = getArticles();
    const idx = articles.indexOf(card);
    if (idx !== -1 && idx !== selectedIndex) {
      articles.forEach((el) => el.classList.remove('selected'));
      selectedIndex = idx;
      card.classList.add('selected');
    }
  });
})();
