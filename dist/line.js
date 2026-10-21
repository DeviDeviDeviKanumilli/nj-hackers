// Marks the section you're reading in the bar. The page works without this script.
(() => {
  document.documentElement.classList.add("js");
  const header = document.querySelector(".site-header");
  const navLinks = [...document.querySelectorAll(".site-nav a")];
  const sections = [...document.querySelectorAll(".leg[id]")];

  let queued = false;
  function frame() {
    queued = false;
    const mid = header.offsetHeight + 1;
    const here = sections.filter((el) => el.getBoundingClientRect().top <= mid).pop();
    for (const a of navLinks) a.classList.toggle("is-current", !!here && a.hash === `#${here.id}`);
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);
  queue();
})();

// Desktop paging: with a mouse or trackpad, one scroll gesture moves exactly one section,
// with a short glide. Sections taller than the screen get an extra stop at their bottom.
(() => {
  const wide = matchMedia("(min-width: 1000px) and (hover: hover) and (pointer: fine)");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const DURATION = 420, QUIET = 180;
  const header = document.querySelector(".site-header");
  let anim = null, locked = false, lastWheel = 0, acc = 0, settle = 0;

  function points() {
    const max = document.documentElement.scrollHeight - innerHeight;
    const HEADER = header.offsetHeight;
    const view = innerHeight - HEADER;
    const ys = [0, max];
    for (const el of document.querySelectorAll(".hero, .leg:not(.hero-side)")) {
      const top = el.getBoundingClientRect().top + scrollY - HEADER;
      ys.push(top);
      // Only when real content is cut off, not just the section's bottom padding.
      const pad = parseFloat(getComputedStyle(el).paddingBottom);
      if (el.offsetHeight > view + pad) ys.push(top + el.offsetHeight - view);
    }
    return ys.map((y) => Math.round(Math.min(Math.max(y, 0), max)))
      .sort((a, b) => a - b)
      .filter((y, k, a) => k === 0 || y - a[k - 1] > 4);
  }

  function glide(to) {
    const from = scrollY;
    if (reduce.matches || Math.abs(to - from) < 1) { anim = null; scrollTo({ top: to, behavior: "instant" }); return; }
    const start = performance.now();
    const run = (anim = { to });
    const tick = (now) => {
      if (anim !== run) return;
      const u = Math.min(1, (now - start) / DURATION);
      const e = 1 - Math.pow(1 - u, 3); // ease out: quick start, soft landing
      scrollTo({ top: from + (to - from) * e, behavior: "instant" });
      if (u < 1) requestAnimationFrame(tick); else anim = null;
    };
    requestAnimationFrame(tick);
  }

  function step(dir) {
    const ps = points();
    const y = anim ? anim.to : scrollY;
    const to = dir > 0 ? ps.find((p) => p > y + 2) : ps.reverse().find((p) => p < y - 2);
    if (to !== undefined) glide(to);
  }

  const nearest = () => {
    const ps = points();
    return ps.reduce((a, b) => (Math.abs(b - scrollY) < Math.abs(a - scrollY) ? b : a), ps[0]);
  };

  addEventListener("wheel", (e) => {
    if (!wide.matches || e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    e.preventDefault();
    const now = performance.now();
    const gap = now - lastWheel;
    lastWheel = now;
    // A trackpad swipe keeps sending events as it coasts; only a pause starts the next step.
    if (gap > QUIET) { locked = false; acc = 0; }
    if (locked) return;
    acc += e.deltaY * (e.deltaMode === 1 ? 16 : 1);
    if (Math.abs(acc) < 20) return;
    locked = true;
    step(Math.sign(acc));
  }, { passive: false });

  addEventListener("keydown", (e) => {
    if (!wide.matches || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target instanceof Element ? e.target : document.body;
    if (t.closest("input, textarea, select, [contenteditable]")) return;
    const k = e.key;
    if (k === " " && t.closest("a, button, summary")) return;
    if (k === "Home" || k === "End") {
      e.preventDefault();
      const ps = points();
      return glide(k === "Home" ? 0 : ps[ps.length - 1]);
    }
    const dir = k === "PageDown" || k === "ArrowDown" || (k === " " && !e.shiftKey) ? 1
      : k === "PageUp" || k === "ArrowUp" || (k === " " && e.shiftKey) ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    if (!e.repeat || !anim) step(dir);
  });

  // In-page links glide to their section too.
  document.addEventListener("click", (e) => {
    const a = e.target instanceof Element && e.target.closest('a[href^="#"]');
    if (!a || !wide.matches || a.classList.contains("skip-link")) return;
    const id = a.getAttribute("href");
    const el = id.length > 1 && document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    const band = el.closest(".leg:not(.hero-side), .hero") || el;
    const max = document.documentElement.scrollHeight - innerHeight;
    glide(Math.min(max, Math.max(0, Math.round(band.getBoundingClientRect().top + scrollY - header.offsetHeight))));
    history.pushState(null, "", id);
  });

  // Anything else that leaves you between sections (dragging the scrollbar, resizing) settles.
  const settleSoon = () => {
    clearTimeout(settle);
    settle = setTimeout(() => { if (wide.matches && !anim) glide(nearest()); }, 140);
  };
  addEventListener("scroll", () => { if (!anim) settleSoon(); }, { passive: true });
  addEventListener("resize", settleSoon);
})();
