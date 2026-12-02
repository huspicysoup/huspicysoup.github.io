/* huspicysoup — site interactions. Vanilla JS, no dependencies. */
(() => {
  "use strict";

  // ───────────────────────── helpers ─────────────────────────
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[(Math.random() * a.length) | 0];
  const TAU = Math.PI * 2;
  // ?motion=1 forces full motion (for testing on machines with "reduce motion" switched on)
  const forceMotion = /[?&]motion=1\b/.test(location.search);
  if (forceMotion) document.documentElement.classList.add("force-motion");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches && !forceMotion;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const DPR = () => Math.min(2, window.devicePixelRatio || 1);
  const MONO = '"JetBrains Mono", ui-monospace, Menlo, monospace';
  const GLYPHS = "!<>-_\\/[]{}=+*^?#$%&@01";

  const hash = (x, y) => {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  // value noise, optionally periodic in x
  const noise = (x, y, px = 0) => {
    const ix = Math.floor(x), iy = Math.floor(y), fx = smooth(x - ix), fy = smooth(y - iy);
    const w = i => (px ? ((i % px) + px) % px : i);
    const a = hash(w(ix), iy), b = hash(w(ix + 1), iy), c = hash(w(ix), iy + 1), d = hash(w(ix + 1), iy + 1);
    return lerp(lerp(a, b, fx), lerp(c, d, fx), fy);
  };
  const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const rgbStr = (c, a = 1) => (a >= 1 ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`);
  // 10 shades of a colour, from near-black to the colour itself
  const ramp = (hex, base = [9, 10, 14]) => {
    const c = hexRgb(hex);
    return Array.from({ length: 10 }, (_, i) => rgbStr(c.map((v, k) => lerp(base[k], v, 0.18 + 0.82 * (i / 9)))));
  };
  const CHARS = " .:-=+*#%@";

  // one rAF loop for everything
  const ticks = new Set();
  let lastT = performance.now(), scrollY = window.scrollY, vh = innerHeight, vw = innerWidth;
  const loop = now => {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    scrollY = window.scrollY;
    for (const f of ticks) f(dt, now / 1000);
    requestAnimationFrame(loop);
  };
  addEventListener("resize", () => { vh = innerHeight; vw = innerWidth; }, { passive: true });

  const inView = (el, cb, opts = {}) => {
    const io = new IntersectionObserver(es => es.forEach(e => cb(e.isIntersecting, e)), opts);
    io.observe(el);
    return io;
  };
  const sectionProgress = el => {
    const r = el.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - vh));
  };

  // fit a canvas to its CSS size
  const fitCanvas = (cv, ctx) => {
    const r = cv.getBoundingClientRect(), d = DPR();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) {
      cv.width = Math.round(w * d); cv.height = Math.round(h * d);
    }
    ctx.setTransform(d, 0, 0, d, 0, 0);
    return { w, h };
  };

  // ───────────────────────── scramble text ─────────────────────────
  const scramble = (el, dur = 900) => {
    const final = el.dataset.text || el.textContent;
    el.dataset.text = final;
    if (reduced) { el.textContent = final; return Promise.resolve(); }
    return new Promise(res => {
      const t0 = performance.now();
      const step = now => {
        const p = clamp((now - t0) / dur);
        let out = "";
        for (let i = 0; i < final.length; i++) {
          const ch = final[i];
          const at = i / final.length;
          if (ch === " " || p > at * 0.75 + 0.25) out += ch;
          else if (p > at * 0.75 - 0.1) out += pick(GLYPHS);
          else out += " ";
        }
        el.textContent = out;
        if (p < 1) requestAnimationFrame(step); else { el.textContent = final; res(); }
      };
      requestAnimationFrame(step);
    });
  };

  // ───────────────────────── boot / intro imprint ─────────────────────────
  const boot = () => new Promise(resolve => {
    const el = $("#boot");
    const done = () => { el.classList.add("is-gone"); document.documentElement.classList.remove("booting"); resolve(); };
    let seen = false;
    try { seen = sessionStorage.getItem("hs-boot") === "1"; } catch (e) { /* storage blocked */ }
    if (!el || reduced || seen) { done(); return; }
    try { sessionStorage.setItem("hs-boot", "1"); } catch (e) { /* ignore */ }
    document.documentElement.classList.add("booting");
    const barLogo = $("#barLogo");
    barLogo.style.opacity = "0";

    const log = $("#bootLog"), logoPre = $("#bootLogo"), name = $("#bootName");
    const lines = [
      ["HUSPICYSOUP BIOS v2.6  ·  (c) huspicysoup kitchen", ""],
      ["[ <b class='ok'>OK</b> ] heating broth ", "98°C"],
      ["[ <b class='ok'>OK</b> ] loading chili.dll ", "3/3"],
      ["[ <b class='ok'>OK</b> ] mounting /dev/pixels", ""],
      ["[ <b class='ok'>OK</b> ] spawning balls ", "1,024"],
      ["[ <b class='w'>!!</b> ] planet integrity ", "<b class='w'>unstable</b>"],
      ["&gt; run studio.exe", ""]
    ];
    let skipped = false, finishing = false;
    const wait = ms => new Promise(r => setTimeout(r, skipped ? 0 : ms));

    const finish = async () => {
      if (finishing) return;
      finishing = true;
      // fly the printed logo into the header (the "imprint")
      const from = logoPre.getBoundingClientRect(), to = barLogo.getBoundingClientRect();
      if (from.width > 0) {
        const s = to.height / from.height;
        const dx = to.left + to.width / 2 - (from.left + from.width / 2);
        const dy = to.top + to.height / 2 - (from.top + from.height / 2);
        const ghost = logoPre.cloneNode(true);
        Object.assign(ghost.style, { position: "fixed", left: from.left + "px", top: from.top + "px", margin: 0, zIndex: 101, pointerEvents: "none" });
        document.body.appendChild(ghost);
        logoPre.style.visibility = "hidden";
        ghost.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${dx}px,${dy}px) scale(${s})`, opacity: 1, offset: .85 }, { transform: `translate(${dx}px,${dy}px) scale(${s})`, opacity: 0 }],
          { duration: 1000, easing: "cubic-bezier(.7,0,.2,1)", fill: "forwards" }).finished.then(() => ghost.remove());
        setTimeout(() => { barLogo.style.transition = "opacity .3s"; barLogo.style.opacity = "1"; }, 820);
      } else barLogo.style.opacity = "1";
      el.classList.add("is-open");
      setTimeout(done, 1050);
      setTimeout(resolve, 250); // start hero reveal while shutters open
    };
    const skip = () => { skipped = true; };
    addEventListener("keydown", skip, { once: true });
    el.addEventListener("pointerdown", skip, { once: true });

    (async () => {
      let html = "";
      for (const [a, b] of lines) {
        if (b) {
          const dots = ".".repeat(Math.max(2, 34 - a.replace(/<[^>]+>/g, "").length));
          for (let i = 0; i <= dots.length; i += 6) { log.innerHTML = html + a + dots.slice(0, i); await wait(12); }
          html += a + dots + " " + b + "\n";
        } else html += a + "\n";
        log.innerHTML = html;
        await wait(95);
      }
      // print the logo as half-block characters
      const img = new Image();
      img.src = "assets/img/studio-mark.png";
      try { await img.decode(); } catch (e) { /* ignore */ }
      if (img.naturalWidth) {
        const cols = vw < 600 ? 40 : 52;
        const pxRows = Math.round(cols * (0.6 / 0.5) * (img.naturalHeight / img.naturalWidth)) & ~1;
        const cv = document.createElement("canvas");
        cv.width = cols; cv.height = pxRows;
        const c = cv.getContext("2d", { willReadFrequently: true });
        c.imageSmoothingQuality = "high";
        c.drawImage(img, 0, 0, cols, pxRows);
        const d = c.getImageData(0, 0, cols, pxRows).data;
        const fs = Math.min(11, (vh * 0.36) / (pxRows / 2), (vw * 0.86) / (cols * 0.6));
        logoPre.style.setProperty("--px", fs + "px");
        const px = (x, y) => { const i = (y * cols + x) * 4; return d[i + 3] > 110 ? `rgb(${d[i]},${d[i + 1]},${d[i + 2]})` : null; };
        for (let y = 0; y < pxRows; y += 2) {
          let row = "";
          for (let x = 0; x < cols; x++) {
            const t = px(x, y), b = px(x, y + 1);
            if (!t && !b) row += " ";
            else if (t && b) row += `<span style="color:${t};background:${b}">▀</span>`;
            else if (t) row += `<span style="color:${t}">▀</span>`;
            else row += `<span style="color:${b}">▄</span>`;
          }
          logoPre.insertAdjacentHTML("beforeend", row + "\n");
          if (!skipped) await wait(16);
        }
      }
      await scramble(name, skipped ? 1 : 650);
      await wait(380);
      finish();
    })();
  });

  // ───────────────────────── sticky bar: stuck, progress, path ─────────────────────────
  const bar = () => {
    const el = $("#bar"), prog = $("#barProg"), pct = $("#barPct"), path = $("#barPath");
    const links = $$(".bar__nav a");
    let curPath = "/", typing = 0;
    const setPath = p => {
      if (p === curPath) return;
      curPath = p;
      const id = ++typing;
      let i = 0;
      const step = () => {
        if (id !== typing) return;
        path.textContent = p.slice(0, i);
        if (i++ < p.length) setTimeout(step, 14);
      };
      step();
    };
    const sections = $$("[data-path]");
    ticks.add(() => {
      el.classList.toggle("is-stuck", scrollY > 30);
      const max = document.documentElement.scrollHeight - vh;
      const p = clamp(scrollY / Math.max(1, max));
      const n = Math.round(p * 10);
      prog.textContent = "[" + "█".repeat(n) + "·".repeat(10 - n) + "]";
      pct.textContent = Math.round(p * 100) + "%";
    });
    const io = new IntersectionObserver(es => {
      es.forEach(e => {
        if (!e.isIntersecting) return;
        setPath(e.target.dataset.path);
        const id = e.target.id === "story" || e.target.id === "planets" ? "pop-a-planet" : e.target.id;
        links.forEach(a => a.classList.toggle("is-on", a.getAttribute("href") === "#" + id));
      });
    }, { rootMargin: "-50% 0px -50% 0px" });
    sections.forEach(s => io.observe(s));
  };

  // ───────────────────────── reveal + scramble on view ─────────────────────────
  const reveals = () => {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const t = e.target;
      if (t.hasAttribute("data-reveal")) t.classList.add("is-in");
      if (t.hasAttribute("data-scramble")) scramble(t, 1000);
      io.unobserve(t);
    }), { rootMargin: "0px 0px -12% 0px" });
    $$("[data-reveal],[data-scramble]").forEach(el => {
      if (el.hasAttribute("data-scramble")) { el.dataset.text = el.textContent; if (!reduced) el.textContent = " "; }
      if (!el.closest(".hero")) io.observe(el);
    });
    return () => $$(".hero [data-reveal], .hero [data-scramble]").forEach((el, i) => {
      setTimeout(() => {
        if (el.hasAttribute("data-reveal")) el.classList.add("is-in");
        if (el.hasAttribute("data-scramble")) scramble(el, 1100);
      }, i * 140);
    });
  };

  // ───────────────────────── cursor ─────────────────────────
  const cursor = () => {
    if (!finePointer || reduced) return;
    const c = $("#cursor");
    let x = vw / 2, y = vh / 2, tx = x, ty = y;
    addEventListener("pointermove", e => { tx = e.clientX; ty = e.clientY; }, { passive: true });
    addEventListener("pointerdown", () => c.classList.add("is-down"));
    addEventListener("pointerup", () => c.classList.remove("is-down"));
    document.addEventListener("pointerover", e => c.classList.toggle("is-link", !!e.target.closest("a,button,.card,.ball")));
    ticks.add(dt => {
      const k = 1 - Math.pow(0.0001, dt);
      x = lerp(x, tx, k); y = lerp(y, ty, k);
      c.style.transform = `translate3d(${x}px,${y}px,0)`;
    });
  };

  // ───────────────────────── hero parallax ─────────────────────────
  const parallax = () => {
    const hero = $("#hero"), layers = $$(".hero .layer"), copy = $(".hero__copy");
    let mx = 0, my = 0, sx = 0, sy = 0, visible = true;
    if (finePointer) addEventListener("pointermove", e => { mx = e.clientX / vw - 0.5; my = e.clientY / vh - 0.5; }, { passive: true });
    inView(hero, v => { visible = v; });
    ticks.add(dt => {
      if (!visible || reduced) return;
      const k = 1 - Math.pow(0.001, dt);
      sx = lerp(sx, mx, k); sy = lerp(sy, my, k);
      const s = Math.min(scrollY, vh * 1.2);
      for (const l of layers) {
        const d = +l.dataset.depth;
        const scrollK = 0.65 - d * 0.75;
        l.style.transform = `translate3d(${(-sx * d * 46).toFixed(2)}px,${(s * scrollK - sy * d * 30).toFixed(2)}px,0)`;
      }
      copy.style.transform = `translate3d(0,${(-s * 0.18).toFixed(1)}px,0)`;
      copy.style.opacity = (1 - clamp(s / (vh * 0.75)) * 0.9).toFixed(3);
    });
  };

  // ───────────────────────── star field ─────────────────────────
  const stars = () => {
    const cv = $("#stars"), ctx = cv.getContext("2d");
    let list = [], size = { w: 0, h: 0 }, visible = true;
    const build = () => {
      size = fitCanvas(cv, ctx);
      const n = Math.round((size.w * size.h) / 5200);
      list = Array.from({ length: n }, () => ({ x: Math.random() * size.w, y: Math.random() * size.h, c: pick(".....··+*'"), a: rnd(0.15, 0.8), f: rnd(0.3, 2.2), p: rnd(0, TAU) }));
    };
    build();
    addEventListener("resize", build);
    inView(cv, v => { visible = v; });
    let acc = 0;
    ticks.add((dt, t) => {
      if (!visible) return;
      acc += dt;
      if (acc < 1 / 24 && !reduced) return;
      acc = 0;
      ctx.clearRect(0, 0, size.w, size.h);
      ctx.font = `12px ${MONO}`;
      for (const s of list) {
        const a = reduced ? s.a : s.a * (0.55 + 0.45 * Math.sin(t * s.f + s.p));
        ctx.fillStyle = `rgba(236,232,221,${a.toFixed(3)})`;
        ctx.fillText(s.c, s.x, s.y);
      }
    });
  };

  // ───────────────────────── hero ASCII planet (playable) ─────────────────────────
  const heroPlanet = () => {
    const cv = $("#planet"), ctx = cv.getContext("2d");
    const hud = { planet: $("#hudPlanet"), balls: $("#hudBalls"), dug: $("#hudDug"), cash: $("#hudCash") };
    const WORLDS = [
      { name: "MOON", rock: "#9aa0c4", ore: ["#57e3ff", "#ff6fd8", "#ffd84a"], core: [255, 122, 26] },
      { name: "TUBOS", rock: "#d47aa8", ore: ["#ffe7b0", "#57e3ff", "#7dff8a"], core: [255, 216, 74] },
      { name: "JUPITER", rock: "#e0a46a", ore: ["#ff3b1f", "#fff2c8", "#57e3ff"], core: [255, 80, 40] },
      { name: "PRISMA", rock: "#69c6ee", ore: ["#ff6fd8", "#ffffff", "#b18cff"], core: [255, 111, 216] },
      { name: "SUN", rock: "#ffb23a", ore: ["#fff6c8", "#ff3b1f", "#ffd84a"], core: [255, 255, 220] }
    ];
    const BALL_COLORS = ["#ffd84a", "#ff7a1a", "#57e3ff", "#7dff8a", "#ff6fd8", "#ffffff"];
    const DW = 160, DH = 80;
    let dig = new Uint8Array(DW * DH), dugCount = 0, worldIx = 0, world, rockRamp, oreRamps, rot = 0;
    let balls = [], parts = [], state = "live", stateT = 0, grow = 1, cash = 0, popped = 0, flash = 0, shake = 0;
    let size = { w: 0, h: 0 }, cw = 7.8, ch = 14, fs = 13, cx = 0, cy = 0, R = 100, visible = true, autoT = 0;
    const L = (() => { const v = [-0.55, -0.62, 0.56], m = Math.hypot(...v); return v.map(x => x / m); })();

    const setWorld = i => {
      worldIx = i % WORLDS.length;
      world = WORLDS[worldIx];
      rockRamp = ramp(world.rock);
      oreRamps = world.ore.map(c => ramp(c));
      dig.fill(0); dugCount = 0;
      hud.planet.textContent = `${world.name}-${String(popped + 1).padStart(2, "0")}`;
    };
    const layout = () => {
      size = fitCanvas(cv, ctx);
      const mobile = size.w < 820;
      fs = mobile ? 10 : 13;
      ctx.font = `${fs}px ${MONO}`;
      cw = ctx.measureText("M").width || fs * 0.6;
      ch = Math.round(fs * 1.12);
      if (mobile) { cx = size.w * 0.6; cy = size.h * 0.27; R = Math.min(size.w * 0.34, size.h * 0.16); }
      else if (size.w < 1200) { cx = size.w * 0.74; cy = size.h * 0.5; R = Math.min(size.w * 0.25, size.h * 0.33); }
      else { cx = size.w * 0.69; cy = size.h * 0.53; R = Math.min(size.w * 0.25, size.h * 0.36); }
    };
    const addBall = (x, y, burst = false) => {
      if (balls.length > 70) return;
      const a = rnd(0, TAU), sp = rnd(170, 260) * (R / 300) + 60;
      balls.push({ x, y, vx: Math.cos(a) * sp * (burst ? 1.4 : 1), vy: Math.sin(a) * sp * (burst ? 1.4 : 1), c: pick(BALL_COLORS), trail: [] });
    };
    // surface coordinates under a screen point (relative to centre, in px)
    const surf = (px, py) => {
      const nx = px / R, ny = py / R, r2 = nx * nx + ny * ny;
      if (r2 >= 1) return null;
      const nz = Math.sqrt(1 - r2);
      const lon = Math.atan2(nx, nz) + rot;
      const u = ((lon / TAU) % 1 + 1) % 1, v = Math.asin(-ny) / Math.PI + 0.5;
      return [u, v, nx, ny, nz];
    };
    const carve = (u, v) => {
      const iu = Math.floor(u * DW), iv = Math.floor(v * DH);
      let gained = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -2; dx <= 2; dx++) {
        const x = (iu + dx + DW) % DW, y = iv + dy;
        if (y < 0 || y >= DH) continue;
        const k = y * DW + x;
        if (!dig[k]) { dig[k] = 1; dugCount++; gained += isOre(x / DW, y / DH) >= 0 ? 25 : 3; }
      }
      return gained;
    };
    const isOre = (u, v) => {
      const n = noise(u * 22, v * 11, 22);
      if (n < 0.72) return -1;
      return Math.floor(noise(u * 5 + 40, v * 3, 5) * 3);
    };
    const explode = () => {
      state = "boom"; stateT = 0; flash = 1; shake = 1; popped++;
      // turn the visible planet into flying characters
      const cols = Math.ceil((2 * R) / cw), rows = Math.ceil((2 * R) / ch);
      for (let j = 0; j < rows; j += 1) for (let i = 0; i < cols; i += 2) {
        const px = -R + (i + 0.5) * cw, py = -R + (j + 0.5) * ch;
        if (px * px + py * py > R * R) continue;
        const d = Math.hypot(px, py) || 1, sp = rnd(160, 620);
        parts.push({ x: px, y: py, vx: (px / d) * sp + rnd(-80, 80), vy: (py / d) * sp + rnd(-80, 80), c: pick("@#%*+=$&"), col: pick([...world.ore, world.rock, "#ffd84a", "#ff7a1a"]), life: rnd(0.9, 1.7), t: 0 });
      }
      balls = [];
    };
    const fmt = n => "$" + (n >= 1e6 ? (n / 1e6).toFixed(2) + "M" : n >= 1e3 ? (n / 1e3).toFixed(1) + "K" : Math.round(n));

    setWorld(0);
    layout();
    addEventListener("resize", layout);
    inView(cv, v => { visible = v; }, { threshold: 0 });
    for (let i = 0; i < 3; i++) addBall(rnd(-R, R) * 0.3, rnd(-R, R) * 0.3);

    cv.addEventListener("pointerdown", e => {
      const r = cv.getBoundingClientRect();
      let px = e.clientX - r.left - cx, py = e.clientY - r.top - cy;
      const d = Math.hypot(px, py);
      if (d > R * 0.92) { px *= (R * 0.9) / d; py *= (R * 0.9) / d; }
      if (state === "live") for (let i = 0; i < 5; i++) addBall(px, py, true);
    });

    const draw = (dt, t) => {
      ctx.clearRect(0, 0, size.w, size.h);
      ctx.font = `${fs}px ${MONO}`;
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";
      let ox = 0, oy = 0;
      if (shake > 0) { ox = rnd(-1, 1) * 14 * shake; oy = rnd(-1, 1) * 14 * shake; }
      const ccx = cx + ox, ccy = cy + oy;

      if (state !== "boom") {
        const Rg = R * grow;
        const i0 = Math.max(0, Math.floor((ccx - Rg * 1.1) / cw)), i1 = Math.min(Math.ceil(size.w / cw), Math.ceil((ccx + Rg * 1.1) / cw));
        const j0 = Math.max(0, Math.floor((ccy - Rg * 1.1) / ch)), j1 = Math.min(Math.ceil(size.h / ch), Math.ceil((ccy + Rg * 1.1) / ch));
        const [cr, cg, cb] = world.core;
        for (let j = j0; j < j1; j++) {
          const py = (j + 0.5) * ch - ccy;
          for (let i = i0; i < i1; i++) {
            const px = (i + 0.5) * cw - ccx;
            const nx = px / Rg, ny = py / Rg, r2 = nx * nx + ny * ny;
            if (r2 >= 1) {
              if (r2 < 1.12) { // thin atmosphere
                const a = (1.12 - r2) * 2.2 * (0.6 + 0.4 * Math.sin(t * 2 + i * 0.4 + j));
                ctx.fillStyle = `rgba(10,140,255,${a.toFixed(3)})`;
                ctx.fillText(".", (i + 0.5) * cw, (j + 0.5) * ch);
              }
              continue;
            }
            const nz = Math.sqrt(1 - r2);
            const lon = Math.atan2(nx, nz) + rot;
            const u = ((lon / TAU) % 1 + 1) % 1, v = Math.asin(-ny) / Math.PI + 0.5;
            const lit = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
            const k = Math.floor(v * DH) * DW + Math.floor(u * DW);
            let c, col;
            if (dig[k]) {
              const depth = 1 - Math.sqrt(r2);
              const g = 0.25 + 0.75 * depth;
              c = depth > 0.55 ? "+" : depth > 0.3 ? ":" : "·";
              col = `rgba(${cr},${cg},${cb},${(0.18 + 0.7 * g * (0.75 + 0.25 * Math.sin(t * 4 + i))).toFixed(3)})`;
            } else {
              const b = clamp(0.12 + 0.95 * lit + (noise(u * 30, v * 15, 30) - 0.5) * 0.35);
              const ore = isOre(u, v);
              if (ore >= 0) { c = "$&%"[ore]; col = oreRamps[ore][Math.min(9, 3 + Math.round(b * 6))]; }
              else { c = CHARS[Math.max(1, Math.round(b * 9))]; col = rockRamp[Math.round(b * 9)]; }
            }
            ctx.fillStyle = col;
            ctx.fillText(c, (i + 0.5) * cw, (j + 0.5) * ch);
          }
        }
        // balls
        for (const b of balls) {
          for (let n = 0; n < b.trail.length; n++) {
            const p = b.trail[n];
            ctx.fillStyle = b.c + Math.round(40 + (n / b.trail.length) * 120).toString(16).padStart(2, "0");
            ctx.fillText("·", ccx + p[0], ccy + p[1]);
          }
          ctx.fillStyle = b.c;
          ctx.fillText("●", ccx + b.x, ccy + b.y);
        }
      }
      // explosion particles
      for (const p of parts) {
        const a = clamp(1 - p.t / p.life);
        ctx.globalAlpha = a;
        ctx.fillStyle = p.col;
        ctx.fillText(p.c, ccx + p.x, ccy + p.y);
      }
      ctx.globalAlpha = 1;
      if (flash > 0) {
        ctx.fillStyle = `rgba(255,216,74,${(flash * 0.35).toFixed(3)})`;
        ctx.fillRect(0, 0, size.w, size.h);
        ctx.font = `800 ${Math.round(R * 0.45)}px ${MONO}`;
        ctx.fillStyle = `rgba(255,240,200,${flash.toFixed(3)})`;
        ctx.fillText("BOOM", ccx, ccy);
      }
    };

    const update = dt => {
      rot += dt * 0.16;
      stateT += dt;
      flash = Math.max(0, flash - dt * 1.6);
      shake = Math.max(0, shake - dt * 2.2);
      for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.985; p.vy *= 0.985; }
      parts = parts.filter(p => p.t < p.life);
      if (state === "boom") {
        if (stateT > 1.5) { setWorld(worldIx + 1); state = "grow"; stateT = 0; grow = 0; }
        return;
      }
      if (state === "grow") {
        grow = Math.min(1, easeOut(stateT / 0.9));
        if (stateT >= 0.9) { state = "live"; grow = 1; for (let i = 0; i < 3; i++) addBall(rnd(-R, R) * 0.3, rnd(-R, R) * 0.3); }
        return;
      }
      autoT += dt;
      if (autoT > 2.6 && balls.length < 14) { autoT = 0; addBall(rnd(-R, R) * 0.4, rnd(-R, R) * 0.4); }
      const lim = R * 0.96;
      let gained = 0;
      for (const b of balls) {
        b.x += b.vx * dt; b.y += b.vy * dt;
        const d = Math.hypot(b.x, b.y);
        if (d > lim) { // bounce off the rim
          const nx = b.x / d, ny = b.y / d, dot = b.vx * nx + b.vy * ny;
          b.vx -= 2 * dot * nx; b.vy -= 2 * dot * ny;
          const a = rnd(-0.25, 0.25), c = Math.cos(a), s = Math.sin(a);
          [b.vx, b.vy] = [b.vx * c - b.vy * s, b.vx * s + b.vy * c];
          b.x = nx * lim; b.y = ny * lim;
        }
        b.trail.push([b.x, b.y]);
        if (b.trail.length > 7) b.trail.shift();
        const s = surf(b.x, b.y);
        if (s) gained += carve(s[0], s[1]);
      }
      cash += gained * (1 + popped * 0.5);
      if (dugCount / (DW * DH) > 0.36) explode();
    };

    let hudT = 0;
    ticks.add((dt, t) => {
      if (!visible || document.hidden) return;
      if (!reduced) update(dt);
      draw(dt, t);
      hudT += dt;
      if (hudT > 0.12) {
        hudT = 0;
        hud.balls.textContent = balls.length;
        hud.dug.textContent = Math.min(100, Math.round((dugCount / (DW * DH) / 0.36) * 100)) + "%";
        hud.cash.textContent = fmt(cash);
      }
    });
  };

  // ───────────────────────── marquees (scroll-velocity aware) ─────────────────────────
  const marquees = () => {
    let lastY = scrollY, boost = 0, dir = 1;
    const rows = $$(".marquee__row").map(row => {
      const track = $(".marquee__track", row);
      const clone = () => { while (row.scrollWidth < vw * 2 + track.offsetWidth) row.appendChild(track.cloneNode(true)); };
      clone();
      addEventListener("resize", clone);
      $$(".marquee__track", row).forEach((t, i) => i && t.setAttribute("aria-hidden", "true"));
      const r = { row, speed: +row.dataset.speed || 1, x: 0, visible: true };
      inView(row, v => { r.visible = v; });
      return r;
    });
    ticks.add(dt => {
      const dy = scrollY - lastY; lastY = scrollY;
      if (dy) dir = dy > 0 ? 1 : -1;
      boost = lerp(boost, clamp(Math.abs(dy) * 0.12, 0, 6), 0.08);
      if (reduced) return;
      for (const r of rows) {
        if (!r.visible) continue;
        const w = r.row.firstElementChild.offsetWidth;
        r.x -= r.speed * dir * (60 + boost * 90) * dt;
        if (r.x <= -w) r.x += w; if (r.x > 0) r.x -= w;
        for (const t of r.row.children) t.style.transform = `translate3d(${r.x.toFixed(2)}px,0,0)`;
      }
    });
  };

  // ───────────────────────── games grid + hover layers ─────────────────────────
  const games = () => {
    const grid = $("#gamesGrid");
    const list = window.GAMES || [];
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const cards = list.map((g, i) => `
      <a class="card" href="${esc(g.more || g.links.appStore || "#")}" data-reveal style="--d:${i * 0.08}s">
        <div class="card__inner">
          <div class="card__art"><img src="${esc(g.art)}" alt="" loading="lazy"></div>
          <div class="card__meta"><span class="tag tag--${esc(g.status)}">${g.status === "live" ? "live" : esc(g.status)}</span><span class="tag">${esc(g.platforms.join(" · "))} · ${esc(g.year)}</span></div>
          <img class="card__icon" src="${esc(g.icon)}" alt="${esc(g.title)} icon" loading="lazy">
          <div class="card__body"><h3 class="card__title">${esc(g.title)}<small>${esc(g.subtitle)} — ${esc(g.tagline)}</small></h3></div>
          <span class="card__open">cd ./${esc(g.slug)} →</span>
          <i class="card__corner card__corner--tl">┌</i><i class="card__corner card__corner--tr">┐</i><i class="card__corner card__corner--bl">└</i><i class="card__corner card__corner--br">┘</i>
        </div>
      </a>`).join("");
    const soon = `
      <div class="card card--soon" data-reveal style="--d:${list.length * 0.08}s" aria-label="Next game, in development">
        <div class="card__inner">
          <div class="card__art"><pre class="soon__ascii">./next-game
───────────
compiling…

<span class="soon__bar" id="soonBar">▓▓▓▓▓░░░░░</span> <span id="soonPct">42%</span>

ETA: when it's spicy</pre></div>
          <div class="card__meta"><span class="tag">in the oven</span><span class="tag">???</span></div>
          <i class="card__corner card__corner--tl">┌</i><i class="card__corner card__corner--tr">┐</i><i class="card__corner card__corner--bl">└</i><i class="card__corner card__corner--br">┘</i>
        </div>
      </div>`;
    grid.innerHTML = cards + soon;

    // fake "compiling" bar that never quite finishes
    const sb = $("#soonBar"), sp = $("#soonPct");
    let v = 42;
    setInterval(() => {
      v = v >= 97 ? 38 : v + Math.round(rnd(1, 6));
      const n = Math.round(v / 10);
      sb.textContent = "▓".repeat(n) + "░".repeat(10 - n);
      sp.textContent = v + "%";
    }, 900);

    if (!finePointer || reduced) return;
    $$(".card", grid).forEach(card => {
      card.addEventListener("pointermove", e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.style.setProperty("--ry", ((x - 0.5) * 14).toFixed(2) + "deg");
        card.style.setProperty("--rx", ((0.5 - y) * 12).toFixed(2) + "deg");
        card.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
        card.style.setProperty("--my", (y * 100).toFixed(1) + "%");
      });
      card.addEventListener("pointerleave", () => { card.style.setProperty("--rx", "0deg"); card.style.setProperty("--ry", "0deg"); });
    });
  };

  // ───────────────────────── mask reveal: ASCII dissolves into the key art ─────────────────────────
  const maskReveal = () => {
    const sec = $("#pop-a-planet"), frame = $("#revealFrame"), img = $("img", frame), cv = $("#revealAscii"), ctx = cv.getContext("2d");
    const text = $("#revealText"), meta = $("#revealMeta");
    let grid = null, size = { w: 0, h: 0 }, lastP = -1, visible = false;
    const CELL = 12;
    const build = () => {
      size = fitCanvas(cv, ctx);
      if (!img.complete || !img.naturalWidth) return;
      const cols = Math.ceil(size.w / (CELL * 0.62)), rows = Math.ceil(size.h / CELL);
      const off = document.createElement("canvas");
      off.width = cols; off.height = rows;
      const o = off.getContext("2d", { willReadFrequently: true });
      // object-fit: cover
      const s = Math.max(size.w / img.naturalWidth, size.h / img.naturalHeight);
      const sw = size.w / s, sh = size.h / s;
      o.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, 0, 0, cols, rows);
      const d = o.getImageData(0, 0, cols, rows).data;
      grid = { cols, rows, cells: [] };
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const k = (j * cols + i) * 4, r = d[k], g = d[k + 1], b = d[k + 2];
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        const dx = i / cols - 0.5, dy = j / rows - 0.5;
        // cells near the centre dissolve first, with noise
        const th = clamp(Math.hypot(dx * 1.2, dy) * 1.25 + (hash(i, j) - 0.5) * 0.55, 0, 1);
        grid.cells.push([i, j, CHARS[Math.max(1, Math.round(lum * 9))], `rgb(${Math.min(255, r * 1.25) | 0},${Math.min(255, g * 1.25) | 0},${Math.min(255, b * 1.25) | 0})`, th]);
      }
      lastP = -1;
    };
    img.complete ? build() : img.addEventListener("load", build);
    addEventListener("resize", build);
    inView(sec, v => { visible = v; });
    ticks.add(() => {
      if (!visible) return;
      const p = reduced ? 1 : sectionProgress(sec);
      const pr = easeOut(clamp(p / 0.62));
      frame.style.setProperty("--r", lerp(14, 78, pr).toFixed(2) + "%");
      frame.style.setProperty("--s", lerp(1.28, 1, pr).toFixed(4));
      cv.style.transform = img.style.transform = `scale(${lerp(1.28, 1, pr).toFixed(4)})`;
      text.style.transform = `scale(${lerp(1, 0.82, pr).toFixed(4)})`;
      text.style.opacity = (1 - clamp((p - 0.42) / 0.25)).toFixed(3);
      meta.style.opacity = clamp((p - 0.25) / 0.3).toFixed(3);
      // ASCII dissolve
      const q = clamp((p - 0.12) / 0.6);
      if (!grid || Math.abs(q - lastP) < 0.002) return;
      lastP = q;
      ctx.clearRect(0, 0, size.w, size.h);
      ctx.font = `${CELL}px ${MONO}`;
      ctx.textBaseline = "top";
      const cw = size.w / grid.cols;
      for (const [i, j, c, col, th] of grid.cells) {
        if (th < q) continue;
        ctx.fillStyle = "#07080a";
        ctx.fillRect(i * cw, j * CELL, cw + 0.5, CELL + 0.5);
        ctx.fillStyle = col;
        ctx.fillText(c, i * cw, j * CELL);
      }
    });
  };

  // ───────────────────────── scroll story ─────────────────────────
  const story = () => {
    const steps = $$(".step"), shots = $$(".shot"), device = $("#device"), boomEl = $("#boom");
    const num = $("#storyNum"), barEl = $("#storyBar");
    let cur = -1;
    const go = i => {
      if (i === cur) return;
      const prev = cur;
      cur = i;
      steps.forEach((s, k) => s.classList.toggle("is-on", k === i));
      shots.forEach((s, k) => {
        s.classList.toggle("was-on", k === prev);
        s.classList.toggle("is-on", k === i);
      });
      num.textContent = `${String(i + 1).padStart(2, "0")}/05`;
      const n = (i + 1) * 2;
      barEl.textContent = "[" + "█".repeat(n) + "·".repeat(10 - n) + "]";
      if (i === 4 && prev !== 4 && !reduced) boom();
    };
    const boom = () => {
      device.classList.remove("is-shake"); void device.offsetWidth; device.classList.add("is-shake");
      boomEl.classList.remove("is-go"); void boomEl.offsetWidth; boomEl.classList.add("is-go");
      const scr = $(".device__screen", device);
      for (let k = 0; k < 28; k++) {
        const s = document.createElement("span");
        s.className = "burst";
        s.textContent = pick("*#@$%&+✦░▒");
        const a = rnd(0, TAU), d = rnd(120, 420);
        s.style.cssText = `left:50%;top:50%;font-size:${rnd(14, 34) | 0}px;color:${pick(["#ffd84a", "#ff7a1a", "#ff3b1f", "#fff"])};--tx:${Math.cos(a) * d}px;--ty:${Math.sin(a) * d}px;--tr:${rnd(-360, 360)}deg`;
        scr.appendChild(s);
        setTimeout(() => s.remove(), 1200);
      }
    };
    const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && go(+e.target.dataset.step)), { rootMargin: "-48% 0px -48% 0px" });
    steps.forEach(s => io.observe(s));
    go(0);
  };

  // ───────────────────────── balls marquee ─────────────────────────
  const ballsRow = () => {
    const B = [["basic", "Bouncy"], ["drill", "Drill"], ["poison", "Poison"], ["light", "Lightning"], ["fast", "Speed"], ["bomb", "Bomb"], ["laser", "Laser"], ["split", "Splitter"], ["meteor", "Meteor"], ["hole", "Black Hole"], ["firework", "Firework"], ["frost", "Frost"], ["gold", "Gold"], ["ricochet", "Ricochet"], ["ghost", "Ghost"], ["giant", "Giant"], ["sticky", "Sticky"], ["worm", "Worm"], ["warp", "Warp"]];
    $("#ballsTrack").innerHTML = B.map(([f, n], i) => `<span class="ball"><img src="assets/games/pop-a-planet/balls/${f}.webp" alt="" width="54" height="54" loading="lazy"><span>${n}<em>ball ${String(i + 1).padStart(2, "0")}/19</em></span></span>`).join("");
  };

  // ───────────────────────── planets: horizontal scroll + ASCII renders ─────────────────────────
  const planets = () => {
    const P = [
      ["Moon", "#c9cce0", "moon", "Where it all starts. Grey rock, glowing ore, a core waiting to pop."],
      ["Tubos", "#f0b7c8", "tubos", "A winding pipe planet whose current carries your balls to the dig front."],
      ["Pluto", "#e9e2d6", "pluto", "Small, cold and shaped like a skull. Of course it is."],
      ["Jupiter", "#e0a46a", "jupiter", "Windy bands of gas and rock. Mind the storm."],
      ["Sun", "#ffb23a", "sun", "It flares. It burns. It also explodes, eventually."],
      ["Cubos", "#57e3ff", "cubos", "A cube with mirror walls. Balls ricochet forever."],
      ["Halo", "#b18cff", "halo", "A hollow ring world. Dig the band, find the core."],
      ["Prisma", "#7fe9ff", "prisma", "Crystal all the way down. Very shiny, very breakable."],
      ["Shards", "#c9a27a", "shards", "Floating rocks drifting around a hidden core."],
      ["Abyss", "#ff6fd8", "abyss", "The last world. Its core swallows your balls."]
    ];
    const track = $("#planetTrack");
    track.innerHTML = P.map(([n, c, k, d], i) => `
      <article class="planet" style="--pc:${c}">
        <div class="planet__top"><span>planet ${String(i + 1).padStart(2, "0")}/10</span><b>${k}.exe</b></div>
        <canvas data-kind="${k}" aria-hidden="true"></canvas>
        <div><h3>${n}</h3><p>${d}</p></div>
      </article>`).join("");

    const Lv = (() => { const v = [-0.5, -0.6, 0.62], m = Math.hypot(...v); return v.map(x => x / m); })();
    const sph = (x, y, rot) => {
      const r2 = x * x + y * y;
      if (r2 >= 1) return null;
      const z = Math.sqrt(1 - r2), lon = Math.atan2(x, z) + rot;
      return { u: ((lon / TAU) % 1 + 1) % 1, v: Math.asin(-y) / Math.PI + 0.5, lit: Math.max(0, x * Lv[0] + y * Lv[1] + z * Lv[2]), z, r2 };
    };
    const rotY = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; };
    const rotX = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c]; };
    const R = {};
    const rp = Object.fromEntries(P.map(([, c, k]) => [k, ramp(c)]));
    const shadeCh = b => CHARS[Math.max(1, Math.min(9, Math.round(b * 9)))];
    const T = (rmp, b) => rmp[Math.max(0, Math.min(9, Math.round(b * 9)))];

    R.moon = (x, y, t) => {
      const s = sph(x, y, t * 0.3); if (!s) return null;
      const cr = noise(s.u * 14, s.v * 7, 14);
      const b = clamp(0.1 + s.lit * (cr > 0.68 ? 0.55 : 1));
      return [cr > 0.68 ? "o" : shadeCh(b), T(rp.moon, b)];
    };
    const tubR = ramp("#8a3f6e");
    R.tubos = (x, y, t) => {
      const s = sph(x, y, t * 0.3); if (!s) return null;
      const w = Math.abs(Math.sin((s.u * 5 + Math.sin(s.v * 9 + t) * 0.18) * Math.PI));
      const b = clamp(0.15 + s.lit);
      return w < 0.32 ? ["=", T(rp.tubos, b)] : [shadeCh(b * 0.7), T(tubR, b * 0.8)];
    };
    R.pluto = (x, y, t) => {
      const s = sph(x, y, t * 0.35); if (!s) return null;
      const du = (s.u - 0.5) * 2, dv = s.v - 0.5;
      const eye = Math.hypot(Math.abs(du) - 0.13, dv - 0.1) < 0.09;
      const nose = Math.abs(du) < 0.035 && dv > -0.04 && dv < 0.03;
      const teeth = Math.abs(du) < 0.16 && dv > -0.2 && dv < -0.11;
      const b = clamp(0.12 + s.lit);
      if (eye || nose) return [" ", "#000"];
      if (teeth) return [Math.floor((du + 1) * 40) % 2 ? "|" : "#", T(rp.pluto, b)];
      return [shadeCh(b), T(rp.pluto, b * 0.95)];
    };
    const jupC = ["#7a4a2a", "#c8874e", "#f2d3a0", "#a86a3a", "#e9b77c"].map(c => ramp(c));
    R.jupiter = (x, y, t) => {
      const s = sph(x, y, t * 0.45); if (!s) return null;
      const band = Math.sin(s.v * 26 + noise(s.u * 8 + t * 0.3, s.v * 12, 8) * 2.6);
      const spot = Math.hypot((s.u - 0.3) * 3, (s.v - 0.38) * 6) < 0.32;
      const b = clamp(0.12 + s.lit);
      if (spot) return ["@", T(ramp("#ff3b1f"), b)];
      return ["~=-:"[Math.floor((band + 1) * 1.99)], T(jupC[Math.floor((band + 1) * 2.49)], b)];
    };
    const sunR = ramp("#ffd84a"), sunO = ramp("#ff7a1a");
    R.sun = (x, y, t) => {
      const r = Math.hypot(x, y);
      if (r < 1) {
        const s = sph(x, y, t * 0.2);
        const n = noise(s.u * 10 + t * 0.8, s.v * 8, 10);
        const b = 0.55 + 0.45 * n;
        return ["%#@*"[Math.floor(n * 3.99)], T(n > 0.5 ? sunR : sunO, b)];
      }
      if (r < 1.5) {
        const a = Math.atan2(y, x);
        const f = noise((a / TAU) * 14 + 7, r * 3 - t * 1.6, 14);
        if (f > 0.45 + (r - 1) * 1.1) return ["'*.,"[(f * 40) % 4 | 0], T(sunO, 1 - (r - 1))];
      }
      return null;
    };
    R.cubos = (x, y, t) => {
      // orthographic ray vs rotating cube (slab test)
      const a = t * 0.5, b = 0.6;
      let o = rotX(rotY([x, y, -3], -a), -b), d = rotX(rotY([0, 0, 1], -a), -b);
      const h = 0.62; let tmin = -1e9, tmax = 1e9, nAxis = 0, nSign = 1;
      for (let k = 0; k < 3; k++) {
        if (Math.abs(d[k]) < 1e-6) { if (Math.abs(o[k]) > h) return null; continue; }
        let t1 = (-h - o[k]) / d[k], t2 = (h - o[k]) / d[k], sg = -1;
        if (t1 > t2) { [t1, t2] = [t2, t1]; sg = 1; }
        if (t1 > tmin) { tmin = t1; nAxis = k; nSign = sg * Math.sign(d[k]) * -1 || 1; }
        tmax = Math.min(tmax, t2);
      }
      if (tmin > tmax || tmax < 0) return null;
      const p = o.map((v, k) => v + d[k] * tmin);
      const edge = [0, 1, 2].filter(k => k !== nAxis).some(k => Math.abs(Math.abs(p[k]) - h) < 0.06);
      const shade = [0.95, 0.65, 0.4][nAxis];
      const grid = [0, 1, 2].filter(k => k !== nAxis).some(k => Math.abs(((p[k] + h) * 4) % 1 - 0.5) > 0.44);
      return [edge ? "#" : grid ? "+" : "·", T(rp.cubos, edge ? 1 : shade * (grid ? 0.9 : 0.6))];
    };
    R.halo = (x, y, t) => {
      const tilt = 1.15 + Math.sin(t * 0.4) * 0.12;
      const n = rotY([0, Math.cos(tilt), Math.sin(tilt)], t * 0.3);
      const o = [x, y, -3], d = [0, 0, 1];
      const den = n[2];
      if (Math.abs(den) < 1e-4) return null;
      const tt = -(n[0] * o[0] + n[1] * o[1] + n[2] * o[2]) / den;
      const p = [o[0], o[1], o[2] + tt];
      const r = Math.hypot(...p);
      if (r > 0.6 && r < 1.12) {
        const ang = Math.atan2(p[1] * n[2] - p[2] * n[1], p[0]);
        const stripe = noise((ang / TAU) * 24 + t * 2, r * 6, 24);
        return ["%#*=:"[Math.floor(stripe * 4.99)], T(rp.halo, 0.35 + stripe * 0.65)];
      }
      if (Math.hypot(x, y) < 0.12) return ["@", "#fff"];
      return null;
    };
    const prC = ["#57e3ff", "#ff6fd8", "#bff3ff", "#7d6bff"].map(c => ramp(c));
    R.prisma = (x, y, t) => {
      let o = rotX(rotY([x * 1.05, y * 1.05, -2.2], -t * 0.6), -0.3), d = rotX(rotY([0, 0, 1], -t * 0.6), -0.3);
      let dist = 0;
      for (let k = 0; k < 22; k++) {
        const p = [o[0] + d[0] * dist, o[1] + d[1] * dist, o[2] + d[2] * dist];
        const sd = (Math.abs(p[0]) + Math.abs(p[1] * 0.8) + Math.abs(p[2]) - 1) * 0.57;
        if (sd < 0.01) {
          const f = (p[0] > 0 ? 1 : 0) + (p[1] > 0 ? 2 : 0), sgn = p[2] > 0 ? 0.55 : 1;
          return ["/\\|*"[f], T(prC[f], sgn)];
        }
        dist += sd;
        if (dist > 5) break;
      }
      return null;
    };
    R.shards = (x, y, t) => {
      let best = null;
      for (let k = 0; k < 7; k++) {
        const a = t * (0.35 + k * 0.05) + k * 0.9, rr = k === 0 ? 0 : 0.55 + (k % 3) * 0.22;
        const cx = Math.cos(a) * rr, cy = Math.sin(a * 0.9 + k) * rr * 0.55, cz = Math.sin(a) * rr, rad = k === 0 ? 0.28 : 0.13 + (k % 2) * 0.08;
        const dx = (x - cx) / rad, dy = (y - cy) / rad, r2 = dx * dx + dy * dy;
        if (r2 < 1 && (!best || cz < best.z)) best = { z: cz, lit: Math.max(0, dx * -0.5 + dy * -0.6 + Math.sqrt(1 - r2) * 0.62), core: k === 0 };
      }
      if (!best) return null;
      return best.core ? ["@", T(ramp("#ff7a1a"), 0.6 + best.lit * 0.4)] : [shadeCh(0.15 + best.lit), T(rp.shards, 0.15 + best.lit)];
    };
    R.abyss = (x, y, t) => {
      const r = Math.hypot(x, y);
      // tilted accretion disk
      const yy = y / 0.32, rd = Math.hypot(x, yy);
      const front = y > 0;
      const onDisk = rd > 0.7 && rd < 1.55;
      if (onDisk && (front || r > 0.55)) {
        const ang = Math.atan2(yy, x);
        const sw = noise((ang / TAU) * 18 - t * 1.8 + rd * 3, rd * 5, 18);
        if (sw > 0.26) return ["~*:."[Math.floor(sw * 3.99)], T(rp.abyss, 1.25 - rd * 0.5)];
      }
      if (r < 0.55) return [r > 0.5 ? "o" : " ", r > 0.5 ? "#ff6fd8" : "#000"];
      return null;
    };

    const items = $$("canvas", track).map(cv => ({ cv, ctx: cv.getContext("2d"), kind: cv.dataset.kind, visible: false, size: null, seed: rnd(0, 20) }));
    const layoutItem = it => {
      it.size = fitCanvas(it.cv, it.ctx);
      it.cols = 34;
      it.fs = it.size.w / (it.cols * 0.6);
      it.rows = Math.floor(it.size.h / (it.fs * 1.05));
    };
    items.forEach(it => { layoutItem(it); inView(it.cv, v => { it.visible = v; }); });
    addEventListener("resize", () => items.forEach(layoutItem));
    const render = (it, t) => {
      const { ctx, size, cols, rows, fs } = it, f = R[it.kind];
      ctx.clearRect(0, 0, size.w, size.h);
      ctx.font = `${fs.toFixed(2)}px ${MONO}`;
      ctx.textBaseline = "top";
      const cw = size.w / cols, chh = size.h / rows, Rp = size.h * 0.42;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const x = ((i + 0.5) * cw - size.w / 2) / Rp, y = ((j + 0.5) * chh - size.h / 2) / Rp;
        const r = f(x, y, t + it.seed);
        if (!r || r[0] === " ") continue;
        ctx.fillStyle = r[1];
        ctx.fillText(r[0], i * cw, j * chh);
      }
    };
    let acc = 0;
    items.forEach(it => render(it, 0));
    ticks.add((dt, t) => {
      acc += dt;
      if (reduced || acc < 1 / 30) return;
      acc = 0;
      for (const it of items) if (it.visible) render(it, t);
    });

    // horizontal scroll driven by vertical scroll
    const sec = $("#planets"), barI = $("#hscrollBar");
    let on = false;
    inView(sec, v => { on = v; });
    ticks.add(() => {
      if (!on || reduced || vw <= 760) return;
      const p = sectionProgress(sec);
      const max = track.scrollWidth - vw;
      track.style.transform = `translate3d(${(-p * max).toFixed(1)}px,0,0)`;
      barI.style.transform = `scaleX(${p.toFixed(4)})`;
    });
  };

  // ───────────────────────── counters ─────────────────────────
  const counters = () => {
    $$("[data-count]").forEach(el => {
      const n = +el.dataset.count, suf = el.dataset.suffix || "";
      el.textContent = (reduced ? n.toLocaleString("en-US") : "0") + suf;
      if (reduced) return;
      const io = inView(el, v => {
        if (!v) return;
        io.disconnect();
        const t0 = performance.now();
        const step = now => {
          const p = clamp((now - t0) / 1400);
          el.textContent = Math.round(n * easeOut(p)).toLocaleString("en-US") + suf;
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }, { threshold: 0.6 });
    });
  };

  // ───────────────────────── typed about.txt ─────────────────────────
  const typed = () => {
    $$("[data-type]").forEach(pre => {
      const caret = $(".caret", pre);
      const full = pre.textContent;
      if (reduced) return;
      pre.textContent = "";
      const txt = document.createTextNode("");
      pre.append(txt, caret);
      const io = inView(pre, v => {
        if (!v) return;
        io.disconnect();
        let i = 0;
        const step = () => {
          i = Math.min(full.length, i + 4);
          txt.data = full.slice(0, i);
          if (i < full.length) requestAnimationFrame(step);
        };
        step();
      }, { threshold: 0.3 });
    });
  };

  // ───────────────────────── footer: big ASCII wordmark + clock ─────────────────────────
  const footer = () => {
    const F = {
      H: ["#....#", "#....#", "#....#", "######", "#....#", "#....#", "#....#"],
      U: ["#....#", "#....#", "#....#", "#....#", "#....#", "#....#", ".####."],
      S: [".#####", "#.....", "#.....", ".####.", ".....#", ".....#", "#####."],
      P: ["#####.", "#....#", "#....#", "#####.", "#.....", "#.....", "#....."],
      I: ["######", "..##..", "..##..", "..##..", "..##..", "..##..", "######"],
      C: [".#####", "#.....", "#.....", "#.....", "#.....", "#.....", ".#####"],
      Y: ["#....#", "#....#", ".#..#.", "..##..", "..##..", "..##..", "..##.."],
      O: [".####.", "#....#", "#....#", "#....#", "#....#", "#....#", ".####."]
    };
    const word = "HUSPICYSOUP", H = 7, W = word.length * 7 - 1;
    const on = (x, y) => {
      if (y < 0 || y >= H || x < 0 || x >= W) return false;
      const li = Math.floor(x / 7), lx = x % 7;
      return lx < 6 && F[word[li]][y][lx] === "#";
    };
    const cv = $("#footAscii"), ctx = cv.getContext("2d");
    const cells = [];
    for (let y = 0; y < H + 1; y++) for (let x = 0; x < W + 1; x++) {
      if (on(x, y)) cells.push({ x, y, s: 0, hot: 0, g: "" });
      else if (on(x - 1, y - 1)) cells.push({ x, y, s: 1, hot: 0, g: "" });
    }
    let cell = 10, dirty = true, visible = false;
    const fit = () => {
      const w = cv.parentElement.clientWidth - parseFloat(getComputedStyle(cv.parentElement).paddingLeft) * 2;
      cell = w / (W + 1);
      cv.style.height = (cell * (H + 1)).toFixed(1) + "px";
      fitCanvas(cv, ctx);
      dirty = true;
    };
    fit();
    addEventListener("resize", fit);
    inView(cv, v => { visible = v; });
    if (finePointer && !reduced) {
      cv.addEventListener("pointermove", e => {
        const r = cv.getBoundingClientRect();
        const px = (e.clientX - r.left) / cell, py = (e.clientY - r.top) / cell;
        for (const c of cells) {
          const d = Math.hypot(c.x + 0.5 - px, (c.y + 0.5 - py) * 1.2);
          if (d < 3.2 && c.s === 0) { c.hot = 1; c.g = pick(GLYPHS); }
        }
        dirty = true;
      });
    }
    ticks.add(dt => {
      if (!visible || !dirty) return;
      dirty = false;
      ctx.clearRect(0, 0, cv.clientWidth, cv.clientHeight);
      ctx.font = `700 ${(cell * 1.05).toFixed(1)}px ${MONO}`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const gap = Math.max(1, cell * 0.08);
      for (const c of cells) {
        const X = c.x * cell, Y = c.y * cell;
        if (c.s === 1) { // dithered shadow
          ctx.fillStyle = "#2a2e37";
          for (let k = 0; k < 4; k++) ctx.fillRect(X + ((k % 2) + 0.25) * cell / 2, Y + ((k >> 1) + 0.25) * cell / 2, cell / 6, cell / 6);
        } else if (c.hot > 0.02) {
          ctx.fillStyle = `rgba(255,216,74,${c.hot.toFixed(3)})`;
          ctx.fillText(c.g, X + cell / 2, Y + cell / 2);
          ctx.fillStyle = `rgba(236,232,221,${(1 - c.hot).toFixed(3)})`;
          ctx.fillRect(X + gap / 2, Y + gap / 2, cell - gap, cell - gap);
          c.hot = Math.max(0, c.hot - dt * 1.6);
          dirty = true;
        } else {
          ctx.fillStyle = "#ece8dd";
          ctx.fillRect(X + gap / 2, Y + gap / 2, cell - gap, cell - gap);
        }
      }
    });
    const clock = $("#footClock");
    const tick = () => { clock.textContent = new Date().toLocaleTimeString("en-GB") + " local"; };
    tick(); setInterval(tick, 1000);
    $("#year").textContent = new Date().getFullYear();
  };

  // ───────────────────────── smooth anchor jumps ─────────────────────────
  const anchors = () => {
    document.addEventListener("click", e => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute("href");
      const t = id === "#top" ? document.body : $(id);
      if (!t) return;
      e.preventDefault();
      const y = id === "#top" ? 0 : t.getBoundingClientRect().top + scrollY - (id === "#pop-a-planet" ? 0 : 60);
      window.scrollTo({ top: y, behavior: reduced ? "auto" : "smooth" });
      history.replaceState(null, "", id === "#top" ? location.pathname : id);
    });
  };

  // ───────────────────────── start ─────────────────────────
  const start = async () => {
    const heroIn = reveals();
    games(); ballsRow();
    bar(); cursor(); parallax(); stars(); heroPlanet(); marquees(); maskReveal(); story(); planets(); counters(); typed(); footer(); anchors();
    requestAnimationFrame(loop);
    // re-measure canvases once the web font arrives
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => dispatchEvent(new Event("resize")));
    // games grid was rendered after reveals() ran, so observe the new cards
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -12% 0px" });
    $$("#gamesGrid [data-reveal]").forEach(el => io.observe(el));
    await boot();
    heroIn();
  };
  start();
})();
