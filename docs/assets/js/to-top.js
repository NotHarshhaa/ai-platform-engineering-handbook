(() => {
  'use strict';

  const topButton = document.getElementById('toTop');
  if (!topButton) return;

  const updateVisibility = () => {
    const scrolled = window.scrollY || document.documentElement.scrollTop || 0;
    topButton.classList.toggle('fade', scrolled > 270);
  };

  window.addEventListener('scroll', updateVisibility, { passive: true });
  updateVisibility();

  topButton.addEventListener('click', () => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? 'auto' : 'smooth'
    });
  });
})();
