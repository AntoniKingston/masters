/* Shared helpers for figures */
(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) {
      if (k === "text") e.textContent = attrs[k];
      else e.setAttribute(k, attrs[k]);
    }
    if (parent) parent.appendChild(e);
    return e;
  }

  function svg(container, w, h) {
    container.innerHTML = "";
    return el("svg", { viewBox: `0 0 ${w} ${h}`, preserveAspectRatio: "xMidYMid meet" }, container);
  }

  // mulberry32 seeded RNG
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gauss(r) {
    let u = 0, v = 0;
    while (u === 0) u = r();
    while (v === 0) v = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  /* A tiny animation loop bound to a slide: start() on enter, stop() on leave */
  const isStatic = () => document.body.classList.contains("static");

  function loop(fn) {
    let id = null, t0 = 0;
    function frame(t) {
      if (!t0) t0 = t;
      const keep = fn((t - t0) / 1000);
      id = keep === false ? null : requestAnimationFrame(frame);
    }
    return {
      start() {
        if (isStatic()) { for (let i = 0, t = 0; i < 2000 && fn(t) !== false; i++, t += 1 / 60); return; }
        if (id === null) { t0 = 0; id = requestAnimationFrame(frame); }
      },
      stop() { if (id !== null) cancelAnimationFrame(id); id = null; },
      get running() { return id !== null; },
    };
  }

  /* Tween a value over duration ms, calling onUpdate(eased t) */
  function tween(ms, onUpdate, onDone) {
    if (isStatic()) { onUpdate(1); if (onDone) onDone(); return () => {}; }
    let start = null, id;
    function f(t) {
      if (start === null) start = t;
      const p = Math.min(1, (t - start) / ms);
      onUpdate(ease(p));
      if (p < 1) id = requestAnimationFrame(f); else if (onDone) onDone();
    }
    id = requestAnimationFrame(f);
    return () => cancelAnimationFrame(id);
  }

  const palette = ["#e0574f", "#3b82c4", "#3aa17e", "#8a5cc2", "#e39a2d", "#6b7280", "#d0679b", "#2aa3b8"];

  // interpolate white -> colour, for heatmaps
  function heat(v, hex) {
    hex = hex || "#1f8a70";
    const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    v = clamp(v, 0, 1);
    const mix = (c) => Math.round(255 + (c - 255) * v);
    return `rgb(${mix(r)},${mix(g)},${mix(b)})`;
  }

  window.U = { el, svg, rng, gauss, lerp, clamp, ease, loop, tween, palette, heat, NS };
})();
