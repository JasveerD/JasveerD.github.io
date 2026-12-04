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
  // Interludes: animated canvas visualizations
  // ========================================
  var interludeCleanups = [];

  function initInterludes() {
    interludeCleanups.forEach(function (fn) { fn(); });
    interludeCleanups = [];
    document.querySelectorAll('.interlude-canvas').forEach(function (canvas) {
      var type = canvas.dataset.type;
      var cleanup = null;
      if (type === 'tiling') cleanup = initTilingViz(canvas);
      else if (type === 'lattice') cleanup = initLatticeViz(canvas);
      if (cleanup) interludeCleanups.push(cleanup);
    });
  }

  function initTilingViz(canvas) {
    var setup = setupCanvas(canvas);
    if (!setup) return null;
    var ctx = setup.ctx, W = setup.w, H = setup.h;

    if (reducedMotion) {
      drawStaticTiles(ctx, W, H);
      return null;
    }

    var cellSize = 5, gap = 3, step = cellSize + gap, tileSize = 6;
    var cols = Math.floor(W / step);
    var rows = Math.floor(H / step);
    var offsetX = (W - cols * step + gap) / 2;
    var offsetY = (H - rows * step + gap) / 2;
    var grid = new Float32Array(rows * cols);
    var tileCols = Math.ceil(cols / tileSize);
    var tileRows = Math.ceil(rows / tileSize);
    var tileIndex = 0, cellIndex = 0;
    var visible = false, animId = null, stopped = false;

    var observer = new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible && !animId && !stopped) tick();
    }, { threshold: 0 });
    observer.observe(canvas);

    function tick() {
      if (!visible || stopped) { animId = null; return; }

      for (var i = 0; i < 3; i++) {
        var tileRow = Math.floor(tileIndex / tileCols);
        var tileCol = tileIndex % tileCols;
        var localRow = Math.floor(cellIndex / tileSize);
        var localCol = cellIndex % tileSize;
        var r = tileRow * tileSize + localRow;
        var c = tileCol * tileSize + localCol;
        if (r < rows && c < cols) grid[r * cols + c] = 1.0;
        cellIndex++;
        if (cellIndex >= tileSize * tileSize) {
          cellIndex = 0;
          tileIndex = (tileIndex + 1) % (tileCols * tileRows);
        }
      }

      for (var i = 0; i < grid.length; i++) grid[i] *= 0.987;

      ctx.clearRect(0, 0, W, H);

      ctx.lineWidth = 0.5;
      ctx.strokeStyle = 'rgba(240, 160, 64, 0.04)';
      for (var tr = 0; tr <= tileRows; tr++) {
        var y = offsetY + tr * tileSize * step - gap / 2;
        ctx.beginPath();
        ctx.moveTo(offsetX, y);
        ctx.lineTo(offsetX + cols * step, y);
        ctx.stroke();
      }
      for (var tc = 0; tc <= tileCols; tc++) {
        var x = offsetX + tc * tileSize * step - gap / 2;
        ctx.beginPath();
        ctx.moveTo(x, offsetY);
        ctx.lineTo(x, offsetY + rows * step);
        ctx.stroke();
      }

      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          var val = grid[r * cols + c];
          if (val < 0.015) continue;
          var x = offsetX + c * step;
          var y = offsetY + r * step;
          ctx.fillStyle = 'rgba(240, 160, 64, ' + (val * 0.7) + ')';
          ctx.fillRect(x, y, cellSize, cellSize);
          if (val > 0.6) {
            ctx.fillStyle = 'rgba(240, 160, 64, ' + (val * 0.12) + ')';
            ctx.fillRect(x - 2, y - 2, cellSize + 4, cellSize + 4);
          }
        }
      }

      animId = requestAnimationFrame(tick);
    }

    return function () {
      stopped = true;
      if (animId) cancelAnimationFrame(animId);
      observer.disconnect();
    };
  }

  function drawStaticTiles(ctx, W, H) {
    var cellSize = 5, gap = 3, step = cellSize + gap, tileSize = 6;
    var cols = Math.floor(W / step), rows = Math.floor(H / step);
    var offsetX = (W - cols * step + gap) / 2, offsetY = (H - rows * step + gap) / 2;
    var tileCols = Math.ceil(cols / tileSize);
    var tiles = [0, 3, 7, 12, 18];
    for (var t = 0; t < tiles.length; t++) {
      var ti = tiles[t];
      var tileRow = Math.floor(ti / tileCols);
      var tileCol = ti % tileCols;
      for (var lr = 0; lr < tileSize; lr++) {
        for (var lc = 0; lc < tileSize; lc++) {
          var r = tileRow * tileSize + lr;
          var c = tileCol * tileSize + lc;
          if (r >= rows || c >= cols) continue;
          ctx.fillStyle = 'rgba(240, 160, 64, ' + (0.1 + (t % 3) * 0.08) + ')';
          ctx.fillRect(offsetX + c * step, offsetY + r * step, cellSize, cellSize);
        }
      }
    }
  }

  function initLatticeViz(canvas) {
    var setup = setupCanvas(canvas);
    if (!setup) return null;
    var ctx = setup.ctx, W = setup.w, H = setup.h;

    if (reducedMotion) {
      drawStaticLattice(ctx, W, H);
      return null;
    }

    var ax = 52, by = 40;
    var atoms = [];
    for (var row = -1; row <= Math.ceil(H / by) + 1; row++) {
      for (var col = -1; col <= Math.ceil(W / ax) + 1; col++) {
        var bx = col * ax, bxy = row * by;
        atoms.push({ x: bx, y: bxy, type: 0, r: 2.5 });
        atoms.push({ x: bx + ax * 0.5, y: bxy + by * 0.3, type: 1, r: 2 });
        atoms.push({ x: bx + ax * 0.25, y: bxy + by * 0.65, type: 2, r: 1.5 });
        atoms.push({ x: bx + ax * 0.75, y: bxy + by * 0.65, type: 2, r: 1.5 });
      }
    }

    var bonds = [];
    var bondDist = ax * 0.6;
    for (var i = 0; i < atoms.length; i++) {
      for (var j = i + 1; j < atoms.length; j++) {
        var dx = atoms[j].x - atoms[i].x;
        var dy = atoms[j].y - atoms[i].y;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d < bondDist && d > 4) {
          bonds.push({ from: i, to: j, dx: dx, dy: dy, d: d });
        }
      }
    }

    var particles = [];
    var maxParticles = 70;
    var visible = false, animId = null, stopped = false;

    var observer = new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible && !animId && !stopped) tick();
    }, { threshold: 0 });
    observer.observe(canvas);

    function tick() {
      if (!visible || stopped) { animId = null; return; }

      if (particles.length < maxParticles && Math.random() < 0.2) {
        var bond = bonds[Math.floor(Math.random() * bonds.length)];
        var angle = Math.atan2(bond.dy, bond.dx);
        var absSin = Math.abs(Math.sin(angle));
        var speed, brightness;
        if (absSin > 0.7) {
          speed = 0.012 + Math.random() * 0.008;
          brightness = 0.9;
        } else if (Math.abs(Math.cos(angle)) > 0.7) {
          speed = 0.006 + Math.random() * 0.004;
          brightness = 0.5;
        } else {
          speed = 0.003 + Math.random() * 0.002;
          brightness = 0.3;
        }
        particles.push({ bond: bond, t: 0, speed: speed, brightness: brightness });
      }

      ctx.clearRect(0, 0, W, H);

      ctx.lineWidth = 0.5;
      ctx.strokeStyle = 'rgba(86, 212, 200, 0.06)';
      for (var i = 0; i < bonds.length; i++) {
        var b = bonds[i];
        ctx.beginPath();
        ctx.moveTo(atoms[b.from].x, atoms[b.from].y);
        ctx.lineTo(atoms[b.to].x, atoms[b.to].y);
        ctx.stroke();
      }

      var atomAlphas = [0.2, 0.12, 0.06];
      for (var i = 0; i < atoms.length; i++) {
        var a = atoms[i];
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(86, 212, 200, ' + atomAlphas[a.type] + ')';
        ctx.fill();
      }

      for (var i = particles.length - 1; i >= 0; i--) {
        var p = particles[i];
        p.t += p.speed;
        if (p.t >= 1) { particles.splice(i, 1); continue; }

        var from = atoms[p.bond.from];
        var to = atoms[p.bond.to];
        var px = from.x + (to.x - from.x) * p.t;
        var py = from.y + (to.y - from.y) * p.t;

        for (var tr = 2; tr >= 0; tr--) {
          var tt = p.t - tr * p.speed * 2.5;
          if (tt < 0) continue;
          var tx = from.x + (to.x - from.x) * tt;
          var ty = from.y + (to.y - from.y) * tt;
          ctx.beginPath();
          ctx.arc(tx, ty, 1.5 - tr * 0.3, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(86, 212, 200, ' + (p.brightness * (1 - tr / 3) * 0.5) + ')';
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(px, py, 2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(86, 212, 200, ' + (p.brightness * 0.7) + ')';
        ctx.fill();
      }

      animId = requestAnimationFrame(tick);
    }

    return function () {
      stopped = true;
      if (animId) cancelAnimationFrame(animId);
      observer.disconnect();
    };
  }

  function drawStaticLattice(ctx, W, H) {
    var ax = 52, by = 40;
    var atomAlphas = [0.15, 0.1, 0.05];
    var atomRadii = [2.5, 2, 1.5];
    for (var row = -1; row <= Math.ceil(H / by) + 1; row++) {
      for (var col = -1; col <= Math.ceil(W / ax) + 1; col++) {
        var pts = [
          { x: col * ax, y: row * by, t: 0 },
          { x: col * ax + ax * 0.5, y: row * by + by * 0.3, t: 1 },
          { x: col * ax + ax * 0.25, y: row * by + by * 0.65, t: 2 },
          { x: col * ax + ax * 0.75, y: row * by + by * 0.65, t: 2 }
        ];
        for (var p = 0; p < pts.length; p++) {
          ctx.beginPath();
          ctx.arc(pts[p].x, pts[p].y, atomRadii[pts[p].t], 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(86, 212, 200, ' + atomAlphas[pts[p].t] + ')';
          ctx.fill();
        }
      }
    }
  }

  // ========================================
  // Init all
  // ========================================
  if (heroCanvas) initHero(heroCanvas);
  initTyped();
  initProjectArt();
  initInterludes();

  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (heroRAF) cancelAnimationFrame(heroRAF);
      if (heroCanvas) initHero(heroCanvas);
      initProjectArt();
      initInterludes();
    }, 200);
  });
})();
