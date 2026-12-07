/* PRISM Hessian figures: block structure, co-usage heatmap, cached scoring diagram */
(function () {
  "use strict";
  const { el, svg, rng, gauss, palette, loop, heat } = window.U;
  const TEAL = "#1f8a70";

  /* ======================================================================
     Synthetic co-usage generator (shared with the experiment figures)
     K prototypes = C communities of size S + Hh hub prototypes
     ====================================================================== */
  const CoUsage = (function () {
    const C = 5, S = 7, HUBS = 5, K = C * S + HUBS, k = 4;
    const comm = [];                       // community id per prototype (C = hub)
    for (let c = 0; c < C; c++) for (let i = 0; i < S; i++) comm.push(c);
    for (let i = 0; i < HUBS; i++) comm.push(C);
    // a fixed "random" labelling of prototype ids
    const r0 = rng(99);
    const shuffled = [...Array(K).keys()];
    for (let i = K - 1; i > 0; i--) { const j = Math.floor(r0() * (i + 1)); [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]; }

    function token(r, mode) {
      const c = Math.floor(r() * C);
      const picks = new Set();
      const fromComm = () => c * S + Math.floor(r() * S);
      const hub = () => C * S + Math.floor(r() * HUBS);
      const any = () => Math.floor(r() * K);
      while (picks.size < k) {
        const u = r();
        if (mode === "strong") picks.add(u < .82 ? fromComm() : hub());
        else picks.add(u < .3 ? fromComm() : u < .7 ? hub() : any());
      }
      return [...picks].map((i) => [i, .3 + .7 * r()]);
    }
    function build(mode, n, seed) {
      const r = rng(seed || 3);
      const G = Array.from({ length: K }, () => new Float64Array(K));
      for (let t = 0; t < n; t++) {
        const act = token(r, mode);
        act.forEach(([i, a]) => act.forEach(([j, b]) => { G[i][j] += a * b; }));
      }
      return G;
    }
    return { C, S, HUBS, K, k, comm, shuffled, token, build };
  })();
  window.CoUsage = CoUsage;

  /* ======================================================================
     Theorem 4.1 block matrix
     ====================================================================== */
  (function blocks() {
    const host = document.getElementById("fig-blocks");
    if (!host) return;
    const Kb = 6, d = 4, cell = 20, OX = 30, OY = 60;
    const s = svg(host, 800, 560);
    const r = rng(21);
    // small symmetric co-usage matrix with two communities
    const G = [
      [1.0, .55, .45, .05, .02, .2],
      [.55, .9, .5, .03, .05, .25],
      [.45, .5, .8, .04, .02, .2],
      [.05, .03, .04, .9, .6, .22],
      [.02, .05, .02, .6, .85, .25],
      [.2, .25, .2, .22, .25, 1.0],
    ];
    // local blocks B_k = A_k (I - q q^T) + q t^T + t q^T
    const B = [];
    for (let k = 0; k < Kb; k++) {
      const q = Array.from({ length: d }, () => gauss(r));
      const nq = Math.hypot(...q); q.forEach((_, i) => q[i] /= nq);
      let t = Array.from({ length: d }, () => gauss(r) * .12);
      const dot = t.reduce((a, v, i) => a + v * q[i], 0);
      t = t.map((v, i) => v - dot * q[i]);
      const A = .9 + r() * .5;
      B.push(Array.from({ length: d }, (_, a) => Array.from({ length: d }, (_, b) =>
        A * ((a === b ? 1 : 0) - q[a] * q[b]) + q[a] * t[b] + t[a] * q[b])));
    }
    const val = (term, i, j, a, b) => {
      let v = 0;
      if (term !== "b" && a === b) v += .9 * G[i][j];
      if (term !== "g" && i === j) v += B[i][a][b];
      return v;
    };
    el("text", { x: OX, y: 36, class: "lbl-s", text: `H  (K·d × K·d),  K = ${Kb},  d = ${d}` }, s);
    const cells = [];
    for (let i = 0; i < Kb; i++) for (let j = 0; j < Kb; j++) for (let a = 0; a < d; a++) for (let b = 0; b < d; b++) {
      const R = el("rect", { x: OX + (j * d + b) * cell, y: OY + (i * d + a) * cell, width: cell - 1, height: cell - 1, fill: "#fff" }, s);
      cells.push({ R, i, j, a, b });
    }
    for (let i = 0; i <= Kb; i++) {
      el("line", { x1: OX + i * d * cell - .5, y1: OY, x2: OX + i * d * cell - .5, y2: OY + Kb * d * cell, stroke: "#1b2130", "stroke-width": 1.5 }, s);
      el("line", { x1: OX, y1: OY + i * d * cell - .5, x2: OX + Kb * d * cell, y2: OY + i * d * cell - .5, stroke: "#1b2130", "stroke-width": 1.5 }, s);
    }
    const hl = el("rect", { width: d * cell, height: d * cell, fill: "none", stroke: "#e39a2d", "stroke-width": 4, opacity: 0 }, s);
    const hover = el("rect", { x: OX, y: OY, width: Kb * d * cell, height: Kb * d * cell, fill: "transparent" }, s);

    // zoom panel
    const ZX = 560, ZY = 110, zc = 50;
    const zt = el("text", { x: ZX, y: 80, class: "lbl", text: "block (i, j)" }, s);
    const zcells = [];
    for (let a = 0; a < d; a++) for (let b = 0; b < d; b++) {
      const R = el("rect", { x: ZX + b * zc, y: ZY + a * zc, width: zc - 3, height: zc - 3, rx: 4, fill: "#fff", stroke: "#e2ded4" }, s);
      const T = el("text", { x: ZX + b * zc + zc / 2 - 1, y: ZY + a * zc + zc / 2 + 5, "text-anchor": "middle", class: "mono", style: "font-size:13px;fill:#1b2130", text: "" }, s);
      zcells.push({ R, T, a, b });
    }
    const zdesc = el("text", { x: ZX, y: ZY + d * zc + 40, class: "lbl-s", text: "" }, s);
    const zdesc2 = el("text", { x: ZX, y: ZY + d * zc + 66, class: "lbl-s", text: "" }, s);

    let term = "both", sel = [0, 1];
    const color = (v) => v >= 0 ? heat(Math.min(1, v / 1.2), TEAL) : heat(Math.min(1, -v / .6), "#c2562f");
    function draw() {
      cells.forEach((c) => c.R.setAttribute("fill", color(val(term, c.i, c.j, c.a, c.b))));
      const [i, j] = sel;
      hl.setAttribute("x", OX + j * d * cell - 1); hl.setAttribute("y", OY + i * d * cell - 1); hl.setAttribute("opacity", 1);
      zt.textContent = `block (${i + 1}, ${j + 1})`;
      zcells.forEach((z) => {
        const v = val(term, i, j, z.a, z.b);
        z.R.setAttribute("fill", color(v));
        z.T.textContent = Math.abs(v) < .005 ? "0" : v.toFixed(2);
      });
      if (i === j) {
        zdesc.textContent = term === "g" ? "η(G_A)ₖₖ · I_d" : term === "b" ? "B_k (local stiffness)" : "η(G_A)ₖₖ · I_d  +  B_k";
        zdesc2.textContent = "local curvature of prototype k";
      } else {
        zdesc.textContent = term === "b" ? "0  (clustering is local)" : "η(G_A)ᵢⱼ · I_d";
        zdesc2.textContent = "coupling only via co-usage";
      }
    }
    hover.addEventListener("pointermove", (e) => {
      const pt = s.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      const p = pt.matrixTransform(s.getScreenCTM().inverse());
      const j = Math.floor((p.x - OX) / (d * cell)), i = Math.floor((p.y - OY) / (d * cell));
      if (i >= 0 && j >= 0 && i < Kb && j < Kb && (i !== sel[0] || j !== sel[1])) { sel = [i, j]; draw(); }
    });
    document.querySelectorAll("#s-hess41 [data-term]").forEach((b) => b.addEventListener("click", () => {
      term = b.dataset.term;
      document.querySelectorAll("#s-hess41 [data-term]").forEach((x) => x.classList.toggle("on", x === b));
      draw();
    }));
    draw();
    window.Deck.register("s-hess41", {
      enter() {
        term = "both"; sel = [0, 1];
        document.querySelectorAll("#s-hess41 [data-term]").forEach((x) => x.classList.toggle("on", x.dataset.term === "both"));
        draw();
      },
    });
  })();

  /* ======================================================================
     Co-usage heatmap (accumulating tokens)
     ====================================================================== */
  (function cousage() {
    const host = document.getElementById("fig-cousage");
    if (!host) return;
    const { K, comm, shuffled, token, C } = CoUsage;
    const s = svg(host, 700, 620);
    const OX = 120, OY = 50, cs = 520 / K;
    const status = el("text", { x: OX, y: 32, class: "lbl-s", text: "" }, s);
    const ordLbl = el("text", { x: 20, y: 600, class: "lbl-s", text: "" }, s);
    const g = el("g", {}, s);
    const rects = [];
    for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) {
      const R = el("rect", { width: cs + .3, height: cs + .3, fill: "#fff" }, g);
      R.style.transition = "transform .9s cubic-bezier(.6,0,.2,1)";
      rects.push({ R, i, j });
    }
    // community strip on the left
    const strip = [];
    for (let i = 0; i < K; i++) {
      const R = el("rect", { x: OX - 22, width: 14, height: cs, fill: comm[i] === C ? "#1b2130" : palette[comm[i]] }, s);
      R.style.transition = "transform .9s cubic-bezier(.6,0,.2,1)";
      strip.push(R);
    }
    el("text", { x: OX - 30, y: OY + 260, "text-anchor": "end", class: "lbl-s", text: "community", transform: `rotate(-90 ${OX - 30} ${OY + 260})` }, s);
    // legend
    el("rect", { x: 420, y: 585, width: 14, height: 14, fill: "#1b2130" }, s);
    el("text", { x: 442, y: 598, class: "lbl-s", text: "hub prototypes" }, s);

    let mode = "weak", perm = false, G = null, n = 0, r = null;
    const NT = 1400;
    function position() {
      // order: community-sorted, or the fixed shuffled ids
      const pos = new Array(K);
      if (perm) {
        const ord = [...Array(K).keys()].sort((a, b) => comm[a] - comm[b] || a - b);
        ord.forEach((p, idx) => { pos[p] = idx; });
      } else shuffled.forEach((p, idx) => { pos[p] = idx; });
      rects.forEach((c) => { c.R.style.transform = `translate(${OX + pos[c.j] * cs}px, ${OY + pos[c.i] * cs}px)`; });
      strip.forEach((R, i) => { R.style.transform = `translate(0px, ${OY + pos[i] * cs}px)`; });
      ordLbl.textContent = perm ? "ordered by community" : "arbitrary prototype order";
    }
    function paint() {
      let mx = 0;
      for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) if (i !== j) mx = Math.max(mx, G[i][j]);
      const lm = Math.log1p(mx || 1);
      rects.forEach((c) => {
        const v = c.i === c.j ? 0 : Math.log1p(G[c.i][c.j]) / lm;
        c.R.setAttribute("fill", heat(v, TEAL));
      });
      status.textContent = `tokens processed: ${n}   ·   k = ${CoUsage.k} active prototypes per token`;
    }
    const anim = loop(() => {
      const batch = 28;
      for (let b = 0; b < batch && n < NT; b++, n++) {
        const act = token(r, mode);
        act.forEach(([i, a]) => act.forEach(([j, bb]) => { G[i][j] += a * bb; }));
      }
      paint();
      return n < NT;
    });
    function replay() {
      anim.stop();
      G = Array.from({ length: K }, () => new Float64Array(K));
      n = 0; r = rng(mode === "weak" ? 4 : 8);
      anim.start();
    }
    document.querySelectorAll("#s-cousage [data-cu]").forEach((b) => b.addEventListener("click", () => {
      mode = b.dataset.cu;
      document.querySelectorAll("#s-cousage [data-cu]").forEach((x) => x.classList.toggle("on", x === b));
      replay();
    }));
    const pb = document.getElementById("cu-perm");
    pb.addEventListener("click", () => { perm = !perm; pb.classList.toggle("on", perm); position(); });
    document.getElementById("cu-replay").addEventListener("click", replay);
    G = Array.from({ length: K }, () => new Float64Array(K));
    position(); paint();
    window.Deck.register("s-cousage", {
      enter() {
        mode = "weak"; perm = false; pb.classList.remove("on");
        document.querySelectorAll("#s-cousage [data-cu]").forEach((x) => x.classList.toggle("on", x.dataset.cu === "weak"));
        position(); replay();
      },
      leave() { anim.stop(); },
    });
  })();

  /* ======================================================================
     Cached scoring diagram
     ====================================================================== */
  (function cache() {
    const host = document.getElementById("fig-cache");
    if (!host) return;
    const s = svg(host, 800, 560);
    const K = 16;
    const r = rng(31);
    // query side
    const gQ = el("g", {}, s);
    el("rect", { x: 20, y: 30, width: 200, height: 60, rx: 12, fill: "#fff", stroke: "#1b2130", "stroke-width": 2 }, gQ);
    el("text", { x: 120, y: 68, "text-anchor": "middle", style: "font-size:22px;font-weight:700", text: "query q" }, gQ);
    el("text", { x: 250, y: 68, class: "lbl-s", text: "1 forward + backward → ∇_P L_q" }, gQ);

    const gU = el("g", {}, s);
    el("text", { x: 20, y: 140, class: "lbl", text: "u_q = H⁻¹ ∇_P L_q   (d × K, computed once)" }, gU);
    const colX = (i) => 40 + i * 45;
    const uq = [];
    for (let i = 0; i < K; i++) {
      const v = Math.abs(gauss(r)) * .6 + .1;
      for (let a = 0; a < 5; a++) {
        el("rect", { x: colX(i), y: 160 + a * 16, width: 38, height: 14, rx: 2, fill: heat(Math.min(1, v * (.6 + r() * .6)), TEAL) }, gU);
      }
      uq.push(el("text", { x: colX(i) + 19, y: 262, "text-anchor": "middle", class: "lbl-s mono", style: "font-size:14px", text: String(i + 1) }, gU));
    }
    // records
    const gRec = el("g", {}, s);
    el("text", { x: 20, y: 330, class: "lbl", text: "sparse training records (cached once, offline)" }, gRec);
    const recs = [
      { ids: [2, 5, 9, 12], y: "bit" }, { ids: [1, 5, 6, 14], y: "help" }, { ids: [3, 9, 10, 16], y: "love" },
    ];
    const gLinks = el("g", {}, s);
    recs.forEach((rc, ri) => {
      const y = 360 + ri * 62;
      el("rect", { x: 20, y, width: 760, height: 50, rx: 10, fill: "#fff", stroke: palette[ri], "stroke-width": 2 }, gRec);
      el("text", { x: 36, y: y + 32, class: "mono", style: `font-size:19px;font-weight:700;fill:${palette[ri]}`, text: `s${ri + 1}` }, gRec);
      el("text", { x: 90, y: y + 32, class: "mono", style: "font-size:19px;fill:#4a5263",
        text: `ids {${rc.ids.join(", ")}}  a = (${rc.ids.map(() => (.2 + r() * .7).toFixed(2)).join(", ")})  y = "${rc.y}"` }, gRec);
      // which columns of u_q this record reads
      el("text", { x: 778, y: 279 + ri * 12, "text-anchor": "end", class: "lbl-s mono", style: `font-size:12px;fill:${palette[ri]}`, text: `s${ri + 1}` }, gLinks);
      rc.ids.forEach((id) => {
        el("rect", { x: colX(id - 1) - 2, y: 156, width: 42, height: 88, rx: 4, fill: "none", stroke: palette[ri], "stroke-width": 2.5, opacity: .8 }, gLinks);
        el("circle", { cx: colX(id - 1) + 19 + (ri - 1) * 9, cy: 284, r: 4.5, fill: palette[ri] }, gLinks);
      });
    });
    el("text", { x: 20, y: 552, class: "lbl-s", text: "score(s → q) touches only the k columns of u_q that s activated  →  O(N·k)" }, gRec);
    function frag(n) {
      gU.setAttribute("opacity", n >= 1 ? 1 : .12);
      gLinks.setAttribute("opacity", n >= 2 ? 1 : 0);
      gRec.setAttribute("opacity", n >= 2 ? 1 : .12);
    }
    [gU, gLinks, gRec].forEach((g) => { g.style.transition = "opacity .4s"; });
    frag(0);
    window.Deck.register("s-cache", { frag });
  })();
})();
