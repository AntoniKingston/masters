/* ==========================================================================
   Minimal slide deck engine
   - arrows / space / PgUp / PgDn: step fragments, then slides
   - Home / End: first / last slide
   - F: fullscreen, N: speaker notes overlay
   - URL hash #n keeps position across reloads
   - Deck.register(id, {enter, leave, frag}) lets figures hook into slides
   ========================================================================== */
(function () {
  "use strict";

  const stage = document.getElementById("stage");
  const slides = Array.from(stage.querySelectorAll(".slide"));
  const progress = document.getElementById("progress");
  const footerSec = document.querySelector("#footer .sec");
  const footerNum = document.querySelector("#footer .num");
  const notesBox = document.getElementById("notes");

  const hooks = {};          // slide id -> {enter, leave, frag}
  let cur = -1;
  let fragIdx = 0;            // number of fragments currently shown on current slide

  const sectionNames = {
    tda: "1 · Training Data Attribution",
    proto: "2 · Prototype models & PRISM",
    if: "3 · Influence functions",
    hess: "4 · PRISM's Hessian",
    exp: "5 · Experiments",
    plan: "6 · Plan",
    toc: "Contents",
  };

  /* ---------- scaling ---------- */
  function fit() {
    const s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    stage.style.transform = `scale(${s})`;
  }
  window.addEventListener("resize", fit);
  fit();

  /* ---------- fragments ---------- */
  // Fragments without data-step get (previous step + 1) in DOM order;
  // fragments sharing a step appear together.
  function fragGroups(slide) {
    const byStep = new Map();
    let last = 0;
    slide.querySelectorAll(".frag").forEach((f) => {
      const s = f.dataset.step !== undefined ? +f.dataset.step : last + 1;
      last = s;
      if (!byStep.has(s)) byStep.set(s, []);
      byStep.get(s).push(f);
    });
    return Array.from(byStep.keys()).sort((a, b) => a - b).map((k) => ({ key: k, items: byStep.get(k) }));
  }
  function setFrags(slide, n) {
    const groups = fragGroups(slide);
    groups.forEach((g, i) => g.items.forEach((f) => {
      f.classList.toggle("shown", i < n);
      f.classList.toggle("past", i < n - 1);
    }));
    fragIdx = n;
    const h = hooks[slide.id];
    if (h && h.frag) h.frag(n, slide);
  }

  /* ---------- navigation ---------- */
  function go(i, fragState) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    if (i !== cur) {
      if (cur >= 0) {
        const prev = slides[cur];
        prev.classList.remove("active");
        const h = hooks[prev.id];
        if (h && h.leave) try { h.leave(prev); } catch (e) { console.error(e); }
      }
      cur = i;
      const s = slides[cur];
      s.classList.add("active");
      const h = hooks[s.id];
      if (h && h.enter) try { h.enter(s); } catch (e) { console.error(e); }
    }
    const total = fragGroups(slides[cur]).length;
    setFrags(slides[cur], fragState === "all" ? total : (fragState || 0));
    updateChrome();
    history.replaceState(null, "", "#" + (cur + 1));
  }

  function next() {
    const total = fragGroups(slides[cur]).length;
    if (fragIdx < total) setFrags(slides[cur], fragIdx + 1);
    else if (cur < slides.length - 1) go(cur + 1, 0);
  }
  function prev() {
    if (fragIdx > 0) setFrags(slides[cur], fragIdx - 1);
    else if (cur > 0) go(cur - 1, "all");
  }

  function updateChrome() {
    const s = slides[cur];
    const sec = s.dataset.section;
    const accent = getComputedStyle(s).getPropertyValue("--accent").trim();
    progress.style.width = ((cur + 1) / slides.length * 100) + "%";
    progress.style.background = accent || "#333";
    stage.style.setProperty("--accent", accent);
    footerSec.textContent = sectionNames[sec] || "";
    footerNum.textContent = cur === 0 ? "" : `${cur + 1} / ${slides.length}`;
    document.getElementById("footer").style.visibility = cur === 0 ? "hidden" : "visible";
    renderNotes();
  }

  function renderNotes() {
    const n = slides[cur].querySelector("aside.notes");
    notesBox.innerHTML = `<div class="meta">Slide ${cur + 1}/${slides.length} — notes (N to hide)</div>` +
      (n ? n.innerHTML : "<em>No notes.</em>");
  }

  /* ---------- input ---------- */
  window.addEventListener("keydown", (e) => {
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "SELECT")) {
      if (e.key !== "PageDown" && e.key !== "PageUp" && e.key !== "Escape") return;
    }
    switch (e.key) {
      case "ArrowRight": case "ArrowDown": case " ": case "PageDown": case "Enter":
        e.preventDefault(); next(); break;
      case "ArrowLeft": case "ArrowUp": case "PageUp": case "Backspace":
        e.preventDefault(); prev(); break;
      case "Home": e.preventDefault(); go(0, 0); break;
      case "End": e.preventDefault(); go(slides.length - 1, "all"); break;
      case "f": case "F":
        if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
        else document.exitFullscreen?.();
        break;
      case "n": case "N": notesBox.classList.toggle("on"); break;
      case "Escape": if (document.activeElement) document.activeElement.blur(); break;
    }
  });
  // sliders / buttons should not keep keyboard focus (so arrows keep navigating)
  stage.addEventListener("pointerup", (e) => {
    const t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "BUTTON")) setTimeout(() => t.blur(), 0);
  });

  /* ---------- public API ---------- */
  window.Deck = {
    register(id, h) { hooks[id] = h; if (slides[cur] && slides[cur].id === id && h.enter) h.enter(slides[cur]); },
    go, next, prev,
    get index() { return cur; },
  };

  /* ---------- boot ---------- */
  function boot() {
    const fromHash = parseInt((location.hash || "").slice(1), 10);
    // "?all" reveals every fragment (handy for previews / printing)
    const all = /[?&]all\b/.test(location.search);
    if (all) document.body.classList.add("static");
    go(isNaN(fromHash) ? 0 : fromHash - 1, all ? "all" : 0);
    // preview helpers: ?set=id:value (range inputs), ?click=css-selector;css-selector
    const q = new URLSearchParams(location.search);
    (q.get("set") || "").split(",").filter(Boolean).forEach((kv) => {
      const [id, v] = kv.split(":");
      const inp = document.getElementById(id);
      if (inp) { inp.value = v; inp.dispatchEvent(new Event("input")); }
    });
    (q.get("click") || "").split(";").filter(Boolean).forEach((sel) => {
      const e = stage.querySelector(sel);
      if (e) e.click();
    });
  }
  window.addEventListener("load", boot);
})();
