/* PRISM figures: routing (top-k cosine), logit decomposition, clustering losses */
(function () {
  "use strict";
  const { el, svg, rng, gauss, palette, loop, lerp, tween } = window.U;

  function arrowDefs(s, id, col) {
    let defs = s.querySelector("defs") || el("defs", {}, s);
    const m = el("marker", { id, viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 4, markerHeight: 4, orient: "auto-start-reverse" }, defs);
    el("path", { d: "M0,0 L10,5 L0,10 z", fill: col }, m);
    return `url(#${id})`;
  }

  /* ------------------------------------------------------------- routing */
  (function routing() {
    const host = document.getElementById("fig-routing");
    if (!host) return;
    const W = 800, H = 620, O = [300, 320], R = 230;
    const s = svg(host, W, H);
    const protos = [
      { ang: 15, n: .42, name: "p₁" }, { ang: 70, n: .48, name: "p₂" }, { ang: 130, n: .45, name: "p₃" },
      { ang: 195, n: .5, name: "p₄" }, { ang: 250, n: .45, name: "p₅" }, { ang: 320, n: .48, name: "p₆" },
    ].map((p, i) => ({ ...p, col: palette[i], rad: p.ang * Math.PI / 180 }));
    el("circle", { cx: O[0], cy: O[1], r: R, fill: "none", stroke: "#e2ded4", "stroke-dasharray": "4 6" }, s);
    el("text", { x: 20, y: 34, class: "lbl-s", text: "hidden space (2-D sketch): cosine = angle" }, s);

    const pEls = protos.map((p, i) => {
      const mk = arrowDefs(s, "ar-p" + i, p.col);
      const x = O[0] + Math.cos(p.rad) * R * p.n, y = O[1] - Math.sin(p.rad) * R * p.n;
      const line = el("line", { x1: O[0], y1: O[1], x2: x, y2: y, stroke: p.col, "stroke-width": 6, "marker-end": mk }, s);
      const lx = O[0] + Math.cos(p.rad) * (R * p.n + 30), ly = O[1] - Math.sin(p.rad) * (R * p.n + 30) + 7;
      const t = el("text", { x: lx, y: ly, "text-anchor": "middle", style: `font-size:22px;font-weight:700;fill:${p.col}`, text: p.name }, s);
      return { line, t };
    });
    const mkZ = arrowDefs(s, "ar-z", "#1b2130");
    const mkH = arrowDefs(s, "ar-h", "#9aa0ad");
    const mkR = arrowDefs(s, "ar-r", "#c2562f");
    const zhat = el("line", { stroke: "#9aa0ad", "stroke-width": 5, "marker-end": mkH }, s);
    const res = el("line", { stroke: "#c2562f", "stroke-width": 3, "stroke-dasharray": "8 6", "marker-end": mkR }, s);
    const zl = el("line", { stroke: "#1b2130", "stroke-width": 5, "marker-end": mkZ }, s);
    const zt = el("text", { style: "font-size:24px;font-weight:700", text: "zₜ" }, s);

    // legend
    const ly = 585;
    el("line", { x1: 20, y1: ly, x2: 50, y2: ly, stroke: "#1b2130", "stroke-width": 5 }, s);
    el("text", { x: 58, y: ly + 7, class: "lbl-s", text: "zₜ" }, s);
    el("line", { x1: 100, y1: ly, x2: 130, y2: ly, stroke: "#9aa0ad", "stroke-width": 5 }, s);
    el("text", { x: 138, y: ly + 7, class: "lbl-s", text: "ẑₜ = Σ aᵢ pᵢ" }, s);
    el("line", { x1: 270, y1: ly, x2: 300, y2: ly, stroke: "#c2562f", "stroke-width": 3, "stroke-dasharray": "8 6" }, s);
    el("text", { x: 308, y: ly + 7, class: "lbl-s", text: "rₜ = zₜ − ẑₜ" }, s);

    // activation panel
    el("text", { x: 590, y: 60, class: "lbl", text: "aᵢ = ReLU(cos)" }, s);
    const bars = protos.map((p, i) => {
      const y = 100 + i * 66;
      el("text", { x: 590, y: y + 24, style: `font-size:20px;font-weight:700;fill:${p.col}`, text: p.name }, s);
      el("rect", { x: 625, y, width: 110, height: 32, rx: 5, fill: "#f1eee7" }, s);
      const b = el("rect", { x: 625, y, width: 0, height: 32, rx: 5, fill: p.col }, s);
      const v = el("text", { x: 742, y: y + 24, class: "lbl-s mono", text: "" }, s);
      return { b, v };
    });

    let k = 2, zAng = 40 * Math.PI / 180;
    const zN = 1.0;
    function update() {
      const z = [Math.cos(zAng), Math.sin(zAng)];
      const acts = protos.map((p) => Math.max(0, z[0] * Math.cos(p.rad) + z[1] * Math.sin(p.rad)));
      const order = acts.map((a, i) => [a, i]).sort((a, b) => b[0] - a[0]);
      const active = new Set(order.slice(0, k).filter((x) => x[0] > 0).map((x) => x[1]));
      let hx = 0, hy = 0;
      protos.forEach((p, i) => {
        const on = active.has(i);
        const a = on ? acts[i] : 0;
        hx += a * Math.cos(p.rad) * p.n; hy += a * Math.sin(p.rad) * p.n;
        pEls[i].line.setAttribute("opacity", on ? 1 : .18);
        pEls[i].t.setAttribute("opacity", on ? 1 : .35);
        bars[i].b.setAttribute("width", acts[i] * 110);
        bars[i].b.setAttribute("opacity", on ? 1 : .25);
        bars[i].v.textContent = on ? a.toFixed(2) : "0";
      });
      const zx = O[0] + z[0] * R * zN, zy = O[1] - z[1] * R * zN;
      const hX = O[0] + hx * R, hY = O[1] - hy * R;
      zl.setAttribute("x1", O[0]); zl.setAttribute("y1", O[1]); zl.setAttribute("x2", zx); zl.setAttribute("y2", zy);
      zhat.setAttribute("x1", O[0]); zhat.setAttribute("y1", O[1]); zhat.setAttribute("x2", hX); zhat.setAttribute("y2", hY);
      res.setAttribute("x1", hX); res.setAttribute("y1", hY); res.setAttribute("x2", zx); res.setAttribute("y2", zy);
      zt.setAttribute("x", O[0] + z[0] * (R + 30) - 12); zt.setAttribute("y", O[1] - z[1] * (R + 30) + 8);
    }
    const slider = document.getElementById("routing-k");
    slider.addEventListener("input", () => { k = +slider.value; document.getElementById("routing-k-val").textContent = k; update(); });
    const anim = loop((t) => { zAng = 40 * Math.PI / 180 + t * .8; update(); return t < 7.85; });
    document.getElementById("routing-play").addEventListener("click", () => { anim.stop(); anim.start(); });
    update();
    window.Deck.register("s-prism-forward", {
      enter() { zAng = 40 * Math.PI / 180; update(); },
      leave() { anim.stop(); },
    });
  })();

  /* -------------------------------------------------------------- logits */
  (function logits() {
    const host = document.getElementById("fig-logits");
    if (!host) return;
    const W = 1100, H = 520;
    const s = svg(host, W, H);
    const protos = [
      { id: "P605", tag: "idiom / phrase", desc: "Completes fixed phrases such as “a little <b>bit</b>”.", col: palette[4] },
      { id: "P76", tag: "help / action", desc: "Practical help and repair: <b>help</b>, work, fix.", col: palette[1] },
      { id: "P884", tag: "care / virtue", desc: "Abstract repair: <b>love</b>, care, kindness, effort, creativity.", col: palette[3] },
      { id: "P497", tag: "support / family", desc: "Social support: help, love, <b>patience</b>.", col: palette[2] },
      { id: "other", tag: "residual + 12 other active", desc: "The residual $Wr_t$ and the remaining active prototypes, collapsed into one column.", col: "#b9bcc4" },
    ];
    const toks = [
      ["help", [0.47, 1.18, -0.07, 0.59, 6.6]],
      ["bit", [3.49, -0.39, -0.12, -0.44, 7.7]],
      ["love", [0.03, 0.48, 1.48, 0.77, 5.5]],
      ["patience", [1.03, 0.83, -0.10, 0.68, 5.4]],
      ["effort", [0.84, -0.04, 1.15, 0.04, 5.1]],
      ["care", [0.20, 0.73, 1.15, 0.40, 3.9]],
    ];
    const X0 = 190, SC = 58;
    // legend
    const legend = protos.map((p, i) => {
      const g = el("g", { style: "cursor:pointer", transform: `translate(${20 + i * 210},20)` }, s);
      el("rect", { width: 22, height: 22, rx: 4, fill: p.col }, g);
      el("text", { x: 32, y: 18, style: "font-size:20px;font-weight:700", text: p.id }, g);
      el("rect", { x: -6, y: -6, width: 200, height: 34, fill: "transparent" }, g);
      return g;
    });
    el("line", { x1: X0, y1: 70, x2: X0, y2: 500, stroke: "#8a90a0", "stroke-width": 1.5 }, s);
    el("text", { x: X0 - 6, y: 515, "text-anchor": "middle", class: "lbl-s", text: "0" }, s);
    el("text", { x: 1080, y: 82, "text-anchor": "end", class: "lbl-s", text: "final logit" }, s);
    const segs = [];
    toks.forEach((t, ti) => {
      const y = 100 + ti * 66;
      el("text", { x: X0 - 22, y: y + 27, "text-anchor": "end", style: "font-size:24px", class: "mono", text: t[0] }, s);
      let pos = X0, neg = X0;
      t[1].forEach((v, pi) => {
        const w = Math.abs(v) * SC;
        const x = v >= 0 ? pos : neg - w;
        if (v >= 0) pos += w; else neg -= w;
        const r = el("rect", { x, y: y + (v < 0 ? 8 : 0), width: w, height: v < 0 ? 24 : 40, fill: protos[pi].col, opacity: .95 }, s);
        segs.push({ r, pi });
      });
      const total = t[1].reduce((a, b) => a + b, 0);
      el("text", { x: 1080, y: y + 28, "text-anchor": "end", style: "font-size:22px;font-weight:700", class: "mono", text: "+" + total.toFixed(2) }, s);
    });
    const card = document.getElementById("logits-card");
    function focus(pi) {
      segs.forEach((sg) => sg.r.setAttribute("opacity", pi === null || sg.pi === pi ? .95 : .15));
      legend.forEach((g, i) => g.setAttribute("opacity", pi === null || i === pi ? 1 : .4));
      if (pi === null) return;
      const p = protos[pi];
      card.innerHTML = `<h3 style="color:${p.col}">${p.id} <span class="tiny">${p.tag}</span></h3><p class="small">${p.desc}</p>`;
      if (window.renderMathInElement) window.renderMathInElement(card, { delimiters: [{ left: "$", right: "$", display: false }] });
    }
    let locked = null;
    legend.forEach((g, i) => {
      g.addEventListener("mouseenter", () => focus(i));
      g.addEventListener("mouseleave", () => focus(locked));
      g.addEventListener("click", () => { locked = locked === i ? null : i; focus(locked); });
    });
    window.Deck.register("s-logits", { enter() { locked = null; focus(null); } });
  })();

  /* ---------------------------------------------------------- clustering */
  (function clustering() {
    const host = document.getElementById("fig-cluster");
    if (!host) return;
    const W = 800, H = 520;
    const s = svg(host, W, H);
    const r = rng(5);
    // 4 elongated "manifold" clusters
    const clusters = [
      { c: [170, 140], a: .5 }, { c: [600, 130], a: -.4 }, { c: [200, 390], a: -.3 }, { c: [590, 390], a: .6 },
    ];
    const toks = [];
    clusters.forEach((cl, ci) => {
      for (let i = 0; i < 45; i++) {
        const u = gauss(r) * 60, v = gauss(r) * 16;
        const x = cl.c[0] + u * Math.cos(cl.a) - v * Math.sin(cl.a);
        const y = cl.c[1] + u * Math.sin(cl.a) + v * Math.cos(cl.a);
        toks.push({ x0: x, y0: y, x, y, ci });
      }
    });
    const tokEls = toks.map((t) => el("circle", { cx: t.x, cy: t.y, r: 5, fill: palette[t.ci], opacity: .4 }, s));
    const pullG = el("g", {}, s);
    // prototypes: random init, two targets
    const start = [[400, 260], [360, 230], [440, 290], [420, 220]];
    const offT = [[390, 50], [60, 265], [720, 270], [400, 480]];      // off-manifold dictionary atoms
    const onT = clusters.map((c) => c.c);
    const protos = start.map((p, i) => ({ x: p[0], y: p[1], el: null, i }));
    protos.forEach((p) => {
      p.g = el("g", {}, s);
      el("rect", { x: -15, y: -15, width: 30, height: 30, rx: 6, fill: "white", stroke: "#1b2130", "stroke-width": 4 }, p.g);
      el("text", { y: 7, "text-anchor": "middle", style: "font-size:17px;font-weight:700", text: "p" + (p.i + 1) }, p.g);
    });
    const metric = el("text", { x: 20, y: 505, class: "lbl", text: "" }, s);

    function nearestTok(p) {
      let best = 1e9, bt = null;
      toks.forEach((t) => { const d = (t.x - p.x) ** 2 + (t.y - p.y) ** 2; if (d < best) { best = d; bt = t; } });
      return [bt, Math.sqrt(best)];
    }
    function draw(showPull) {
      protos.forEach((p) => p.g.setAttribute("transform", `translate(${p.x},${p.y})`));
      toks.forEach((t, i) => { tokEls[i].setAttribute("cx", t.x); tokEls[i].setAttribute("cy", t.y); });
      pullG.innerHTML = "";
      let tot = 0;
      protos.forEach((p) => {
        const [t, d] = nearestTok(p);
        tot += d;
        if (showPull) el("line", { x1: p.x, y1: p.y, x2: t.x, y2: t.y, stroke: "#2f6fb5", "stroke-width": 2, "stroke-dasharray": "4 4" }, pullG);
      });
      metric.textContent = `mean distance prototype → nearest token: ${(tot / protos.length).toFixed(0)} px`;
    }
    let cancel = null, mode = "off";
    function run(m) {
      mode = m;
      document.querySelectorAll("#s-losses [data-clust]").forEach((b) => b.classList.toggle("on", b.dataset.clust === m));
      if (cancel) cancel();
      const from = protos.map((p) => [p.x, p.y]);
      const tFrom = toks.map((t) => [t.x, t.y]);
      const tgt = m === "on" ? onT : offT;
      // with R2, tokens contract slightly toward their prototype
      const tTo = toks.map((t) => m === "on"
        ? [lerp(t.x0, onT[t.ci][0], .3), lerp(t.y0, onT[t.ci][1], .3)] : [t.x0, t.y0]);
      cancel = tween(2400, (e) => {
        protos.forEach((p, i) => { p.x = lerp(from[i][0], tgt[i][0], e); p.y = lerp(from[i][1], tgt[i][1], e); });
        toks.forEach((t, i) => { t.x = lerp(tFrom[i][0], tTo[i][0], e); t.y = lerp(tFrom[i][1], tTo[i][1], e); });
        draw(m === "on");
      });
    }
    function reset() {
      if (cancel) cancel();
      protos.forEach((p, i) => { p.x = start[i][0]; p.y = start[i][1]; });
      toks.forEach((t) => { t.x = t.x0; t.y = t.y0; });
      mode = "off";
      document.querySelectorAll("#s-losses [data-clust]").forEach((b) => b.classList.toggle("on", b.dataset.clust === "off"));
      draw(false);
    }
    document.querySelectorAll("#s-losses [data-clust]").forEach((b) => b.addEventListener("click", () => run(b.dataset.clust)));
    document.getElementById("cluster-reset").addEventListener("click", reset);
    reset();
    window.Deck.register("s-losses", { enter: reset, leave() { if (cancel) cancel(); } });
  })();
})();
