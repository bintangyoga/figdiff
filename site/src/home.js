import { compareFigcraft, formatSummary } from "/lib/browser.js";
import { renderRows, toRows } from "/report-rows.js";
import { initLang, refresh, retext, toEn } from "/i18n.js";
import { readInput, routeUrl } from "/gh-route.js";

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = el("textarea");
    ta.value = text;
    ta.style.cssText = "position:fixed;opacity:0";
    document.body.append(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      /* ignored */
    }
    ta.remove();
    return ok;
  }
}

function flash(button, label = "Copied") {
  const before = toEn(button.textContent);
  retext(button, label);
  setTimeout(() => retext(button, before), 1600);
}

/* ---------- Hero game ---------- */
function initGame() {
  const root = $("#game");
  if (!root) return;
  const found = new Set();
  let revealed = false;
  const hints = ["Look closely at the bottom half.", "One down. Two to go.", "Nearly there. One is something that disappeared.", ""];
  const lines = [
    ["~", "Find your next summit → Find your next trail", "on screen", true],
    ["~", "layer renamed: Find your next trail", "hidden", false],
    ["~", "Get started fill #0E7C66 → #ED731A", "on screen", true],
    ["−", "I already have an account", "on screen", true],
    ["~", "Maya → Alex in “4 All set”", "other screen", false],
    ["~", "layer renamed: You’re all set, Alex", "hidden", false],
  ];
  const list = $("#result-list");
  for (const [sign, text, tag, visible] of lines) {
    const li = el("li");
    li.append(
      el("span", sign === "−" ? "sign minus" : "sign", sign),
      el("span", "txt", text),
      el("span", visible ? "pill" : "pill hidden", tag),
    );
    list.append(li);
  }

  function render() {
    const n = found.size;
    const done = revealed || n === 3;
    for (const ring of $$("[data-ring]", root)) ring.hidden = !(done || found.has(ring.dataset.ring));
    $("#count").textContent = String(n);
    $$(".slots i", root).forEach((s, i) => s.classList.toggle("on", i < n));
    $("#hint").textContent = hints[n];
    $("#game-play").hidden = done;
    $("#game-done").hidden = !done;
    $("#result-eyebrow").textContent = n === 3 ? "All 3. Sharp eyes." : `You found ${n} of 3`;
    refresh(root);
  }
  const slots = $(".slots", root);
  slots.replaceChildren(el("i"), el("i"), el("i"));

  for (const spot of $$(".spot", root)) {
    spot.addEventListener("click", () => {
      if (revealed) return;
      found.add(spot.dataset.spot);
      render();
    });
  }
  $("#reveal").addEventListener("click", () => {
    revealed = true;
    render();
  });
  $("#replay").addEventListener("click", () => {
    revealed = false;
    found.clear();
    render();
  });
  render();
}

/* ---------- Try it: compare two files in the browser ---------- */
function initTry() {
  const app = $("#try-app");
  if (!app) return;
  const state = { before: null, after: null, result: null, filter: "all" };
  const names = { before: $("#name-before"), after: $("#name-after") };
  const SLOT_LABEL = { before: "before.figcraft", after: "after.figcraft" };

  function setError(message) {
    const box = $("#report-error");
    box.textContent = message ?? "";
    box.hidden = !message;
    refresh(box);
  }

  function setFile(slot, name, bytes) {
    state[slot] = { name, bytes };
    names[slot].textContent = name;
    names[slot].classList.remove("empty");
    run();
  }

  async function readFile(slot, file) {
    setError("");
    try {
      setFile(slot, file.name, new Uint8Array(await file.arrayBuffer()));
    } catch {
      setError(`Could not read ${file.name}.`);
    }
  }

  function run() {
    if (!state.before || !state.after) return;
    setError("");
    try {
      state.result = compareFigcraft(state.before.bytes, state.after.bytes, {
        beforeName: state.before.name || SLOT_LABEL.before,
        afterName: state.after.name || SLOT_LABEL.after,
        tolerance: Number($("#tolerance").value) || 0,
      });
      state.filter = "all";
      show();
    } catch (err) {
      state.result = null;
      $("#report-body").hidden = true;
      $("#report-empty").hidden = false;
      setError(err instanceof Error ? err.message : "Could not compare these files.");
    }
  }

  const FILTERS = [
    ["all", "All"],
    ["changed", "Changed"],
    ["added", "Added"],
    ["removed", "Removed"],
    ["moved", "Moved"],
    ["tokens", "Variables"],
  ];

  function show() {
    const { result } = state;
    $("#report-empty").hidden = true;
    $("#report-body").hidden = false;
    $("#report-title").textContent =
      result.summary.changes + (result.summary.tokenChanges ?? 0) === 0
        ? "No changes"
        : formatSummary(result.summary).replace(/ \(.*\)$/, "");
    $("#report-sub").textContent =
      result.summary.changes === 0 && !result.summary.tokenChanges
        ? "These two files describe the same design."
        : formatSummary(result.summary)
            .replace(/^.*?\(/, "")
            .replace(/\)$/, "");
    const rows = toRows(result);
    const counts = { all: rows.length };
    for (const r of rows) counts[r.kind] = (counts[r.kind] ?? 0) + 1;

    const bar = $("#filters");
    bar.replaceChildren();
    for (const [key, text] of FILTERS) {
      const n = counts[key] ?? 0;
      const b = el("button", "chip");
      b.type = "button";
      b.setAttribute("aria-pressed", String(state.filter === key));
      b.disabled = key !== "all" && n === 0;
      b.append(`${text} `, el("span", "n", String(n)));
      b.addEventListener("click", () => {
        state.filter = key;
        show();
      });
      bar.append(b);
    }

    const box = $("#report-rows");
    box.replaceChildren();
    const visible = rows.filter((r) => state.filter === "all" || r.kind === state.filter);
    if (visible.length === 0) {
      box.append(el("p", "report-empty", rows.length === 0 ? "Nothing changed." : "Nothing in this filter."));
      refresh($("#report"));
      return;
    }
    renderRows(box, visible);
    refresh($("#report"));
  }

  for (const slot of ["before", "after"]) {
    $(`#file-${slot}`).addEventListener("change", (e) => {
      const f = e.target.files?.[0];
      if (f) readFile(slot, f);
      e.target.value = "";
    });
  }
  $("#tolerance").addEventListener("change", run);

  const zone = $("#dropzone");
  zone.addEventListener("dragover", (e) => {
    e.preventDefault();
    zone.classList.add("over");
  });
  zone.addEventListener("dragleave", () => zone.classList.remove("over"));
  zone.addEventListener("drop", (e) => {
    e.preventDefault();
    zone.classList.remove("over");
    const files = [...(e.dataTransfer?.files ?? [])];
    // A link dropped here instead of files opens on the GitHub page.
    if (files.length === 0) {
      const text = droppedLink(e.dataTransfer);
      if (text) openGitHubLink(text);
      return;
    }
    if (files.length >= 2) {
      readFile("before", files[0]).then(() => readFile("after", files[1]));
    } else if (files.length === 1) {
      readFile(state.before && !state.after ? "after" : "before", files[0]);
    }
  });

  $("#use-sample").addEventListener("click", async () => {
    setError("");
    try {
      const [a, b] = await Promise.all(
        ["before", "after"].map(async (s) => {
          const res = await fetch(`/samples/ridgeline-${s}.figcraft`);
          if (!res.ok) throw new Error("sample missing");
          return new Uint8Array(await res.arrayBuffer());
        }),
      );
      state.before = { name: "ridgeline-before.figcraft", bytes: a };
      names.before.textContent = state.before.name;
      names.before.classList.remove("empty");
      setFile("after", "ridgeline-after.figcraft", b);
    } catch {
      setError("Could not load the sample. Check your connection and try again.");
    }
  });

  for (const [id, field] of [
    ["#copy-md", "markdown"],
    ["#copy-json", "json"],
  ]) {
    const btn = $(id);
    btn.addEventListener("click", async () => {
      if (state.result && (await copyText(state.result[field]))) flash(btn);
    });
  }
  $("#save-html").addEventListener("click", () => {
    if (!state.result) return;
    const url = URL.createObjectURL(new Blob([state.result.html], { type: "text/html" }));
    const a = el("a");
    a.href = url;
    a.download = "figdiff-report.html";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  for (const n of Object.values(names)) n.classList.add("empty");

  // The URL fragment #sample loads the sample straight away (used by links and tests).
  if (location.hash === "#try-sample") $("#use-sample").click();
}

/* ---------- Visual diff ---------- */
function initVisual() {
  const swipe = $("#swipe");
  if (!swipe) return;
  const range = $("#swipe-range");
  const set = (v) => {
    swipe.style.setProperty("--pos", `${v}%`);
    range.value = String(v);
  };
  range.addEventListener("input", () => set(Number(range.value)));
  let dragging = false;
  const move = (e) => {
    const r = swipe.getBoundingClientRect();
    set(Math.round(Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100))));
  };
  swipe.addEventListener("pointerdown", (e) => {
    dragging = true;
    swipe.setPointerCapture(e.pointerId);
    move(e);
  });
  swipe.addEventListener("pointermove", (e) => {
    if (dragging) move(e);
  });
  swipe.addEventListener("pointerup", () => {
    dragging = false;
  });
  swipe.addEventListener("pointercancel", () => {
    dragging = false;
  });
  swipe.style.touchAction = "pan-y";

  const tabs = $$(".seg [role=tab]");
  for (const tab of tabs) {
    tab.addEventListener("click", () => {
      for (const t of tabs) t.setAttribute("aria-selected", String(t === tab));
      for (const v of $$(".vd")) v.hidden = v.dataset.view !== tab.dataset.mode;
    });
  }
}

/* ---------- Misc ---------- */
function initMisc() {
  const toggle = $("#pr-toggle");
  if (toggle) {
    toggle.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") !== "true";
      toggle.setAttribute("aria-expanded", String(open));
      $("#pr-pre").hidden = !open;
    });
  }
  for (const b of $$("[data-copy-target]")) {
    b.addEventListener("click", async () => {
      if (await copyText($(`#${b.dataset.copyTarget}`).textContent)) flash(b);
    });
  }
  const cmd = $("#cmd-copy");
  if (cmd)
    cmd.addEventListener("click", async () => {
      if (await copyText("npx figdiff before.figcraft after.figcraft")) flash(cmd);
    });
}

/* ---------- Motion and the "why" slider ---------- */
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// The nav pill narrows once the page scrolls.
function initNav() {
  const nav = $(".nav");
  if (!nav) return;
  const update = () => nav.classList.toggle("scrolled", scrollY > 40);
  addEventListener("scroll", update, { passive: true });
  update();
}

// Screenshots in a thread (left) and the figdiff list (right), split by a line you drag.
function initCompareSlider() {
  const box = $("#ps");
  if (!box) return;
  const handle = $("#ps-handle");
  let pos = 42;
  const set = (v) => {
    pos = Math.max(4, Math.min(96, v));
    box.style.setProperty("--d", `${pos}%`);
  };
  const fromX = (x) => {
    const r = box.getBoundingClientRect();
    set(((x - r.left) / r.width) * 100);
  };
  set(pos);
  let dragging = false;
  handle.addEventListener("pointerdown", (e) => {
    dragging = true;
    handle.setPointerCapture(e.pointerId);
    handle.classList.add("dragging");
  });
  handle.addEventListener("pointermove", (e) => {
    if (dragging) fromX(e.clientX);
  });
  const stop = () => {
    dragging = false;
    handle.classList.remove("dragging");
  };
  handle.addEventListener("pointerup", stop);
  handle.addEventListener("pointercancel", stop);
  handle.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      set(pos + (e.key === "ArrowLeft" ? -4 : 4));
      e.preventDefault();
    }
  });
  box.addEventListener("click", (e) => {
    if (e.target.closest(".ps-handle") || getComputedStyle(handle).display === "none") return;
    fromX(e.clientX);
  });
}

const NS = "http://www.w3.org/2000/svg";
const cssVar = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

// Thin lines in the diff colours behind the hero and the closing section. They move only while on screen.
function initRibbons() {
  $$("[data-ribbon]").forEach((svg, n) => {
    const id = `ribbon-g${n}`;
    const [c1, c2, c3] = ["--c1", "--c2", "--c3"].map(cssVar);
    const defs = document.createElementNS(NS, "defs");
    const grad = document.createElementNS(NS, "linearGradient");
    for (const [k, v] of Object.entries({ id, x1: "0", y1: "0", x2: "1440", y2: "0", gradientUnits: "userSpaceOnUse" }))
      grad.setAttribute(k, v);
    for (const [offset, color, opacity] of [
      ["0", c1, "0"],
      [".2", c1, "1"],
      [".5", c2, "1"],
      [".8", c3, "1"],
      ["1", c3, "0"],
    ]) {
      const stop = document.createElementNS(NS, "stop");
      stop.setAttribute("offset", offset);
      stop.setAttribute("stop-color", color);
      stop.setAttribute("stop-opacity", opacity);
      grad.append(stop);
    }
    defs.append(grad);
    svg.append(defs);
    const paths = [];
    for (let i = 0; i < 16; i++) {
      const p = document.createElementNS(NS, "path");
      p.setAttribute("stroke", `url(#${id})`);
      p.setAttribute("fill", "none");
      p.setAttribute("stroke-width", "1");
      p.setAttribute("vector-effect", "non-scaling-stroke");
      p.setAttribute("opacity", (0.25 + 0.5 * Math.sin((Math.PI * i) / 15)).toFixed(2));
      svg.append(p);
      paths.push(p);
    }
    const draw = (t) => {
      const ph0 = (t / 12000) * Math.PI * 2;
      const breathe = 1 + 0.12 * Math.sin(ph0 * 0.5);
      for (let i = 0; i < 16; i++) {
        const ph = i * 0.38 + ph0;
        const amp = (60 + i * 6) * breathe;
        let d = "";
        for (let x = 0; x <= 1440; x += 24) {
          const tt = x / 1440;
          const env = Math.pow(Math.sin(Math.PI * tt), 1.4);
          const y = 260 + Math.sin(tt * Math.PI * 2.2 + ph) * amp * env + Math.sin(tt * Math.PI * 5 + ph * 1.7) * 18 * env;
          d += `${x ? "L" : "M"}${x} ${y.toFixed(1)}`;
        }
        paths[i].setAttribute("d", d);
      }
    };
    draw(0);
    if (reducedMotion() || !("IntersectionObserver" in window)) return;
    let visible = false;
    let raf = 0;
    const loop = (now) => {
      if (!visible) {
        raf = 0;
        return;
      }
      draw(now);
      raf = requestAnimationFrame(loop);
    };
    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(loop);
    }).observe(svg);
  });
}

// Rotating ellipses in the corner of the cream panel.
function initSpiro() {
  const svg = $("#spiro");
  if (!svg) return;
  const [c1, c2, c3] = ["--c1", "--c2", "--c3"].map(cssVar);
  const defs = document.createElementNS(NS, "defs");
  const grad = document.createElementNS(NS, "linearGradient");
  for (const [k, v] of Object.entries({ id: "spiro-g", x1: "0", y1: "0", x2: "520", y2: "520", gradientUnits: "userSpaceOnUse" }))
    grad.setAttribute(k, v);
  for (const [offset, color] of [
    ["0", c1],
    [".5", c2],
    ["1", c3],
  ]) {
    const stop = document.createElementNS(NS, "stop");
    stop.setAttribute("offset", offset);
    stop.setAttribute("stop-color", color);
    grad.append(stop);
  }
  defs.append(grad);
  svg.append(defs);
  for (let k = 0; k < 18; k++) {
    const e = document.createElementNS(NS, "ellipse");
    for (const [a, v] of Object.entries({
      cx: 260,
      cy: 260,
      rx: 230,
      ry: 96,
      fill: "none",
      stroke: "url(#spiro-g)",
      "stroke-width": 1,
      opacity: 0.55,
      transform: `rotate(${k * 10} 260 260)`,
    }))
      e.setAttribute(a, String(v));
    svg.append(e);
  }
}

// The chat on the phone plays itself: your message, Claude working, Claude's answer, your reply.
function initChat() {
  const chat = $("#chat");
  if (!chat || reducedMotion() || !("IntersectionObserver" in window)) return;
  const msgs = $$(".chat-msg", chat);
  const typing = $("#chat-typing");
  const state = $("#chat-state");
  chat.classList.add("anim");
  const show = (i) => msgs[i].classList.add("show");
  const busy = (on) => {
    typing.classList.toggle("show", on);
    retext(state, on ? "working…" : "cloud session");
    state.classList.toggle("on", on);
  };
  const steps = [
    [() => show(0), 1300],
    [() => busy(true), 1800],
    [
      () => {
        busy(false);
        show(1);
      },
      2400,
    ],
    [() => show(2), 4200],
    [() => msgs.forEach((m) => m.classList.remove("show")), 500],
  ];
  let i = 0;
  let timer = 0;
  let running = false;
  const step = () => {
    const [fn, wait] = steps[i];
    fn();
    i = (i + 1) % steps.length;
    timer = setTimeout(step, wait);
  };
  // Only while the phone is on screen.
  new IntersectionObserver((entries) => {
    const on = entries[0].isIntersecting;
    if (on && !running) {
      running = true;
      step();
    } else if (!on && running) {
      running = false;
      clearTimeout(timer);
    }
  }).observe(chat);
}

/** The link in a drop from another tab or the address bar, if there is one. */
function droppedLink(dt) {
  const text = dt?.getData("text/uri-list") || dt?.getData("text/plain") || "";
  return (
    text
      .split("\n")
      .find((l) => l.trim() && !l.startsWith("#"))
      ?.trim() ?? ""
  );
}

let openGitHubLink = () => {};

// "Or open a design on GitHub": a pasted or dropped GitHub link opens the /gh/ page for it.
function initGitHubLink() {
  const form = $("#gh-link");
  if (!form) return;
  const input = $("#gh-link-input");
  const err = $("#gh-link-error");
  const showError = (en) => {
    if (!en) {
      err.hidden = true;
      input.removeAttribute("aria-invalid");
      return;
    }
    retext(err, en);
    err.hidden = false;
    input.setAttribute("aria-invalid", "true");
  };
  openGitHubLink = (text) => {
    input.value = text;
    const res = readInput(text);
    if (res.error) {
      showError(res.error);
      input.focus();
      return;
    }
    showError("");
    location.assign(routeUrl(res.route));
  };
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    openGitHubLink(input.value);
  });
  input.addEventListener("input", () => showError(""));
  form.addEventListener("dragover", (e) => {
    e.preventDefault();
    form.classList.add("over");
  });
  form.addEventListener("dragleave", () => form.classList.remove("over"));
  form.addEventListener("drop", (e) => {
    e.preventDefault();
    form.classList.remove("over");
    const text = droppedLink(e.dataTransfer);
    if (text) openGitHubLink(text);
  });
}

initNav();
initGame();
initCompareSlider();
initGitHubLink();
initTry();
initVisual();
initMisc();
initRibbons();
initSpiro();
initChat();
initLang();
