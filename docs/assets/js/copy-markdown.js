(() => {
  'use strict';

  const copyMarkdownBtn = document.getElementById('copy-markdown');
  if (!copyMarkdownBtn) return;

  const ICON_COPY = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="mb-1 me-1" aria-hidden="true"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M7 9.667a2.667 2.667 0 0 1 2.667 -2.667h8.666a2.667 2.667 0 0 1 2.667 2.667v8.666a2.667 2.667 0 0 1 -2.667 2.667h-8.666a2.667 2.667 0 0 1 -2.667 -2.667l0 -8.666" /><path d="M4.012 16.737a2.005 2.005 0 0 1 -1.012 -1.737v-10c0 -1.1 .9 -2 2 -2h10c.75 0 1.158 .385 1.5 1" /></svg>';
  const ICON_LOADING = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="mb-1 me-1" aria-hidden="true"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M12 6l0 -3" /><path d="M16.25 7.75l2.15 -2.15" /><path d="M18 12l3 0" /><path d="M16.25 16.25l2.15 2.15" /><path d="M12 18l0 3" /><path d="M7.75 16.25l-2.15 2.15" /><path d="M6 12l-3 0" /><path d="M7.75 7.75l-2.15 -2.15" /></svg>';
  const ICON_CHECK = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="mb-1 me-1" aria-hidden="true"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M5 12l5 5l10 -10" /></svg>';
  const ICON_ERROR = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="mb-1 me-1" aria-hidden="true"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M18 6l-12 12" /><path d="M6 6l12 12" /></svg>';

  const writeClipboard = async (text) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return;
      } catch {
        // Fallback below for non-HTTPS or restricted contexts
      }
    }
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      const ok = document.execCommand('copy');
      if (!ok) throw new Error('Copy command rejected');
    } finally {
      textarea.remove();
    }
  };

  let resetTimer = null;

  copyMarkdownBtn.addEventListener('click', async (e) => {
    e.preventDefault();
    if (resetTimer) {
      clearTimeout(resetTimer);
      resetTimer = null;
    }

    const currentPath = window.location.pathname;
    const markdownPath = currentPath.endsWith('/') ? currentPath + 'index.md' : currentPath + '/index.md';

    copyMarkdownBtn.innerHTML = ICON_LOADING + ' Loading...';

    try {
      const response = await fetch(markdownPath);
      if (!response.ok) {
        throw new Error('HTTP error! status: ' + response.status);
      }
      const markdown = await response.text();
      await writeClipboard(markdown);
      copyMarkdownBtn.innerHTML = ICON_CHECK + ' Copied!';
    } catch (err) {
      copyMarkdownBtn.innerHTML = ICON_ERROR + ' Error';
      console.error('Failed to copy markdown:', err);
    } finally {
      resetTimer = setTimeout(() => {
        copyMarkdownBtn.innerHTML = ICON_COPY + ' Copy Markdown';
      }, 2000);
    }
  });
})();
