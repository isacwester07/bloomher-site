(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* Progress of a tall section: 0 when its top reaches the top of the screen, 1 when its bottom reaches the bottom. */
  const progress = (el) => {
    const r = el.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - innerHeight));
  };

  /* The line on screen a step has to reach: the middle, or lower on a phone, where the text shows under the pinned picture. */
  const phone = () => innerWidth <= 960;
  const refLine = () => phone() ? innerHeight * 0.74 : innerHeight / 2;
  /* Where a step's text sits: its middle on a big screen, near its top on a phone. */
  const mid = (r) => r.top + (phone() ? Math.min(r.height / 2, 160) : r.height / 2);

  /* ---------- Top bar ---------- */
  const top = $(".top");
  const onTop = () => top.classList.toggle("scrolled", scrollY > 10);

  /* ---------- Reveal on scroll ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  $$(".reveal").forEach((el) => io.observe(el));

  /* ---------- The hero follows her clock: the same phone screen as the sky ---------- */
  const sky = document.documentElement.dataset.sky;
  const today = $("[data-today]"); if (sky !== "2") today.src = `/img/app/today-${sky}.jpg`;
  const far = $("[data-parallax]");
  const onSky = () => { if (!reduce && scrollY < innerHeight * 1.5) far.style.transform = `translateY(${Math.round(scrollY * 0.22)}px)`; };

  /* ---------- Falling petals ---------- */
  const petal = new Image(); petal.src = "/img/petal.png";
  $$("canvas.petals").forEach((canvas) => {
    if (reduce) return;
    const ctx = canvas.getContext("2d");
    let w, h, dpr, petals = [], visible = false;
    const resize = () => {
      dpr = Math.min(2, devicePixelRatio || 1);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(26, w / 50));
      petals = Array.from({ length: n }, () => make(true));
    };
    const make = (anywhere) => ({
      x: Math.random() * w, y: anywhere ? Math.random() * h : -20,
      s: 8 + Math.random() * 9, vy: 0.25 + Math.random() * 0.5, vx: -0.2 + Math.random() * 0.5,
      r: Math.random() * Math.PI, vr: -0.01 + Math.random() * 0.02, sway: Math.random() * 6.28,
      a: 0.7 + Math.random() * 0.3,
    });
    const draw = () => {
      if (!visible) return;
      ctx.clearRect(0, 0, w, h);
      for (const p of petals) {
        p.sway += 0.012; p.y += p.vy; p.x += p.vx + Math.sin(p.sway) * 0.35; p.r += p.vr;
        if (p.y > h + 20) Object.assign(p, make(false));
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.globalAlpha = p.a;
        if (petal.complete) ctx.drawImage(petal, -p.s, -p.s, p.s * 2, p.s * 2);
        ctx.restore();
      }
      requestAnimationFrame(draw);
    };
    new IntersectionObserver(([e]) => { const was = visible; visible = e.isIntersecting; if (visible && !was) requestAnimationFrame(draw); }).observe(canvas);
    addEventListener("resize", resize); resize();
  });

  /* ---------- No more… ---------- */
  const nomore = $(".nomore");
  const goneItems = $$(".nomore-list li:not(.done)");
  const doneItem = $(".nomore-list li.done");
  const goneCount = $("[data-gone]");
  const onNoMore = () => {
    const p = progress(nomore);
    const n = Math.min(goneItems.length, Math.floor(p * (goneItems.length + 1.4)));
    goneItems.forEach((li, i) => li.classList.toggle("gone", i < n));
    goneCount.textContent = n;
    doneItem.classList.toggle("show", n >= goneItems.length && p > 0.82);
  };

  /* ---------- Her tree grows as you scroll ---------- */
  const FRAMES = 72, PLAN = 84, LITTLE_DAY = 14, LITTLE_GROWTH = 0.3;
  const firstWeeks = [[0, 0], [1, 0.035], [2, 0.06], [3, 0.09], [7, 0.18], [LITTLE_DAY, LITTLE_GROWTH]];
  const growthFor = (d) => {   // the app's TreeGrowth.growth(forDays:planDays:)
    if (d < LITTLE_DAY) {
      const u = firstWeeks.findIndex(([x]) => x > d); const [ad, ag] = firstWeeks[u - 1], [bd, bg] = firstWeeks[u];
      return ag + (bg - ag) * (d - ad) / (bd - ad);
    }
    return LITTLE_GROWTH + (1 - LITTLE_GROWTH) * Math.pow(Math.min(1, (d - LITTLE_DAY) / (PLAN - LITTLE_DAY)), 0.85);
  };
  const dayFor = (g) => { let lo = 0, hi = PLAN; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; growthFor(m) < g ? lo = m : hi = m; } return g >= 1 ? PLAN : hi; };
  const stages = [ // the app's stages: growth, name, what she's told
    [0, "Seed", "Your seed has been planted."],
    [growthFor(1), "Sprout", "Your seed is waking up."],
    [growthFor(3), "Seedling", "A seedling, reaching for the light."],
    [growthFor(7), "Sapling", "A sapling, leafing out."],
    [LITTLE_GROWTH, "Little tree", "Two weeks. Your little cherry tree is here."],
    [0.45, "First blossom", "Your tree is in blossom."],
    [0.56, "Crown", "Its crown is filling with blossom."],
    [0.66, "Flourishing", "Your tree is flourishing."],
    [0.8, "Strong tree", "Your tree stands strong. Full bloom is close."],
    [1, "Full bloom", "Full bloom. You grew this, one day at a time."],
  ];

  const grow = $(".grow");
  const canvas = $(".tree-canvas");
  const tctx = canvas.getContext("2d", { willReadFrequently: true });
  const frames = [];
  let shown = -1;
  const src = (i) => `/img/grow/frame-${String(i).padStart(3, "0")}.jpg`;
  const load = (i) => new Promise((res) => {
    const img = new Image(); img.decoding = "async"; img.onload = () => { frames[i] = img; res(); }; img.onerror = res; img.src = src(i);
  });
  // The first frame right away, the rest once the section is near.
  load(0).then(() => paint(0, true));
  new IntersectionObserver(([e], obs) => {
    if (!e.isIntersecting) return; obs.disconnect();
    for (let i = 1; i < FRAMES; i++) load(i).then(() => { if (i === targetFrame) paint(i, true); });
  }, { rootMargin: "1200px 0px" }).observe(grow);

  // The pictures have a white page behind the tree: take it away, so the sky shows through.
  const clear = () => {
    const picture = tctx.getImageData(0, 0, 800, 800), d = picture.data;
    for (let i = 0; i < d.length; i += 4) {
      const low = Math.min(d[i], d[i + 1], d[i + 2]);
      if (low < 226) continue;
      const a = Math.max(0, (251 - low) / 25);
      if (a <= 0) { d[i + 3] = 0; continue; }
      if (a >= 1) continue;
      for (let c = 0; c < 3; c++) d[i + c] = Math.max(0, (d[i + c] - (1 - a) * 255) / a);
      d[i + 3] = a * 255;
    }
    tctx.putImageData(picture, 0, 0);
  };

  let targetFrame = 0;
  const paint = (i, force) => {
    let k = i; while (k > 0 && !frames[k]) k--;   // nearest loaded frame below
    if (!frames[k] || (k === shown && !force)) return;
    tctx.clearRect(0, 0, 800, 800); tctx.drawImage(frames[k], 0, 0, 800, 800); clear(); shown = k;
  };
  const dayEl = $("[data-day]"), stageEl = $("[data-stage]"), bubble = $("[data-bubble]");
  const growDots = $$(".grow .dots i"), growSteps = $$(".grow .step");
  let lastStage = -1;
  const onGrow = () => {
    // The tree grows from when the first step reaches the middle until the last one does.
    const first = growSteps[0].getBoundingClientRect(), last = growSteps[growSteps.length - 1].getBoundingClientRect();
    const start = mid(first), end = mid(last);
    const g = clamp((refLine() - start) / Math.max(1, end - start));
    targetFrame = Math.round(g * (FRAMES - 1));
    paint(targetFrame);
    const growth = targetFrame / (FRAMES - 1);
    dayEl.textContent = Math.round(dayFor(growth));
    let s = 0; stages.forEach(([at], i) => { if (growth >= at - 1e-6) s = i; });
    if (s !== lastStage) {
      lastStage = s; stageEl.textContent = stages[s][1];
      bubble.style.opacity = 0;
      setTimeout(() => { bubble.textContent = stages[s][2]; bubble.style.opacity = 1; }, 180);
    }
  };

  /* ---------- Which step is in the middle of the screen ---------- */
  const activeIndex = (steps) => {
    let best = 0, dist = Infinity;
    steps.forEach((s, i) => { const r = s.getBoundingClientRect(); const d = Math.abs(mid(r) - refLine()); if (d < dist) { dist = d; best = i; } });
    return best;
  };

  const insideSteps = $$(".inside .step"), screens = $$(".inside .screen"), insideDots = $$(".inside .dots i");
  const inside = $(".inside");
  let insideActive = -1, growActive = -1;
  const onSteps = () => {
    const gi = activeIndex(growSteps);
    if (gi !== growActive) {
      growActive = gi;
      growSteps.forEach((s, i) => s.classList.toggle("active", i === gi));
      growDots.forEach((d, i) => d.classList.toggle("on", i === gi));
      grow.dataset.step = gi;
    }
    const ii = activeIndex(insideSteps);
    if (ii !== insideActive) {
      insideActive = ii;
      insideSteps.forEach((s, i) => s.classList.toggle("active", i === ii));
      screens.forEach((s, i) => s.classList.toggle("on", i === ii));
      insideDots.forEach((d, i) => d.classList.toggle("on", i === ii));
      inside.dataset.tone = insideSteps[ii].dataset.tone;
    }
  };

  /* ---------- Words fill in as you scroll ---------- */
  const fill = $("[data-fill]");
  const accent = new Set(["God,", "alone.", "grace", "far"]);
  fill.innerHTML = fill.textContent.trim().split(/\s+/)
    .map((w) => `<span class="w${accent.has(w) ? " accent" : ""}">${w}</span>`).join(" ");
  const words = $$(".w", fill);
  const onFill = () => {
    const r = fill.getBoundingClientRect();
    const p = clamp((innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35));
    const n = Math.round(p * words.length);
    words.forEach((w, i) => w.classList.toggle("lit", i < n));
  };

  /* ---------- One scroll loop ---------- */
  let ticking = false;
  const update = () => { ticking = false; onTop(); onSky(); onNoMore(); onGrow(); onSteps(); onFill(); };
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener("scroll", request, { passive: true });
  addEventListener("resize", request);
  update();
})();
