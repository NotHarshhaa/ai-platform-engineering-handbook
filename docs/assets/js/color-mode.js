/*!
 * Safe color mode initializer for Doks + Sera theme
 */
(() => {
  'use strict';

  const STORAGE_KEY = 'theme';

  const getStoredTheme = () => {
    try {
      const value = window.localStorage.getItem(STORAGE_KEY);
      return value === 'light' || value === 'dark' || value === 'auto' ? value : null;
    } catch {
      return null;
    }
  };

  const getPreferredTheme = () => {
    const stored = getStoredTheme();
    if (stored) return stored;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  };

  const resolveEffectiveTheme = (theme) => {
    if (theme === 'auto') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return theme === 'dark' ? 'dark' : 'light';
  };

  const applyTheme = (theme) => {
    const effective = resolveEffectiveTheme(theme);
    document.documentElement.setAttribute('data-bs-theme', effective);
    document.dispatchEvent(
      new CustomEvent('themeChanged', {
        detail: { theme: effective, preference: theme }
      })
    );
    return effective;
  };

  applyTheme(getPreferredTheme());

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    const stored = getStoredTheme();
    if (!stored || stored === 'auto') {
      applyTheme('auto');
    }
  });
})();
