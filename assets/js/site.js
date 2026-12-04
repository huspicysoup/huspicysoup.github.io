/* huspicysoup — interactions: language picker, theme, the spicy soup, the mini planet, the farm cat. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  /* ---------------------------------------------------------------- pixel art into the page */
  $$('[data-logo="mini"]').forEach(function (el) { el.innerHTML = PX.logoSVG(false); });
  $$('[data-logo="big"]').forEach(function (el) { el.innerHTML = PX.logoSVG(true); });
  $$('[data-icon]').forEach(function (el) { el.innerHTML = PX.iconSVG(el.getAttribute('data-icon')); });

  function flagHTML(code) {
    if (code === 'tc') return '<span class="flag flag--txt">繁</span>';
    return '<span class="flag">' + PX.flagSVG(code) + '</span>';
  }

  /* ---------------------------------------------------------------- language */
  var current = 'en';
  function t(key) { var d = STR[current] || {}; return d[key] != null ? d[key] : (STR.en[key] != null ? STR.en[key] : ''); }

  var langBtn = $('#langBtn'), langMenu = $('#langMenu');
  langMenu.innerHTML = LANGS.map(function (l) {
    return '<li role="option" tabindex="-1" data-code="' + l.code + '" lang="' + l.html + '">' + flagHTML(l.flag) +
      '<span class="lang__name">' + l.name + '</span><span class="lang__short">' + l.code.toUpperCase() + '</span></li>';
  }).join('');

  function applyLang(code, save) {
    var L = LANGS.filter(function (l) { return l.code === code; })[0] || LANGS[0];
    current = L.code;
    root.lang = L.html;
    $$('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    $$('[data-i18n-html]').forEach(function (el) { el.innerHTML = t(el.getAttribute('data-i18n-html')); });
    $$('[data-i18n-attr]').forEach(function (el) {
      el.getAttribute('data-i18n-attr').split(';').forEach(function (pair) {
        var p = pair.split(':'); if (p.length === 2) el.setAttribute(p[0], t(p[1]));
      });
    });
    $('#langFlag').outerHTML = flagHTML(L.flag).replace('class="flag', 'id="langFlag" class="flag');
    $('#langCode').textContent = L.short;
    $$('li', langMenu).forEach(function (li) { li.setAttribute('aria-selected', li.getAttribute('data-code') === L.code ? 'true' : 'false'); });
    if (save) {
      store('hs-lang', L.code);
      var url = new URL(location.href);
      if (L.code === 'en') url.searchParams.delete('lang'); else url.searchParams.set('lang', L.code);
      history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
  }

  function openMenu() {
    langMenu.hidden = false; langMenu.classList.add('is-open');
    langBtn.setAttribute('aria-expanded', 'true');
    var sel = $('li[aria-selected="true"]', langMenu) || $('li', langMenu);
    sel.focus();
  }
  function closeMenu(focusBtn) {
    if (langMenu.hidden) return;
    langMenu.hidden = true; langMenu.classList.remove('is-open');
    langBtn.setAttribute('aria-expanded', 'false');
    if (focusBtn) langBtn.focus();
  }
  langBtn.addEventListener('click', function (e) { e.stopPropagation(); langMenu.hidden ? openMenu() : closeMenu(); });
  langMenu.addEventListener('click', function (e) {
    var li = e.target.closest('li'); if (!li) return;
    applyLang(li.getAttribute('data-code'), true); closeMenu(true);
  });
  langMenu.addEventListener('keydown', function (e) {
    var items = $$('li', langMenu), i = items.indexOf(doc.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    else if (e.key === 'Home') { e.preventDefault(); items[0].focus(); }
    else if (e.key === 'End') { e.preventDefault(); items[items.length - 1].focus(); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (i >= 0) { applyLang(items[i].getAttribute('data-code'), true); closeMenu(true); } }
    else if (e.key === 'Escape' || e.key === 'Tab') { closeMenu(e.key === 'Escape'); }
  });
  doc.addEventListener('click', function (e) { if (!e.target.closest('#lang')) closeMenu(); });

  var pending = root.getAttribute('data-lang-pending');
  root.removeAttribute('data-lang-pending');
  applyLang(pending || 'en', false);

  /* ---------------------------------------------------------------- theme */
  var themeBtn = $('#themeBtn'), themeIcon = $('.px-icon', themeBtn);
  function setTheme(th, save) {
    root.setAttribute('data-theme', th);
    themeIcon.innerHTML = PX.iconSVG(th === 'dark' ? 'moon' : 'sun');
    var meta = $('meta[name="theme-color"]'); if (meta) meta.setAttribute('content', th === 'dark' ? '#0e0e0e' : '#f1f1ec');
    if (save) store('hs-theme', th);
  }
  setTheme(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark', false);
  themeBtn.addEventListener('click', function () { setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true); });

  /* ---------------------------------------------------------------- toast */
  var toastEl = $('#toast'), toastT;
  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }

  /* ---------------------------------------------------------------- receipt barcode (from the studio name) */
  (function () {
    var bc = $('#barcode'), s = 'HUSPICYSOUP*2026', html = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      for (var b = 0; b < 5; b++) {
        var bar = (c >> b) & 1 ? 4 : 2, gap = (c >> (b + 1)) & 1 ? 4 : 2;
        html += '<i style="width:' + bar + 'px;margin-right:' + gap + 'px"></i>';
      }
    }
    bc.innerHTML = html;
  })();

  /* ---------------------------------------------------------------- the spicy soup */
  var bowlBtn = $('#bowlBtn'), bowl = $('#bowl'), pop = $('#chefPop'), bars = $$('#spiceBar i'), lvlEl = $('#spiceLvl');
  var spice = 0, spicyTimer = null, secret = false;
  function drawSpice() {
    bars.forEach(function (b, i) { b.classList.toggle('on', i < spice); });
    lvlEl.textContent = spice + '/5';
    bowl.classList.toggle('sweaty', spice >= 3);
  }
  function goSpicy(ms) {
    root.classList.add('spicy');
    toast(t('chef.hot'));
    clearTimeout(spicyTimer);
    if (ms) spicyTimer = setTimeout(calm, ms);
  }
  function calm(quiet) {
    if (secret) return;
    root.classList.remove('spicy');
    spice = 0; drawSpice();
    if (!quiet) toast(t('chef.calm'));
  }
  bowlBtn.addEventListener('click', function (e) {
    if (root.classList.contains('spicy') && !secret) { clearTimeout(spicyTimer); calm(); return; }
    spice = Math.min(5, spice + 1); drawSpice();
    bowl.classList.remove('bump'); void bowl.offsetWidth; bowl.classList.add('bump');
    // chili particles from where it was tapped (or the middle for keyboard)
    var r = bowlBtn.getBoundingClientRect();
    var x = e.clientX ? e.clientX - r.left : r.width / 2, y = e.clientY ? e.clientY - r.top : r.height / 2;
    for (var i = 0; i < 4; i++) {
      var c = doc.createElement('span');
      c.className = 'chili';
      c.style.left = (x - 6 + (Math.random() * 40 - 20)) + 'px';
      c.style.top = (y - 6) + 'px';
      c.style.setProperty('--dx', Math.round(Math.random() * 80 - 40) + 'px');
      c.style.animationDelay = (i * 0.05) + 's';
      pop.appendChild(c);
      setTimeout(function (n) { n.remove(); }.bind(null, c), 1200);
    }
    var p = doc.createElement('span');
    p.className = 'plus'; p.textContent = '+1';
    p.style.left = (x + 14) + 'px'; p.style.top = (y - 30) + 'px';
    pop.appendChild(p); setTimeout(function () { p.remove(); }, 900);
    if (spice >= 5) goSpicy(9000);
  });
  drawSpice();
  // blink now and then
  (function blinkLoop() {
    setTimeout(function () {
      bowl.classList.add('blink');
      setTimeout(function () { bowl.classList.remove('blink'); blinkLoop(); }, 150);
    }, 2200 + Math.random() * 3200);
  })();
  // ↑↑↓↓←→←→BA: the secret menu (everything stays spicy)
  (function () {
    var code = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'], at = 0;
    doc.addEventListener('keydown', function (e) {
      var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      at = k === code[at] ? at + 1 : (k === code[0] ? 1 : 0);
      if (at === code.length) {
        at = 0; secret = !secret;
        if (secret) { spice = 5; drawSpice(); clearTimeout(spicyTimer); root.classList.add('spicy'); toast(t('secret')); }
        else calm(true);
      }
    });
  })();

  /* ---------------------------------------------------------------- dishes: tap to taste the colour (touch screens) */
  $$('.dish').forEach(function (d) {
    d.addEventListener('click', function () { d.classList.toggle('is-hot'); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); d.classList.toggle('is-hot'); } });
  });

  /* ---------------------------------------------------------------- mini planet (Pop a Planet!) */
  (function () {
    var cv = $('#toyCv'); if (!cv) return;
    var ctx = cv.getContext('2d'), W = 64, H = 64, CX = 32, CY = 29;
    var cells = new Uint8Array(W * H), depth = new Float32Array(W * H);
    var total = 0, broken = 0, coreHp = 0, balls = [], bits = [], boomT = 0, frame = 0;
    var dugEl = $('#toyDug'), ballsEl = $('#toyBalls'), boomEl = $('#toyBoom');
    var colors = { fg: '#fff', bg: '#000' }, visible = false, lastInput = -1e9, holdT = null;

    function readColors() {
      var cs = getComputedStyle(cv);
      colors.fg = cs.color;
      colors.bg = getComputedStyle(doc.body).backgroundColor;
      colors.hot = root.classList.contains('spicy') ? '#ff3b1f' : colors.fg;
    }
    function gen() {
      cells.fill(0); total = 0; broken = 0; balls.length = 0; coreHp = 6;
      var R = 22 + Math.random() * 3, p1 = Math.random() * 6.3, p2 = Math.random() * 6.3, k1 = 2 + (Math.random() * 3 | 0);
      for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
        var dx = x + 0.5 - CX, dy = y + 0.5 - CY, d = Math.sqrt(dx * dx + dy * dy), a = Math.atan2(dy, dx);
        var r = R + 1.8 * Math.sin(a * k1 + p1) + 1.1 * Math.sin(a * 5 + p2);
        if (d <= r) {
          var i = y * W + x;
          cells[i] = d < 3.4 ? 2 : 1; depth[i] = d / r;
          if (cells[i] === 1) total++;
        }
      }
    }
    function solid(x, y) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return 0; return cells[y * W + x]; }
    function launch(tx, ty) {
      var sx = CX + (Math.random() * 2 - 1), sy = H - 1.5;
      var dx = tx - sx, dy = ty - sy, l = Math.sqrt(dx * dx + dy * dy) || 1, sp = 0.9;
      balls.push({ x: sx, y: sy, vx: dx / l * sp, vy: dy / l * sp, life: 50, age: 0 });
      if (balls.length > 60) balls.shift();
    }
    function boom() {
      boomT = 70;
      for (var i = 0; i < W * H; i++) if (cells[i]) {
        if (Math.random() < 0.35) bits.push({ x: i % W, y: (i / W) | 0, vx: (Math.random() * 2 - 1) * 1.2, vy: -Math.random() * 1.6, t: 40 + Math.random() * 30 });
        cells[i] = 0;
      }
      balls.length = 0;
      boomEl.classList.remove('show'); void boomEl.offsetWidth; boomEl.classList.add('show');
    }
    function step() {
      frame++;
      if (boomT > 0 && --boomT === 0) gen();
      // demo mode: if nobody has touched it for a while, it plays itself
      if (!reduced && boomT === 0 && performance.now() - lastInput > 4000 && frame % 40 === 0) launch(10 + Math.random() * 44, 6 + Math.random() * 40);
      for (var b = balls.length - 1; b >= 0; b--) {
        var o = balls[b];
        for (var s = 0; s < 3; s++) {
          var nx = o.x + o.vx / 3, ny = o.y + o.vy / 3;
          if (nx < 0 || nx >= W) { o.vx = -o.vx; continue; }
          if (ny < 0) { o.vy = -o.vy; continue; }
          if (ny >= H) { o.vy = -Math.abs(o.vy); continue; }
          var c = solid(nx, ny);
          if (c) {
            var hx = solid(nx, o.y), hy = solid(o.x, ny);
            if (hx) o.vx = -o.vx;
            if (hy) o.vy = -o.vy;
            if (!hx && !hy) { o.vx = -o.vx; o.vy = -o.vy; }
            var ci = (ny | 0) * W + (nx | 0);
            if (c === 2) { if (--coreHp <= 0) { boom(); return; } }
            else {
              cells[ci] = 0; broken++; o.life--;
              if (bits.length < 200) bits.push({ x: nx | 0, y: ny | 0, vx: (Math.random() * 2 - 1) * 0.5, vy: -Math.random() * 0.6, t: 14 });
            }
            break;
          }
          o.x = nx; o.y = ny;
        }
        if (o.life <= 0 || ++o.age > 480) balls.splice(b, 1);
      }
      for (var k = bits.length - 1; k >= 0; k--) {
        var p = bits[k]; p.x += p.vx; p.y += p.vy; p.vy += 0.06;
        if (--p.t <= 0 || p.y > H) bits.splice(k, 1);
      }
    }
    function draw() {
      if (frame % 30 === 1) readColors();
      ctx.fillStyle = colors.bg; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = colors.fg;
      for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
        var c = cells[y * W + x]; if (!c) continue;
        if (c === 2) continue;
        var dp = depth[y * W + x];
        // layers: solid crust, then a 50% dither, then a sparse 25% dither towards the core
        if (dp > 0.72 || (dp > 0.42 ? (x + y) % 2 === 0 : (x % 2 === 0 && y % 2 === 0))) ctx.fillRect(x, y, 1, 1);
      }
      // core: blinks while it still has hits left
      if (boomT === 0) {
        ctx.fillStyle = (frame >> 4) % 2 ? colors.hot : colors.fg;
        for (var yy = -3; yy <= 3; yy++) for (var xx = -3; xx <= 3; xx++) if (cells[(CY + yy) * W + CX + xx] === 2) ctx.fillRect(CX + xx, CY + yy, 1, 1);
      }
      ctx.fillStyle = colors.fg;
      // launcher
      ctx.fillRect(CX - 2, H - 1, 5, 1); ctx.fillRect(CX - 1, H - 2, 3, 1);
      balls.forEach(function (o) { ctx.fillRect(o.x | 0, o.y | 0, 1, 1); });
      bits.forEach(function (p) { ctx.fillRect(p.x | 0, p.y | 0, 1, 1); });
      dugEl.textContent = total ? Math.min(100, Math.round(broken / total * 100)) + '%' : '0%';
      ballsEl.textContent = balls.length;
    }
    function loop() {
      if (!visible) return;
      step(); draw();
      requestAnimationFrame(loop);
    }
    function toCell(e) {
      var r = cv.getBoundingClientRect();
      return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
    }
    cv.addEventListener('pointerdown', function (e) {
      e.preventDefault(); lastInput = performance.now();
      if (boomT) return;
      var p = toCell(e); launch(p.x, p.y);
      clearInterval(holdT);
      holdT = setInterval(function () { lastInput = performance.now(); if (!boomT) launch(p.x + Math.random() * 4 - 2, p.y + Math.random() * 4 - 2); }, 140);
      cv.setPointerCapture && cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener('pointermove', function (e) { if (holdT) { var p = toCell(e); cv._p = p; } });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { cv.addEventListener(ev, function () { clearInterval(holdT); holdT = null; }); });

    gen(); readColors(); draw();
    new IntersectionObserver(function (es) {
      var was = visible; visible = es[0].isIntersecting;
      if (visible && !was) { readColors(); requestAnimationFrame(loop); }
    }).observe(cv);
  })();

  /* ---------------------------------------------------------------- the farm cat */
  (function () {
    var cat = $('#cat'), sprite = $('#catSprite'), walk = $('#catwalk'), coinsEl = $('#coins');
    if (!cat) return;
    var frames = [PX.catSVG(0), PX.catSVG(1)], f = 0, x = 0, dir = 1, coins = 0, visible = false, last = 0;
    sprite.innerHTML = frames[0];
    function tick(now) {
      if (!visible) return;
      if (!reduced && now - last > 160) {
        last = now;
        var max = walk.clientWidth - 96;
        x += dir * 6;
        if (x >= max) { x = max; dir = -1; }
        if (x <= 0) { x = 0; dir = 1; }
        f ^= 1; sprite.innerHTML = frames[f];
        cat.style.transform = 'translateX(' + x + 'px)';
        cat.classList.toggle('face-left', dir < 0);
      }
      requestAnimationFrame(tick);
    }
    if (reduced) { cat.style.transform = 'translateX(' + Math.max(0, (walk.clientWidth - 96) / 2) + 'px)'; }
    cat.addEventListener('click', function () {
      coins++; coinsEl.textContent = coins;
      cat.classList.remove('jump'); void cat.offsetWidth; cat.classList.add('jump');
      var c = doc.createElement('span');
      c.className = 'coin-pop'; c.innerHTML = '+' + (coins % 10 === 0 ? 10 : 1);
      c.style.left = (x + 40) + 'px'; c.style.top = '20px';
      walk.appendChild(c); setTimeout(function () { c.remove(); }, 900);
      if (coins % 10 === 0) { coins += 9; coinsEl.textContent = coins; }
    });
    new IntersectionObserver(function (es) {
      var was = visible; visible = es[0].isIntersecting;
      if (visible && !was) requestAnimationFrame(tick);
    }).observe(walk);
  })();

  /* ---------------------------------------------------------------- copy the email */
  $('#copyMail').addEventListener('click', function () {
    var mail = 'huspicysoup@gmail.com';
    var done = function () { toast(t('contact.copied')); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(mail).then(done, function () { prompt('', mail); });
    else prompt('', mail);
  });

  $('#year').textContent = new Date().getFullYear();
})();
