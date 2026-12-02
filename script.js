(function () {
  var yearEl = document.querySelector('[data-year-start]');
  if (yearEl) {
    var startYear = parseInt(yearEl.dataset.yearStart, 10);
    var now = new Date();
    var year = now.getFullYear() - startYear + (now.getMonth() >= 8 ? 1 : 0);
    var ordinals = ['First', 'Second', 'Third', 'Fourth'];
    if (year >= 1 && year <= 4) yearEl.textContent = ordinals[year - 1] + '-year';
  }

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

  // --- Canvas helpers ---

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function setupCanvas(canvas) {
    if (!canvas) return null;
    var dpr = window.devicePixelRatio || 1;
    var rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    var ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    return { ctx: ctx, w: rect.width, h: rect.height };
  }

  // ========================================
  // Hero: Neural Network visualization
  // ========================================
  var heroCanvas = document.getElementById('hero-canvas');
  var heroRAF = null;

  function initHero(canvas) {
    var setup = setupCanvas(canvas);
    if (!setup) return;
    var ctx = setup.ctx, W = setup.w, H = setup.h;

    var layers = [4, 7, 10, 10, 7, 4, 2];
    var nodes = [];
    var connections = [];
    var pulses = [];

    var padX = W * 0.12;
    var padY = H * 0.18;
    var layerSpacing = (W - padX * 2) / (layers.length - 1);

    for (var l = 0; l < layers.length; l++) {
      var count = layers[l];
      var x = padX + l * layerSpacing;
      var nodeSpacing = (H - padY * 2) / (count + 1);
      for (var n = 0; n < count; n++) {
        var y = padY + nodeSpacing * (n + 1);
        nodes.push({ x: x, y: y, layer: l, r: 3, glow: 0 });
      }
    }

    var nodeIndex = 0;
    for (var l = 0; l < layers.length - 1; l++) {
      var startIdx = 0;
      for (var i = 0; i < l; i++) startIdx += layers[i];
      var nextIdx = startIdx + layers[l];
      for (var a = startIdx; a < startIdx + layers[l]; a++) {
        for (var b = nextIdx; b < nextIdx + layers[l + 1]; b++) {
          connections.push({ from: a, to: b, weight: Math.random() * 0.4 + 0.1 });
        }
      }
    }

    var pulseTimer = 0;
    var pulseInterval = 90;

    function spawnPulse() {
      var startLayer0 = Math.floor(Math.random() * layers[0]);
      pulses.push({ node: startLayer0, layer: 0, t: 0, speed: 0.012 + Math.random() * 0.008 });
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);

      for (var i = 0; i < connections.length; i++) {
        var c = connections[i];
        var from = nodes[c.from];
        var to = nodes[c.to];
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.strokeStyle = 'rgba(88, 166, 255, ' + (c.weight * 0.15) + ')';
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }

      for (var i = nodes.length - 1; i >= 0; i--) {
        var nd = nodes[i];
        nd.glow *= 0.93;

        if (nd.glow > 0.05) {
          ctx.beginPath();
          ctx.arc(nd.x, nd.y, nd.r + 8, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(88, 166, 255, ' + (nd.glow * 0.3) + ')';
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(nd.x, nd.y, nd.r, 0, Math.PI * 2);
        var alpha = 0.25 + nd.glow * 0.75;
        ctx.fillStyle = 'rgba(88, 166, 255, ' + alpha + ')';
        ctx.fill();
      }

      if (!reducedMotion) {
        pulseTimer++;
        if (pulseTimer >= pulseInterval) {
          pulseTimer = 0;
          spawnPulse();
        }

        for (var i = pulses.length - 1; i >= 0; i--) {
          var p = pulses[i];
          p.t += p.speed;

          if (p.t >= 1) {
            nodes[p.node].glow = 1;
            if (p.layer < layers.length - 2) {
              var startIdx = 0;
              for (var k = 0; k <= p.layer; k++) startIdx += layers[k];
              var nextCount = layers[p.layer + 1];
              var target = startIdx + Math.floor(Math.random() * nextCount);
              p.node = target;
              p.layer++;
              p.t = 0;
            } else {
              nodes[p.node].glow = 1;
              pulses.splice(i, 1);
              continue;
            }
          }

          var fromNode = nodes[p.node];
          if (p.layer < layers.length - 1) {
            var startIdx = 0;
            for (var k = 0; k <= p.layer; k++) startIdx += layers[k];
            var nextCount = layers[p.layer + 1];
            var target = startIdx + Math.floor(Math.random() * nextCount);
            var toNode = nodes[target];
            var px = fromNode.x + (toNode.x - fromNode.x) * p.t;
            var py = fromNode.y + (toNode.y - fromNode.y) * p.t;
            ctx.beginPath();
            ctx.arc(px, py, 2.5, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(88, 166, 255, 0.8)';
            ctx.fill();
          }
        }

        heroRAF = requestAnimationFrame(draw);
      }
    }

    draw();
  }

  // ========================================
  // CFG Art (amber accent)
  // ========================================
  function drawCFG(canvas) {
    var setup = setupCanvas(canvas);
    if (!setup) return;
    var ctx = setup.ctx, W = setup.w, H = setup.h;

    var blocks = [];
    var cols = W < 600 ? 4 : 7;
    var rows = W < 600 ? 5 : 6;
    var bw = W / (cols + 1);
    var bh = H / (rows + 1.5);

    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        if (Math.random() > 0.55) continue;
        var x = bw * (c + 0.5) + (Math.random() - 0.5) * bw * 0.3;
        var y = bh * (r + 0.5) + (Math.random() - 0.5) * bh * 0.2;
        var w = bw * (0.5 + Math.random() * 0.3);
        var h = bh * (0.35 + Math.random() * 0.35);
        blocks.push({ x: x, y: y, w: w, h: h, row: r, col: c });
      }
    }

    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i];
      ctx.strokeStyle = 'rgba(240, 160, 64, 0.2)';
      ctx.lineWidth = 1;
      ctx.strokeRect(b.x, b.y, b.w, b.h);

      var lineCount = Math.floor(b.h / 6);
      for (var ln = 0; ln < lineCount; ln++) {
        var ly = b.y + 4 + ln * 5;
        if (ly > b.y + b.h - 3) break;
        var lw = b.w * (0.3 + Math.random() * 0.5);
        var lx = b.x + 3 + (ln === 0 ? 0 : Math.random() * 6);
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx + lw, ly);
        ctx.strokeStyle = 'rgba(240, 160, 64, ' + (0.08 + Math.random() * 0.1) + ')';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }

    for (var i = 0; i < blocks.length; i++) {
      var from = blocks[i];
      var candidates = blocks.filter(function (b) {
        return b.row > from.row && b.row <= from.row + 2 && Math.abs(b.col - from.col) <= 2;
      });
      if (candidates.length === 0) continue;

      var count = Math.min(candidates.length, 1 + Math.floor(Math.random() * 2));
      for (var j = 0; j < count; j++) {
        var to = candidates[Math.floor(Math.random() * candidates.length)];
        var sx = from.x + from.w / 2;
        var sy = from.y + from.h;
        var ex = to.x + to.w / 2;
        var ey = to.y;
        var cp1x = sx + (ex - sx) * 0.1;
        var cp1y = sy + (ey - sy) * 0.5;
        var cp2x = ex - (ex - sx) * 0.1;
        var cp2y = sy + (ey - sy) * 0.5;

        var grad = ctx.createLinearGradient(sx, sy, ex, ey);
        grad.addColorStop(0, 'rgba(240, 160, 64, 0.35)');
        grad.addColorStop(1, 'rgba(240, 160, 64, 0.08)');

        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, ex, ey);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.2;
        ctx.stroke();

        var angle = Math.atan2(ey - cp2y, ex - cp2x);
        var arrowLen = 6;
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - arrowLen * Math.cos(angle - 0.4), ey - arrowLen * Math.sin(angle - 0.4));
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - arrowLen * Math.cos(angle + 0.4), ey - arrowLen * Math.sin(angle + 0.4));
        ctx.strokeStyle = 'rgba(240, 160, 64, 0.3)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }

  // ========================================
  // Crystal Lattice (cyan accent)
  // ========================================
  function drawLattice(canvas) {
    var setup = setupCanvas(canvas);
    if (!setup) return;
    var ctx = setup.ctx, W = setup.w, H = setup.h;

    var spacing = W < 600 ? 36 : 44;
    var a1 = { x: spacing, y: 0 };
    var a2 = { x: spacing * 0.5, y: spacing * 0.866 };

    var atoms = [];
    var cols = Math.ceil(W / spacing) + 4;
    var rows = Math.ceil(H / (spacing * 0.866)) + 4;

    for (var r = -2; r < rows; r++) {
      for (var c = -2; c < cols; c++) {
        var x = c * a1.x + r * a2.x;
        var y = c * a1.y + r * a2.y;
        if (x > -spacing && x < W + spacing && y > -spacing && y < H + spacing) {
          atoms.push({ x: x, y: y, r: r, c: c, accent: Math.random() < 0.12 });
        }
      }
    }

    for (var i = 0; i < atoms.length; i++) {
      for (var j = i + 1; j < atoms.length; j++) {
        var dx = atoms[i].x - atoms[j].x;
        var dy = atoms[i].y - atoms[j].y;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < spacing * 1.15) {
          ctx.beginPath();
          ctx.moveTo(atoms[i].x, atoms[i].y);
          ctx.lineTo(atoms[j].x, atoms[j].y);
          ctx.strokeStyle = 'rgba(86, 212, 200, 0.12)';
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }
    }

    for (var i = 0; i < atoms.length; i++) {
      var a = atoms[i];
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.accent ? 3.5 : 2, 0, Math.PI * 2);

      if (a.accent) {
        ctx.fillStyle = 'rgba(86, 212, 200, 0.6)';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(a.x, a.y, 8, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(86, 212, 200, 0.08)';
        ctx.fill();

        var angle = Math.random() * Math.PI * 2;
        var len = 12 + Math.random() * 10;
        var ex = a.x + Math.cos(angle) * len;
        var ey = a.y + Math.sin(angle) * len;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(ex, ey);
        ctx.strokeStyle = 'rgba(86, 212, 200, 0.5)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        var arrowLen = 4;
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - arrowLen * Math.cos(angle - 0.5), ey - arrowLen * Math.sin(angle - 0.5));
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - arrowLen * Math.cos(angle + 0.5), ey - arrowLen * Math.sin(angle + 0.5));
        ctx.strokeStyle = 'rgba(86, 212, 200, 0.5)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(86, 212, 200, 0.2)';
        ctx.fill();
      }
    }
  }

  // ========================================
  // Typed Tagline
  // ========================================
  function initTyped() {
    var container = document.querySelector('.typed-container');
    var cursor = document.querySelector('.typed-cursor');
    if (!container) return;

    var segments = [
      { text: 'Undefined behaviour, ', bright: false },
      { text: 'defined results.', bright: true }
    ];

    var full = '';
    var spans = [];
    for (var i = 0; i < segments.length; i++) {
      full += segments[i].text;
      spans.push(segments[i]);
    }

    var charIndex = 0;
    var totalChars = full.length;

    if (reducedMotion) {
      var html = '';
      for (var i = 0; i < segments.length; i++) {
        if (segments[i].bright) {
          html += '<span class="typed-bright">' + segments[i].text + '</span>';
        } else {
          html += segments[i].text;
        }
      }
      container.innerHTML = html;
      if (cursor) cursor.style.display = 'none';
      return;
    }

    function type() {
      if (charIndex >= totalChars) {
        if (cursor) cursor.style.display = '';
        return;
      }

      charIndex++;
      var html = '';
      var pos = 0;
      for (var i = 0; i < segments.length; i++) {
        var seg = segments[i];
        var segStart = pos;
        var segEnd = pos + seg.text.length;
        var visEnd = Math.min(charIndex, segEnd);
        var visText = seg.text.substring(0, visEnd - segStart);

        if (visText.length > 0) {
          if (seg.bright) {
            html += '<span class="typed-bright">' + visText + '</span>';
          } else {
            html += visText;
          }
        }
        pos = segEnd;
        if (charIndex <= segEnd) break;
      }
      container.innerHTML = html;

      var delay = 45 + Math.random() * 35;
      if (full[charIndex - 1] === ',') delay += 200;
      setTimeout(type, delay);
    }

    setTimeout(type, 800);
  }

  // ========================================
  // Project Hover Art
  // ========================================
  function initProjectArt() {
    var projects = document.querySelectorAll('.project[data-art]');
    projects.forEach(function (proj) {
      var artType = proj.dataset.art;
      var canvas = proj.querySelector('.project-art');
      if (!canvas) return;
      drawProjectThumb(canvas, artType);
    });
  }

  function drawProjectThumb(canvas, type) {
    var setup = setupCanvas(canvas);
    if (!setup) return;
    var ctx = setup.ctx, W = setup.w, H = setup.h;

    var drawers = {
      tree: drawTree,
      hex: drawHex,
      network: drawNetwork,
      lattice: drawMiniLattice,
      branches: drawBranches,
      spark: drawSpark
    };

    if (drawers[type]) drawers[type](ctx, W, H);
  }

  function drawTree(ctx, W, H) {
    function branch(x, y, angle, depth, len) {
      if (depth <= 0 || len < 2) return;
      var ex = x + Math.cos(angle) * len;
      var ey = y + Math.sin(angle) * len;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(ex, ey);
      ctx.strokeStyle = 'rgba(88, 166, 255, ' + (0.15 + depth * 0.06) + ')';
      ctx.lineWidth = depth * 0.4;
      ctx.stroke();
      branch(ex, ey, angle - 0.4 - Math.random() * 0.3, depth - 1, len * 0.72);
      branch(ex, ey, angle + 0.4 + Math.random() * 0.3, depth - 1, len * 0.72);
    }
    branch(W / 2, H * 0.92, -Math.PI / 2, 8, H * 0.18);
  }

  function drawHex(ctx, W, H) {
    var size = 10;
    var hSpacing = size * 1.75;
    var vSpacing = size * 1.5;
    for (var row = 0; row < H / vSpacing + 1; row++) {
      for (var col = 0; col < W / hSpacing + 1; col++) {
        var x = col * hSpacing + (row % 2) * hSpacing * 0.5;
        var y = row * vSpacing;
        ctx.beginPath();
        for (var i = 0; i < 6; i++) {
          var a = Math.PI / 3 * i - Math.PI / 6;
          var px = x + size * Math.cos(a);
          var py = y + size * Math.sin(a);
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.strokeStyle = 'rgba(240, 160, 64, ' + (0.08 + Math.random() * 0.12) + ')';
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }
    }
  }

  function drawNetwork(ctx, W, H) {
    var pts = [];
    for (var i = 0; i < 20; i++) {
      pts.push({ x: Math.random() * W, y: Math.random() * H });
    }
    for (var i = 0; i < pts.length; i++) {
      for (var j = i + 1; j < pts.length; j++) {
        var dx = pts[i].x - pts[j].x;
        var dy = pts[i].y - pts[j].y;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d < W * 0.6) {
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[j].x, pts[j].y);
          ctx.strokeStyle = 'rgba(88, 166, 255, ' + (0.05 + (1 - d / (W * 0.6)) * 0.15) + ')';
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
      ctx.beginPath();
      ctx.arc(pts[i].x, pts[i].y, 1.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(88, 166, 255, 0.4)';
      ctx.fill();
    }
  }

  function drawMiniLattice(ctx, W, H) {
    var sp = 14;
    for (var r = 0; r < H / sp + 1; r++) {
      for (var c = 0; c < W / sp + 1; c++) {
        var x = c * sp + (r % 2) * sp * 0.5;
        var y = r * sp * 0.866;
        ctx.beginPath();
        ctx.arc(x, y, 1, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(86, 212, 200, ' + (0.15 + Math.random() * 0.15) + ')';
        ctx.fill();
      }
    }
  }

  function drawBranches(ctx, W, H) {
    for (var i = 0; i < 5; i++) {
      var y = H * 0.15 + (H * 0.7 / 5) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.strokeStyle = 'rgba(88, 166, 255, 0.08)';
      ctx.lineWidth = 0.5;
      ctx.stroke();

      var dots = 2 + Math.floor(Math.random() * 3);
      for (var d = 0; d < dots; d++) {
        var dx = W * 0.15 + Math.random() * W * 0.7;
        ctx.beginPath();
        ctx.arc(dx, y, 2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(88, 166, 255, 0.3)';
        ctx.fill();
      }
    }

    for (var i = 0; i < 3; i++) {
      var fromBranch = Math.floor(Math.random() * 4);
      var fromY = H * 0.15 + (H * 0.7 / 5) * fromBranch;
      var toY = fromY + H * 0.7 / 5;
      var x = W * 0.3 + Math.random() * W * 0.4;
      ctx.beginPath();
      ctx.moveTo(x, fromY);
      ctx.bezierCurveTo(x + 8, fromY + (toY - fromY) * 0.3, x + 8, toY - (toY - fromY) * 0.3, x, toY);
      ctx.strokeStyle = 'rgba(240, 160, 64, 0.2)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
  }

  function drawSpark(ctx, W, H) {
    var points = [];
    var count = 30;
    for (var i = 0; i < count; i++) {
      var x = (W / count) * i;
      var y = H * 0.5 + Math.sin(i * 0.5) * H * 0.15 + (Math.random() - 0.5) * H * 0.15;
      points.push({ x: x, y: y });
    }

    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (var i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.strokeStyle = 'rgba(86, 212, 200, 0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fillStyle = 'rgba(86, 212, 200, 0.03)';
    ctx.fill();
  }

  // ========================================
  // Scroll Parallax for scene canvases
  // ========================================
  function initParallax() {
    if (reducedMotion) return;

    var scenes = document.querySelectorAll('.scene-canvas');
    if (!scenes.length) return;

    var ticking = false;

    function update() {
      var scrollY = window.scrollY;
      var vh = window.innerHeight;
      scenes.forEach(function (canvas) {
        var rect = canvas.parentElement.getBoundingClientRect();
        var center = rect.top + rect.height / 2;
        var offset = (center - vh / 2) / vh;
        var shift = offset * -20;
        canvas.style.transform = 'translateY(' + shift + 'px)';
      });
      ticking = false;
    }

    window.addEventListener('scroll', function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }, { passive: true });

    update();
  }

  // ========================================
  // Init all
  // ========================================
  var cfgCanvas = document.getElementById('cfg-canvas');
  var latticeCanvas = document.getElementById('lattice-canvas');

  if (heroCanvas) initHero(heroCanvas);
  if (cfgCanvas) drawCFG(cfgCanvas);
  if (latticeCanvas) drawLattice(latticeCanvas);
  initTyped();
  initProjectArt();
  initParallax();

  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (heroRAF) cancelAnimationFrame(heroRAF);
      if (heroCanvas) initHero(heroCanvas);
      if (cfgCanvas) drawCFG(cfgCanvas);
      if (latticeCanvas) drawLattice(latticeCanvas);
      initProjectArt();
    }, 200);
  });
})();
