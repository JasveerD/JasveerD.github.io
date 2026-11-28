(function () {
  const reveals = document.querySelectorAll('.reveal');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduceMotion || !('IntersectionObserver' in window)) {
    reveals.forEach(el => el.classList.add('visible'));
  } else {
    const observer = new IntersectionObserver(entries => {
      entries.forEach((entry, i) => {
        if (entry.isIntersecting) {
          setTimeout(() => entry.target.classList.add('visible'), i * 80);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });

    reveals.forEach(el => observer.observe(el));
  }

  // Dynamic year of study: <span data-year-start="YYYY">
  // Increments each September based on the start year
  const yearEl = document.querySelector('[data-year-start]');
  if (yearEl) {
    const startYear = parseInt(yearEl.dataset.yearStart, 10);
    const now = new Date();
    const year = now.getFullYear() - startYear + (now.getMonth() >= 8 ? 1 : 0);
    const ordinals = ['First', 'Second', 'Third', 'Fourth'];
    if (year >= 1 && year <= 4) {
      yearEl.textContent = ordinals[year - 1] + '-year';
    }
  }
})();
