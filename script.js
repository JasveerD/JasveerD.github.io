(function () {
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Reveal animations
  var reveals = document.querySelectorAll('.reveal');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('visible'); });
  } else {
    var revealObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry, i) {
        if (entry.isIntersecting) {
          setTimeout(function () { entry.target.classList.add('visible'); }, i * 60);
          revealObs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    reveals.forEach(function (el) { revealObs.observe(el); });
  }

  // Dynamic year of study
  var yearEl = document.querySelector('[data-year-start]');
  if (yearEl) {
    var startYear = parseInt(yearEl.dataset.yearStart, 10);
    var now = new Date();
    var year = now.getFullYear() - startYear + (now.getMonth() >= 8 ? 1 : 0);
    var ordinals = ['First', 'Second', 'Third', 'Fourth'];
    if (year >= 1 && year <= 4) {
      yearEl.textContent = ordinals[year - 1] + '-year';
    }
  }

  // Tab highlighting + status bar update on scroll
  var sections = document.querySelectorAll('main > section[id]');
  var tabs = document.querySelectorAll('.tab[data-section]');
  var statusFile = document.querySelector('.status-file');
  var fileNames = { about: 'about.md', projects: 'projects.md', research: 'research.md', awards: 'awards.md' };

  if (sections.length && tabs.length && !reduceMotion) {
    var sectionObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var id = entry.target.id;
          tabs.forEach(function (t) { t.classList.toggle('active', t.dataset.section === id); });
          if (statusFile && fileNames[id]) statusFile.textContent = fileNames[id];
        }
      });
    }, { rootMargin: '-10% 0px -70% 0px' });
    sections.forEach(function (s) { sectionObs.observe(s); });
  }
})();
