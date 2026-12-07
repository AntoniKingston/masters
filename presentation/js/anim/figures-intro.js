/* Title art, "what TDA is not" toggle, prototype-network demo */
(function () {
  "use strict";
  const { el, svg, rng, gauss, palette, loop, clamp } = window.U;

  function svgPoint(s, evt) {
    const pt = s.createSVGPoint();
    pt.x = evt.clientX; pt.y = evt.clientY;
    return pt.matrixTransform(s.getScreenCTM().inverse());
  }

  /* ---------------------------------------------------------------- title */
  (function titleArt() {
    const host = document.getElementById("title-art");
    if (!host) return;
    const s = svg(host, 520, 520);
    const r = rng(7);
    const centers = [[150, 150], [370, 140], [260, 330], [120, 400], [400, 390]];
    centers.forEach((c, ci) => {
      for (let i = 0; i < 40; i++) {
        el("circle", { cx: c[0] + gauss(r) * 34, cy: c[1] + gauss(r) * 34, r: 4, fill: palette[ci], opacity: .35 }, s);
      }
    });
    // co-usage edges between prototypes
    [[0, 2], [1, 2], [2, 3], [2, 4], [0, 1]].forEach(([a, b]) => {
      el("line", { x1: centers[a][0], y1: centers[a][1], x2: centers[b][0], y2: centers[b][1],
        stroke: "#9aa0ad", "stroke-width": 2, "stroke-dasharray": "6 8", opacity: .7 }, s);
    });
    centers.forEach((c, ci) => {
      el("circle", { cx: c[0], cy: c[1], r: 15, fill: "white", stroke: palette[ci], "stroke-width": 5 }, s);
    });
  })();

  /* ------------------------------------------------------- TDA vs saliency */
  (function tdaToggle() {
    const prompt = document.getElementById("tda-prompt");
    const docsHost = document.getElementById("tda-docs");
    if (!prompt) return;
    const toks = [["Timmy", .1], ["learned", .05], ["that", 0], ["even", .15], ["if", .1], ["something", .2],
      ["breaks", .55], [",", 0], ["it", .05], ["can", .1], ["be", .05], ["fixed", .9], ["with", .35],
      ["a", .6], ["little", 1]];
    prompt.innerHTML = toks.map((t) => `<span class="tok" data-w="${t[1]}">${t[0]}</span>`).join(" ") +
      ` <span class="tok" style="border:2px dashed var(--c-tda);font-weight:700">bit</span>`;
    const docs = [
      ["“…we just need a little bit of effort, and anything can grow.”", "+0.41"],
      ["“Sometimes we need a little help to be brave…”", "+0.27"],
      ["“Things get better with a little patience.”", "+0.19"],
      ["“The dog ran to the park and played with a ball.”", "−0.02"],
    ];
    docsHost.innerHTML = `<div class="tiny">training documents</div>` +
      docs.map((d) => `<div class="doc"><span class="score">${d[1]}</span>${d[0]}</div>`).join("");

    function set(mode) {
      document.querySelectorAll("#fig-tda-toggle .btn").forEach((b) => b.classList.toggle("on", b.dataset.mode === mode));
      prompt.querySelectorAll(".tok[data-w]").forEach((t) => {
        const w = +t.dataset.w;
        t.style.background = mode === "input" ? `rgba(194,86,47,${w * .55})` : "transparent";
      });
      docsHost.querySelectorAll(".doc").forEach((d, i) => {
        d.classList.toggle("hot", mode === "data" && i < 3);
        d.classList.toggle("cold", mode === "input" || i === 3);
        d.querySelector(".score").style.visibility = mode === "data" ? "visible" : "hidden";
      });
    }
    document.querySelectorAll("#fig-tda-toggle .btn").forEach((b) => b.addEventListener("click", () => set(b.dataset.mode)));
    window.Deck.register("s-tda-isnt", { enter: () => set("input") });
  })();

  /* ---------------------------------------------------- prototype network */
  (function protonet() {
    const host = document.getElementById("fig-protonet");
    if (!host) return;
    const W = 800, H = 600;
    const s = svg(host, W, H);
    const r = rng(11);
    const classes = [
      { name: "class A", col: palette[0], protos: [[130, 150], [230, 250]] },
      { name: "class B", col: palette[1], protos: [[390, 130], [430, 300]] },
      { name: "class C", col: palette[2], protos: [[170, 450], [380, 470]] },
    ];
    el("text", { x: 20, y: 34, class: "lbl-s", text: "latent space  z = f(x)" }, s);
    el("line", { x1: 540, y1: 20, x2: 540, y2: 580, stroke: "#e2ded4" }, s);

    // data clouds
    classes.forEach((c) => c.protos.forEach((p) => {
      for (let i = 0; i < 26; i++) {
        el("circle", { cx: p[0] + gauss(r) * 30, cy: p[1] + gauss(r) * 30, r: 4.5, fill: c.col, opacity: .28 }, s);
      }
    }));
    const linkG = el("g", {}, s);
    const protoEls = [];
    classes.forEach((c, ci) => c.protos.forEach((p) => {
      const g = el("g", {}, s);
      el("rect", { x: p[0] - 14, y: p[1] - 14, width: 28, height: 28, rx: 6, fill: "white", stroke: c.col, "stroke-width": 4 }, g);
      protoEls.push({ p, ci, line: el("line", { stroke: c.col, "stroke-linecap": "round" }, linkG) });
    }));

    // readout bars
    el("text", { x: 560, y: 60, class: "lbl", text: "class score" }, s);
    el("text", { x: 560, y: 84, class: "lbl-s", text: "= Σ M·sim(z, pᵢ)" }, s);
    const bars = classes.map((c, ci) => {
      const y = 140 + ci * 130;
      el("text", { x: 560, y: y - 12, class: "lbl", text: c.name, fill: c.col }, s);
      el("rect", { x: 560, y, width: 210, height: 34, rx: 6, fill: "#f1eee7" }, s);
      const bar = el("rect", { x: 560, y, width: 0, height: 34, rx: 6, fill: c.col }, s);
      const val = el("text", { x: 560, y: y + 64, class: "lbl-s mono", text: "" }, s);
      return { bar, val };
    });

    const test = el("g", { style: "cursor:grab" }, s);
    el("circle", { r: 16, fill: "#1b2130" }, test);
    el("text", { y: 6, "text-anchor": "middle", style: "font-size:15px;fill:white;font-weight:700", text: "x" }, test);
    let pos = [300, 300];

    function update() {
      test.setAttribute("transform", `translate(${pos[0]},${pos[1]})`);
      const score = [0, 0, 0];
      protoEls.forEach((pe) => {
        const d2 = (pe.p[0] - pos[0]) ** 2 + (pe.p[1] - pos[1]) ** 2;
        const sim = Math.exp(-d2 / (2 * 110 * 110));
        score[pe.ci] += sim;
        pe.line.setAttribute("x1", pos[0]); pe.line.setAttribute("y1", pos[1]);
        pe.line.setAttribute("x2", pe.p[0]); pe.line.setAttribute("y2", pe.p[1]);
        pe.line.setAttribute("stroke-width", 1 + sim * 9);
        pe.line.setAttribute("opacity", .15 + sim * .8);
      });
      const best = score.indexOf(Math.max(...score));
      bars.forEach((b, i) => {
        b.bar.setAttribute("width", clamp(score[i] / 2, 0, 1) * 210);
        b.bar.setAttribute("opacity", i === best ? 1 : .45);
        b.val.textContent = score[i].toFixed(2) + (i === best ? "  ← prediction" : "");
      });
    }

    let drag = false;
    test.addEventListener("pointerdown", (e) => { drag = true; anim.stop(); test.setPointerCapture(e.pointerId); });
    test.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const p = svgPoint(s, e);
      pos = [clamp(p.x, 20, 520), clamp(p.y, 40, 580)];
      update();
    });
    test.addEventListener("pointerup", () => { drag = false; });

    const anim = loop((t) => {
      pos = [280 + 170 * Math.cos(t * .7), 300 + 170 * Math.sin(t * .7 * 1.3)];
      update();
      return t < 9;
    });
    document.getElementById("protonet-play").addEventListener("click", () => { anim.stop(); anim.start(); });
    update();
    window.Deck.register("s-protonet", {
      enter() { pos = [300, 300]; update(); },
      leave() { anim.stop(); },
    });
  })();
})();
