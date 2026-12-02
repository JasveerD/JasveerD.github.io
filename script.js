(function () {
  // Dynamic year
  var yearEl = document.querySelector('[data-year-start]');
  if (yearEl) {
    var startYear = parseInt(yearEl.dataset.yearStart, 10);
    var now = new Date();
    var year = now.getFullYear() - startYear + (now.getMonth() >= 8 ? 1 : 0);
    var ordinals = ['First', 'Second', 'Third', 'Fourth'];
    if (year >= 1 && year <= 4) yearEl.textContent = ordinals[year - 1] + '-year';
  }

  // Sidebar scroll tracking
  var sections = document.querySelectorAll('main > section[id]');
  var navLinks = document.querySelectorAll('.nav-link[data-section]');
  if (sections.length && navLinks.length) {
    var sectionObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var id = entry.target.id;
          navLinks.forEach(function (link) {
            link.classList.toggle('active', link.dataset.section === id);
          });
        }
      });
    }, { rootMargin: '-10% 0px -70% 0px' });
    sections.forEach(function (s) { sectionObs.observe(s); });
  }

  // Mobile menu
  var sidebar = document.querySelector('.sidebar');
  var overlay = document.querySelector('.sidebar-overlay');
  var toggle = document.querySelector('.menu-toggle');
  if (toggle && sidebar) {
    toggle.addEventListener('click', function () {
      sidebar.classList.toggle('open');
      if (overlay) overlay.classList.toggle('open');
    });
    if (overlay) {
      overlay.addEventListener('click', function () {
        sidebar.classList.remove('open');
        overlay.classList.remove('open');
      });
    }
    navLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        if (window.innerWidth <= 768) {
          sidebar.classList.remove('open');
          if (overlay) overlay.classList.remove('open');
        }
      });
    });
  }

  // --- Generative Art ---

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function setupCanvas(canvas) {
    if (!canvas) return null;
    var dpr = window.devicePixelRatio || 1;
    var rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    var ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    return { ctx: ctx, w: rect.width, h: rect.height };
  }

  // ========================================
  // Hero: animated particle constellation
  // ========================================
  var heroCanvas = document.getElementById('hero-canvas');
  var heroRAF = null;

  function initHero(canvas) {
    var setup = setupCanvas(canvas);
    if (!setup) return;
    var ctx = setup.ctx, W = setup.w, H = setup.h;

    var count = W < 600 ? 50 : 100;
    var maxDist = W < 600 ? 120 : 160;
    var particles = [];

    for (var i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.25,
        vy: (Math.random() - 0.5) * 0.25,
        r: Math.random() * 1.5 + 0.5
      });
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);

      // Connections
      for (var i = 0; i < count; i++) {
        for (var j = i + 1; j < count; j++) {
          var dx = particles[i].x - particles[j].x;
          var dy = particles[i].y - particles[j].y;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < maxDist) {
            var alpha = (1 - dist / maxDist);
            var bright = (i + j) % 7 === 0;
            ctx.beginPath();
            if (bright) {
              ctx.strokeStyle = 'rgba(88, 166, 255, ' + (alpha * 0.35) + ')';
              ctx.lineWidth = 0.8;
            } else {
              ctx.strokeStyle = 'rgba(201, 209, 217, ' + (alpha * 0.12) + ')';
              ctx.lineWidth = 0.5;
            }
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }

      // Dots
      for (var i = 0; i < count; i++) {
        var p = particles[i];
        ctx.beginPath();
        if (i % 8 === 0) {
          ctx.fillStyle = 'rgba(88, 166, 255, 0.7)';
          ctx.arc(p.x, p.y, p.r * 1.5, 0, Math.PI * 2);
        } else {
          ctx.fillStyle = 'rgba(201, 209, 217, 0.4)';
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        }
        ctx.fill();

        if (!reducedMotion) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0 || p.x > W) p.vx *= -1;
          if (p.y < 0 || p.y > H) p.vy *= -1;
        }
      }

      if (!reducedMotion) heroRAF = requestAnimationFrame(draw);
    }

    draw();
  }

  // ========================================
  // Flow field
  // ========================================
  function drawFlowField(canvas) {
    var setup = setupCanvas(canvas);
    if (!setup) return;
    var ctx = setup.ctx, W = setup.w, H = setup.h;

    function angle(x, y) {
      return Math.sin(x * 0.008 + y * 0.004) * Math.PI
           + Math.cos(y * 0.006 - x * 0.003) * Math.PI * 0.5
           + Math.sin((x + y) * 0.005) * Math.PI * 0.3;
    }

    var curves = W < 600 ? 1500 : 3000;
    var steps = 60;
    var stepLen = 2.5;

    for (var c = 0; c < curves; c++) {
      var x = Math.random() * W;
      var y = Math.random() * H;

      ctx.beginPath();
      ctx.moveTo(x, y);

      for (var s = 0; s < steps; s++) {
        var a = angle(x, y);
        x += Math.cos(a) * stepLen;
        y += Math.sin(a) * stepLen;
        if (x < -10 || x > W + 10 || y < -10 || y > H + 10) break;
        ctx.lineTo(x, y);
      }

      var isAccent = c % 10 === 0;
      if (isAccent) {
        ctx.strokeStyle = 'rgba(88, 166, 255, 0.18)';
        ctx.lineWidth = 1.2;
      } else {
        ctx.strokeStyle = 'rgba(201, 209, 217, ' + (0.025 + Math.random() * 0.05) + ')';
        ctx.lineWidth = 0.6;
      }
      ctx.stroke();
    }
  }

  // ========================================
  // Contour map (marching squares)
  // ========================================
  function drawContours(canvas) {
    var setup = setupCanvas(canvas);
    if (!setup) return;
    var ctx = setup.ctx, W = setup.w, H = setup.h;

    function field(x, y) {
      return Math.cos(x * 2.2) * Math.cos(y * 2.2)
           + 0.4 * Math.sin(x * 1.3 + y * 0.8)
           + 0.3 * Math.cos(y * 3.5)
           + 0.2 * Math.sin(x * 4.0 - y * 2.0);
    }

    var res = 2;
    var gridW = Math.ceil(W / res);
    var gridH = Math.ceil(H / res);
    var xScale = 10 / W;
    var yScale = 6 / H;

    var grid = [];
    for (var gy = 0; gy <= gridH; gy++) {
      grid[gy] = [];
      for (var gx = 0; gx <= gridW; gx++) {
        grid[gy][gx] = field(gx * res * xScale - 5, gy * res * yScale - 3);
      }
    }

    var levels = [];
    for (var l = -1.5; l <= 1.5; l += 0.1) levels.push(l);

    for (var li = 0; li < levels.length; li++) {
      var level = levels[li];
      var intensity = Math.abs(level) < 0.3 ? 0.3 : 0.12;
      var isAccent = li % 6 === 0;

      if (isAccent) {
        ctx.strokeStyle = 'rgba(88, 166, 255, 0.4)';
        ctx.lineWidth = 1.2;
      } else {
        ctx.strokeStyle = 'rgba(201, 209, 217, ' + (intensity * 1.8) + ')';
        ctx.lineWidth = 0.5;
      }

      for (var gy = 0; gy < gridH; gy++) {
        for (var gx = 0; gx < gridW; gx++) {
          var tl = grid[gy][gx];
          var tr = grid[gy][gx + 1];
          var br = grid[gy + 1][gx + 1];
          var bl = grid[gy + 1][gx];

          var edges = [];
          if ((tl >= level) !== (tr >= level)) {
            var t = (level - tl) / (tr - tl);
            edges.push({ x: (gx + t) * res, y: gy * res });
          }
          if ((tr >= level) !== (br >= level)) {
            var t = (level - tr) / (br - tr);
            edges.push({ x: (gx + 1) * res, y: (gy + t) * res });
          }
          if ((bl >= level) !== (br >= level)) {
            var t = (level - bl) / (br - bl);
            edges.push({ x: (gx + t) * res, y: (gy + 1) * res });
          }
          if ((tl >= level) !== (bl >= level)) {
            var t = (level - tl) / (bl - tl);
            edges.push({ x: gx * res, y: (gy + t) * res });
          }

          if (edges.length === 2) {
            ctx.beginPath();
            ctx.moveTo(edges[0].x, edges[0].y);
            ctx.lineTo(edges[1].x, edges[1].y);
            ctx.stroke();
          } else if (edges.length === 4) {
            ctx.beginPath();
            ctx.moveTo(edges[0].x, edges[0].y);
            ctx.lineTo(edges[2].x, edges[2].y);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(edges[1].x, edges[1].y);
            ctx.lineTo(edges[3].x, edges[3].y);
            ctx.stroke();
          }
        }
      }
    }
  }

  // ========================================
  // Init
  // ========================================
  var flowCanvas = document.getElementById('flow-canvas');
  var contourCanvas = document.getElementById('contour-canvas');

  if (heroCanvas) initHero(heroCanvas);
  if (flowCanvas) drawFlowField(flowCanvas);
  if (contourCanvas) drawContours(contourCanvas);

  // Resize
  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (heroRAF) cancelAnimationFrame(heroRAF);
      if (heroCanvas) initHero(heroCanvas);
      if (flowCanvas) drawFlowField(flowCanvas);
      if (contourCanvas) drawContours(contourCanvas);
    }, 200);
  });
})();
