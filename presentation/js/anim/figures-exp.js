/* Experiment figures: redrawn Fig. 7 panels, the gap, ideas A/B/C */
(function () {
  "use strict";
  const { el, svg, palette, heat, tween } = window.U;
  const ORANGE = "#e39a2d", BLUE = "#3b82c4", GREEN = "#3aa17e", GREY = "#9aa0ad", INK = "#1b2130", OCHRE = "#b5852a";

  function axes(s, P, xl, yl) {
    el("line", { x1: P.l, y1: P.b, x2: P.r, y2: P.b, stroke: "#8a90a0" }, s);
    el("line", { x1: P.l, y1: P.t, x2: P.l, y2: P.b, stroke: "#8a90a0" }, s);
    el("text", { x: (P.l + P.r) / 2, y: P.b + 46, "text-anchor": "middle", class: "lbl-s", text: xl }, s);
    el("text", { x: P.l - 52, y: (P.t + P.b) / 2, "text-anchor": "middle", class: "lbl-s",
      transform: `rotate(-90 ${P.l - 52} ${(P.t + P.b) / 2})`, text: yl }, s);
  }
  function drawIn(path, ms) {
    const L = path.getTotalLength ? path.getTotalLength() : 1000;
    path.style.strokeDasharray = L; path.style.strokeDashoffset = L;
    return tween(ms || 1200, (e) => { path.style.strokeDashoffset = L * (1 - e); });
  }

  /* ---------------------------------------------- Fig 7A: approximation ladder */
  const ladder = (function () {
    const host = document.getElementById("fig-ladder");
    if (!host) return null;
    const s = svg(host, 560, 430);
    const P = { l: 80, r: 540, t: 30, b: 360 };
    axes(s, P, "prefix size / |Full-H top set|", "recall");
    const X = (x) => P.l + x / 5 * (P.r - P.l), Y = (y) => P.b - y * (P.b - P.t);
    [0, .5, 1].forEach((y) => el("text", { x: P.l - 10, y: Y(y) + 6, "text-anchor": "end", class: "lbl-s", text: y.toFixed(1) }, s));
    [0, 1, 2, 3, 4, 5].forEach((x) => el("text", { x: X(x), y: P.b + 22, "text-anchor": "middle", class: "lbl-s", text: x }, s));
    const curves = [
      { f: () => 1, col: BLUE, name: "Full H", w: 5 },
      { f: (x) => 1 - Math.exp(-1.7 * x), col: ORANGE, name: "H = D (cache)", w: 4 },
      { f: (x) => 1 - Math.exp(-1.15 * x), col: GREEN, name: "H = I", w: 4 },
    ];
    const paths = curves.map((c, i) => {
      let d = "";
      for (let k = 0; k <= 100; k++) { const x = 5 * k / 100; d += (k ? "L" : "M") + X(x) + "," + Y(c.f(x)); }
      el("line", { x1: 330, y1: 250 + i * 28, x2: 360, y2: 250 + i * 28, stroke: c.col, "stroke-width": 4 }, s);
      el("text", { x: 368, y: 256 + i * 28, class: "lbl-s", text: c.name }, s);
      return el("path", { d, fill: "none", stroke: c.col, "stroke-width": c.w }, s);
    });
    return { play() { paths.forEach((p) => drawIn(p, 1400)); } };
  })();

  /* ---------------------------------------------- Fig 7C: runtime */
  const runtime = (function () {
    const host = document.getElementById("fig-runtime");
    if (!host) return null;
    const s = svg(host, 560, 430);
    const P = { l: 90, r: 540, t: 30, b: 360 };
    axes(s, P, "", "seconds / query (log)");
    const Y = (v) => P.b - (Math.log10(v) + 2) / 3.3 * (P.b - P.t);
    [0.01, 0.1, 1, 10].forEach((v) => {
      el("line", { x1: P.l, y1: Y(v), x2: P.r, y2: Y(v), stroke: "#eee9df" }, s);
      el("text", { x: P.l - 10, y: Y(v) + 6, "text-anchor": "end", class: "lbl-s", text: v >= 1 ? v : v.toString() }, s);
    });
    const bars = [
      { n: "EK-FAC", v: 12, col: GREY, tag: "" },
      { n: "PRISM full grad", v: 6, col: BLUE, tag: "~2× faster" },
      { n: "PRISM cached", v: 12 / 470, col: ORANGE, tag: "~470× faster" },
    ];
    const rects = bars.map((b, i) => {
      const x = P.l + 30 + i * 145;
      el("text", { x: x + 50, y: P.b + 28, "text-anchor": "middle", class: "lbl-s", text: b.n }, s);
      const R = el("rect", { x, y: P.b, width: 100, height: 0, fill: b.col, rx: 4 }, s);
      const T = el("text", { x: x + 50, y: Y(b.v) - 12, "text-anchor": "middle", style: `font-size:19px;font-weight:700;fill:${b.col}`, text: b.tag, opacity: 0 }, s);
      return { R, T, top: Y(b.v) };
    });
    return {
      play() {
        tween(1100, (e) => rects.forEach((r) => {
          const h = (P.b - r.top) * e;
          r.R.setAttribute("y", P.b - h); r.R.setAttribute("height", h); r.T.setAttribute("opacity", e > .9 ? 1 : 0);
        }));
      },
    };
  })();

  /* ---------------------------------------------- Fig 7D: random projection */
  const randproj = (function () {
    const host = document.getElementById("fig-randproj");
    if (!host) return null;
    const s = svg(host, 560, 430);
    const P = { l: 80, r: 540, t: 30, b: 360 };
    axes(s, P, "storage budget (bytes / train point)", "recall of EK-FAC top set");
    const X = (b) => P.l + (Math.log2(b) - 4) / 4 * (P.r - P.l), Y = (y) => P.b - y * (P.b - P.t);
    [16, 32, 64, 128, 256].forEach((b) => el("text", { x: X(b), y: P.b + 22, "text-anchor": "middle", class: "lbl-s", text: b }, s));
    [0, .5, 1].forEach((y) => el("text", { x: P.l - 10, y: Y(y) + 6, "text-anchor": "end", class: "lbl-s", text: y.toFixed(1) }, s));
    const pts = [[16, .2], [32, .205], [64, .21], [128, .22], [256, .23]];
    const d = pts.map((p, i) => (i ? "L" : "M") + X(p[0]) + "," + Y(p[1])).join("");
    const path = el("path", { d, fill: "none", stroke: ORANGE, "stroke-width": 4 }, s);
    pts.forEach((p) => el("circle", { cx: X(p[0]), cy: Y(p[1]), r: 6, fill: ORANGE }, s));
    el("line", { x1: X(82), y1: P.t, x2: X(82), y2: P.b, stroke: "#b9bcc4", "stroke-dasharray": "5 5" }, s);
    const dot = el("circle", { cx: X(82), cy: Y(.72), r: 0, fill: BLUE }, s);
    el("text", { x: X(82) + 14, y: Y(.72) - 12, style: `font-size:19px;font-weight:700;fill:${BLUE}`, text: "PRISM cache, 82 B" }, s);
    el("text", { x: X(256), y: Y(.23) - 16, "text-anchor": "end", style: `font-size:18px;fill:${ORANGE}`, text: "random-projected EK-FAC" }, s);
    return { play() { drawIn(path, 1000); tween(900, (e) => dot.setAttribute("r", 10 * e)); } };
  })();

  window.Deck.register("s-their-exp", {
    enter() { [ladder, runtime, randproj].forEach((f) => f && f.play()); },
  });

  /* ---------------------------------------------- spectrum of curvature choices */
  function spectrum(host, withIdeaA) {
    const s = svg(host, 800, withIdeaA ? 560 : 420);
    const P = { l: 90, r: 760, t: 40, b: withIdeaA ? 470 : 340 };
    axes(s, P, "query-time cost", "curvature captured");
    const pt = (x, y) => [P.l + x * (P.r - P.l), P.b - y * (P.b - P.t)];
    const items = [
      { x: .08, y: .1, name: "H = I", sub: "no curvature", col: GREEN },
      { x: .14, y: .5, name: "H = D (cache)", sub: "diagonal stiffness", col: ORANGE },
      { x: .95, y: .93, name: "Full H", sub: "CG in Kd dims, no cache", col: BLUE, left: true },
    ];
    // unexplored region
    const [rx, ry] = pt(.1, .97), [rx2, ry2] = pt(.6, .58);
    const region = el("rect", { x: rx, y: ry, width: rx2 - rx, height: ry2 - ry, rx: 18, fill: "rgba(181,133,42,.10)", stroke: OCHRE, "stroke-width": 2.5, "stroke-dasharray": "8 6" }, s);
    const qm = el("text", { x: (rx + rx2) / 2, y: (ry + ry2) / 2 + 14, "text-anchor": "middle", style: `font-size:44px;font-weight:700;fill:${OCHRE}`, text: "?" }, s);
    el("text", { x: (rx + rx2) / 2, y: ry + 30, "text-anchor": "middle", style: `font-size:18px;fill:${OCHRE}`, text: "unexplored: graph-structured curvature" }, s);
    items.forEach((it) => {
      const [x, y] = pt(it.x, it.y);
      el("circle", { cx: x, cy: y, r: 12, fill: it.col }, s);
      const tx = it.left ? x - 20 : x + 20, anc = it.left ? "end" : "start";
      el("text", { x: tx, y: y + 6, "text-anchor": anc, style: `font-size:21px;font-weight:700;fill:${it.col}`, text: it.name }, s);
      el("text", { x: tx, y: y + 30, "text-anchor": anc, class: "lbl-s", text: it.sub }, s);
    });
    if (withIdeaA) {
      qm.setAttribute("opacity", 0);
      const [x, y] = pt(.16, .76);
      const g = el("g", {}, s);
      el("circle", { cx: x, cy: y, r: 15, fill: OCHRE, stroke: "white", "stroke-width": 4 }, g);
      el("text", { x: x + 24, y: y + 4, style: `font-size:22px;font-weight:700;fill:${OCHRE}`, text: "A: (D + ηG_A)⁻¹ ⊗ I_d + cache" }, g);
      el("text", { x: x + 24, y: y + 30, class: "lbl-s", text: "K×K solve, same O(Nk) scoring" }, g);
      // size comparison
      el("text", { x: P.l + 10, y: P.b + 80, class: "lbl-s", text: "" }, s);
      return { region, g };
    }
    return { region };
  }
  (function gap() {
    const host = document.getElementById("fig-gap");
    if (host) spectrum(host, false);
  })();
  (function ideaA() {
    const host = document.getElementById("fig-ideaA");
    if (!host) return;
    const { g } = spectrum(host, true);
    g.style.transition = "opacity .5s";
    window.Deck.register("s-idea-a", { frag(n) { g.setAttribute("opacity", n >= 1 ? 1 : 0); } });
  })();

  /* ---------------------------------------------- idea B: Neumann diffusion */
  (function neumann() {
    const host = document.getElementById("fig-neumann");
    if (!host) return;
    const s = svg(host, 760, 580);
    // 4 communities x 6 nodes + 2 hubs
    const C = 4, S = 6, HUBS = 2, N = C * S + HUBS;
    const centers = [[180, 150], [580, 150], [180, 440], [580, 440]];
    const nodes = [];
    for (let c = 0; c < C; c++) for (let i = 0; i < S; i++) {
      const a = i / S * 2 * Math.PI + c;
      nodes.push({ x: centers[c][0] + 92 * Math.cos(a), y: centers[c][1] + 92 * Math.sin(a), c });
    }
    nodes.push({ x: 380, y: 250, c: -1 }, { x: 380, y: 340, c: -1 });
    // adjacency
    const A = Array.from({ length: N }, () => new Float64Array(N));
    const add = (i, j, w) => { A[i][j] += w; A[j][i] += w; };
    for (let c = 0; c < C; c++) for (let i = 0; i < S; i++) {
      add(c * S + i, c * S + (i + 1) % S, 1);
      add(c * S + i, c * S + (i + 2) % S, .5);
    }
    for (let h = 0; h < HUBS; h++) for (let i = 0; i < C * S; i++) if ((i + h) % 2 === 0) add(C * S + h, i, .6);
    // uniform local stiffness; M rescaled to spectral radius 0.8 so the series converges
    let hubs = true;
    function Mmat() {
      const M = Array.from({ length: N }, () => new Float64Array(N));
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const off = !hubs && (nodes[i].c < 0 || nodes[j].c < 0);
        M[i][j] = off ? 0 : A[i][j];
      }
      let v = new Float64Array(N).fill(1), lam = 1;
      for (let it = 0; it < 100; it++) {
        const w = new Float64Array(N);
        for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) w[i] += M[i][j] * v[j];
        lam = Math.hypot(...w); v = w.map((x) => x / lam);
      }
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) M[i][j] *= .8 / lam;
      return M;
    }
    const edgeG = el("g", {}, s);
    const edges = [];
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) if (A[i][j] > 0) {
      edges.push({ i, j, L: el("line", { x1: nodes[i].x, y1: nodes[i].y, x2: nodes[j].x, y2: nodes[j].y, stroke: "#c9ccd3", "stroke-width": 1 + A[i][j] * 1.5 }, edgeG) });
    }
    const nodeEls = nodes.map((n) => {
      const col = n.c < 0 ? INK : palette[n.c];
      const ring = el("circle", { cx: n.x, cy: n.y, r: 14, fill: "#fff", stroke: col, "stroke-width": 3 }, s);
      const fill = el("circle", { cx: n.x, cy: n.y, r: 0, fill: col }, s);
      fill.style.transition = "r .5s ease, opacity .5s";
      return { ring, fill };
    });
    el("text", { x: 380, y: 215, "text-anchor": "middle", class: "lbl-s", text: "hubs" }, s);
    const status = el("text", { x: 20, y: 565, class: "lbl", text: "" }, s);
    const query = [0, 1];
    let m = 0;
    function update() {
      const M = Mmat();
      let v = new Float64Array(N); query.forEach((q) => { v[q] = 1; });
      const acc = Float64Array.from(v);
      for (let st = 1; st <= m; st++) {
        const nv = new Float64Array(N);
        for (let i = 0; i < N; i++) { let sum = 0; for (let j = 0; j < N; j++) sum += M[i][j] * v[j]; nv[i] = -sum; }
        v = nv; for (let i = 0; i < N; i++) acc[i] += v[i];
      }
      const mx = Math.max(...acc.map(Math.abs));
      let reached = 0;
      nodes.forEach((n, i) => {
        const val = Math.abs(acc[i]) / mx;
        const on = val > .006 && !(!hubs && n.c < 0);
        if (on) reached++;
        nodeEls[i].fill.setAttribute("r", on ? 5 + 9 * Math.sqrt(val) : 0);
        nodeEls[i].ring.setAttribute("opacity", !hubs && n.c < 0 ? .15 : 1);
        nodeEls[i].ring.setAttribute("stroke-width", query.includes(i) ? 6 : 3);
      });
      edges.forEach((e) => {
        const hubEdge = nodes[e.i].c < 0 || nodes[e.j].c < 0;
        e.L.setAttribute("opacity", !hubs && hubEdge ? .08 : 1);
      });
      status.textContent = `m = ${m}  ·  prototypes reached by the query: ${reached} / ${hubs ? N : N - HUBS}`;
      document.getElementById("nm-m-val").textContent = m;
    }
    const sl = document.getElementById("nm-m");
    sl.addEventListener("input", () => { m = +sl.value; update(); });
    const hb = document.getElementById("nm-hubs");
    hb.addEventListener("click", () => { hubs = !hubs; hb.classList.toggle("on", !hubs); update(); });
    update();
    window.Deck.register("s-idea-b", {
      enter() { m = 0; sl.value = 0; hubs = true; hb.classList.remove("on"); update(); },
    });
  })();

  /* ---------------------------------------------- idea C: decomposition */
  (function ideaC() {
    const host = document.getElementById("fig-ideaC");
    if (!host || !window.CoUsage) return;
    const { K, comm, C, build } = window.CoUsage;
    const G = build("strong", 2500, 8);
    const ord = [...Array(K).keys()].sort((a, b) => comm[a] - comm[b] || a - b);
    const s = svg(host, 1040, 400);
    const size = 290, cs = size / K;
    let mx = 0;
    for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) if (i !== j) mx = Math.max(mx, G[i][j]);
    const lm = Math.log1p(mx);
    const parts = [
      { x: 20, name: "M", f: () => true },
      { x: 375, name: "M_block  (communities)", f: (i, j) => comm[i] === comm[j] && comm[i] !== C },
      { x: 730, name: "U_r Σ_r U_rᵀ  (hubs)", f: (i, j) => comm[i] === C || comm[j] === C },
    ];
    parts.forEach((p, pi) => {
      el("text", { x: p.x + size / 2, y: 30, "text-anchor": "middle", style: "font-size:22px;font-weight:700", text: p.name }, s);
      el("rect", { x: p.x - 1, y: 49, width: size + 2, height: size + 2, fill: "none", stroke: "#e2ded4" }, s);
      for (let a = 0; a < K; a++) for (let b = 0; b < K; b++) {
        const i = ord[a], j = ord[b];
        if (i === j || !p.f(i, j)) continue;
        el("rect", { x: p.x + b * cs, y: 50 + a * cs, width: cs + .3, height: cs + .3, fill: heat(Math.log1p(G[i][j]) / lm, pi === 2 ? INK : "#1f8a70") }, s);
      }
    });
    el("text", { x: 340, y: 210, "text-anchor": "middle", style: "font-size:44px;fill:#8a90a0", text: "≈" }, s);
    el("text", { x: 695, y: 210, "text-anchor": "middle", style: "font-size:44px;fill:#8a90a0", text: "+" }, s);
    el("text", { x: 20, y: 380, class: "lbl-s", text: "synthetic co-usage, community-ordered" }, s);
    el("text", { x: 375, y: 380, class: "lbl-s", text: "small exact inverses per block" }, s);
    el("text", { x: 730, y: 380, class: "lbl-s", text: "rank-r: Woodbury, or project out" }, s);
  })();
})();
