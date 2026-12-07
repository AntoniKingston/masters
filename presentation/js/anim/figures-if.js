/* Influence-function figure: upweighting a point in a 1-D loss bowl */
(function () {
  "use strict";
  const { el, svg } = window.U;

  const host = document.getElementById("fig-bowl");
  if (!host) return;
  const W = 800, H = 520;
  const s = svg(host, W, H);
  const PX = { l: 60, r: 770, t: 40, b: 430 };
  const XR = [-2.5, 3.5], YR = [0, 7];
  const X = (x) => PX.l + (x - XR[0]) / (XR[1] - XR[0]) * (PX.r - PX.l);
  const Y = (y) => PX.b - (y - YR[0]) / (YR[1] - YR[0]) * (PX.b - PX.t);

  // empirical risk R (quadratic around 0, curvature h) and the upweighted point's loss L
  const sp = (u) => Math.log1p(Math.exp(u));
  const sig = (u) => 1 / (1 + Math.exp(-u));
  const L = (x) => 2 * sp(-1.6 * (x - 1.2));
  const dL = (x) => -3.2 * sig(-1.6 * (x - 1.2));
  const d2L = (x) => 5.12 * sig(-1.6 * (x - 1.2)) * (1 - sig(-1.6 * (x - 1.2)));
  let h = 1, eps = .5;
  const R = (x) => .5 * h * x * x + .6;

  // axes
  el("line", { x1: PX.l, y1: PX.b, x2: PX.r, y2: PX.b, stroke: "#8a90a0" }, s);
  el("text", { x: PX.r, y: PX.b + 30, "text-anchor": "end", class: "lbl-s", text: "parameter θ" }, s);
  el("text", { x: PX.l, y: 26, class: "lbl-s", text: "training loss" }, s);

  const defs = el("defs", {}, s);
  const cp = el("clipPath", { id: "bowl-clip" }, defs);
  el("rect", { x: PX.l, y: PX.t, width: PX.r - PX.l, height: PX.b - PX.t }, cp);
  const pathR = el("path", { fill: "none", stroke: "#b9bcc4", "stroke-width": 3, "stroke-dasharray": "8 6", "clip-path": "url(#bowl-clip)" }, s);
  const pathT = el("path", { fill: "none", stroke: "#7a4bb0", "stroke-width": 5, "clip-path": "url(#bowl-clip)" }, s);
  const m0 = el("circle", { r: 9, fill: "#8a90a0" }, s);
  const vIF = el("line", { stroke: "#e39a2d", "stroke-width": 3, "stroke-dasharray": "7 6" }, s);
  const mIF = el("path", { fill: "#e39a2d" }, s);
  const m1 = el("circle", { r: 10, fill: "#7a4bb0", stroke: "white", "stroke-width": 3 }, s);
  const shift = el("line", { stroke: "#7a4bb0", "stroke-width": 3 }, s);

  // legend
  const lg = [["#b9bcc4", "R(θ): original risk", "8 6"], ["#7a4bb0", "R(θ) + ε·L(z, θ)", ""], ["#e39a2d", "IF prediction  θ̂ − ε H⁻¹∇L(z)", "7 6"]];
  lg.forEach((l, i) => {
    el("line", { x1: 70, y1: 462 + i * 24, x2: 105, y2: 462 + i * 24, stroke: l[0], "stroke-width": 4, "stroke-dasharray": l[2] }, s);
    el("text", { x: 115, y: 468 + i * 24, class: "lbl-s", text: l[1] }, s);
  });
  const info = el("text", { x: 770, y: 490, "text-anchor": "end", class: "lbl-s mono", text: "" }, s);
  const info2 = el("text", { x: 770, y: 514, "text-anchor": "end", class: "lbl-s mono", text: "" }, s);

  function path(f) {
    let d = "";
    for (let i = 0; i <= 200; i++) {
      const x = XR[0] + (XR[1] - XR[0]) * i / 200;
      const y = Math.min(YR[1] + 2, f(x));
      d += (i ? "L" : "M") + X(x).toFixed(1) + "," + Y(y).toFixed(1);
    }
    return d;
  }
  function exactMin() {
    let x = 0;
    for (let i = 0; i < 50; i++) {
      const g = h * x + eps * dL(x), H2 = h + eps * d2L(x);
      x -= g / H2;
    }
    return x;
  }
  function update() {
    const T = (x) => R(x) + eps * L(x);
    pathR.setAttribute("d", path(R));
    pathT.setAttribute("d", path(T));
    m0.setAttribute("cx", X(0)); m0.setAttribute("cy", Y(R(0)));
    const xe = exactMin();
    const xi = -eps * dL(0) / h;            // θ̂ − ε H⁻¹ ∇L(z, θ̂) with θ̂ = 0
    m1.setAttribute("cx", X(xe)); m1.setAttribute("cy", Y(T(xe)));
    shift.setAttribute("x1", X(0)); shift.setAttribute("x2", X(xe));
    shift.setAttribute("y1", PX.b - 14); shift.setAttribute("y2", PX.b - 14);
    const xiC = Math.min(XR[1], xi);
    vIF.setAttribute("x1", X(xiC)); vIF.setAttribute("x2", X(xiC));
    vIF.setAttribute("y1", PX.t); vIF.setAttribute("y2", PX.b);
    mIF.setAttribute("d", `M${X(xiC)},${PX.b} l-9,16 l18,0 z`);
    info.textContent = `true shift Δθ = ${xe.toFixed(2)}`;
    info2.textContent = `IF (linear) shift = ${xi.toFixed(2)}`;
    document.getElementById("bowl-eps-val").textContent = eps.toFixed(2);
    document.getElementById("bowl-h-val").textContent = h.toFixed(2);
  }
  const se = document.getElementById("bowl-eps"), sh = document.getElementById("bowl-h");
  se.addEventListener("input", () => { eps = +se.value / 100 * 1.5; update(); });
  sh.addEventListener("input", () => { h = .3 + +sh.value / 100 * 2.7; update(); });
  function reset() { se.value = 35; sh.value = 40; eps = .35 * 1.5; h = .3 + .4 * 2.7; update(); }
  reset();
  window.Deck.register("s-if", { enter: reset });
})();
