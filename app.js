// Settings. Set REPO_URL (e.g. "https://github.com/you/open-question") so that
// "This looks wrong" opens a GitHub issue. Left empty, it copies a report instead.
const REPO_URL = "";
const WEEKS_BACK = 26;

const $ = (s) => document.querySelector(s);
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parse = (s) => new Date(s + "T00:00:00");
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const fmt = (s, o) => parse(s).toLocaleDateString("en-GB", o);
const today = iso(new Date());

// Builds elements. Problem text only ever goes in as text nodes, never as HTML.
function el(tag, props = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else if (k in node && k !== "list") node[k] = v;
    else node.setAttribute(k, v);
  }
  node.append(...kids.filter((k) => k != null));
  return node;
}
function math(node) {
  window.renderMathInElement?.(node, {
    delimiters: [{ left: "$$", right: "$$", display: true }, { left: "$", right: "$", display: false }],
    throwOnError: false,
  });
  // Keep punctuation on the same line as the formula it follows.
  node.querySelectorAll?.(".katex").forEach((k) => {
    const host = k.parentNode, next = host.nextSibling;
    const mark = !k.closest(".katex-display") && next?.nodeType === 3 && next.data.match(/^[.,;:?!)]+/)?.[0];
    if (!mark) return;
    const glue = document.createElement("span");
    glue.style.whiteSpace = "nowrap";
    host.before(glue);
    glue.append(host, mark);
    next.data = next.data.slice(mark.length);
  });
  return node;
}
const prose = (text) => math(el("div", { className: "prose" }, ...text.split(/\n{2,}/).map((t) => el("p", {}, t))));

let memory = {};
const load = (id) => {
  try { return JSON.parse(localStorage.getItem("oq:" + id)) || memory[id] || {}; }
  catch { return memory[id] || {}; }
};
const save = (id, patch) => {
  const next = { ...load(id), ...patch };
  memory[id] = next;
  try { localStorage.setItem("oq:" + id, JSON.stringify(next)); } catch { /* private mode: keep in memory */ }
  return next;
};

function validate(week) {
  const errors = [];
  if (week?.schema_version !== 1 || !Array.isArray(week.problems)) return ["Expected schema_version 1 and a problems list."];
  const str = (v) => typeof v === "string" && v.trim() !== "";
  const list = (v, n) => Array.isArray(v) && v.length >= n && v.every(str);
  week.problems.forEach((p, i) => {
    const bad = (m) => errors.push(`Problem ${i + 1}: ${m}`);
    for (const k of ["id", "date", "field", "subtopic", "type", "title", "statement"]) if (!str(p?.[k])) bad(`"${k}" is missing.`);
    if (!list(p?.hints, 1)) bad("hints are missing.");
    const r = p?.reveal;
    if (!str(r?.answer) || !list(r?.key_ideas, 1) || !list(r?.push_further, 1) || !Array.isArray(r?.sources)) bad("reveal is incomplete.");
    // A single backslash in JSON turns \theta or \frac into a control character.
    const text = [p?.title, p?.context, p?.statement, ...(p?.hints || []), r?.answer, ...(r?.key_ideas || []), ...(r?.push_further || [])].join(" ");
    if (/[\u0008\u0009\u000b\u000c\u000d]|\n(abla|eq|otin)\b/.test(text)) bad("a LaTeX command has a single backslash. Double it.");
  });
  return errors;
}

// Looks for data/problems-<Monday>.json, newest first. No index file to maintain.
async function loadWeeks() {
  const now = new Date();
  const monday = addDays(now, -((now.getDay() + 6) % 7));
  const starts = Array.from({ length: WEEKS_BACK }, (_, i) => iso(addDays(monday, -7 * i)));
  const results = await Promise.all(starts.map(async (start) => {
    try {
      const res = await fetch(`data/problems-${start}.json`, { cache: "no-cache" });
      if (!res.ok) return null;
      const week = await res.json();
      const errors = validate(week);
      return errors.length ? { start, errors } : { start, problems: week.problems };
    } catch (e) {
      return { start, errors: [e.message] };
    }
  }));
  return results.filter(Boolean);
}

let weeks = [];
let current;

function streak() {
  const done = new Set(weeks.flatMap((w) => w.problems || []).filter((p) => load(p.id).submitted === p.date).map((p) => p.date));
  let day = done.has(today) ? new Date() : addDays(new Date(), -1);
  let n = 0;
  while (done.has(iso(day))) { n++; day = addDays(day, -1); }
  $("#streak").textContent = n ? `${n}-day streak` : "";
}

function renderDays() {
  $("#days").replaceChildren(...Array.from({ length: 7 }, (_, i) => {
    const date = iso(addDays(parse(current.start), i));
    const p = current.problems.find((x) => x.date === date);
    const open = p && date <= today;
    const done = open && load(p.id).submitted;
    const state = !p ? "no problem" : !open ? "not open yet" : done ? "answered" : p.field;
    const button = el("button", {
      type: "button", disabled: !open, onclick: () => { location.hash = p.id; },
      "aria-label": `${fmt(date, { weekday: "long", day: "numeric", month: "long" })}, ${state}`,
    },
      el("strong", {}, fmt(date, { weekday: "short" }) + (done ? " ✓" : "")),
      el("span", { className: "date" }, fmt(date, { day: "numeric", month: "short" })));
    if (p) button.dataset.field = p.field;
    if (p && location.hash === "#" + p.id) button.setAttribute("aria-current", "true");
    return el("li", {}, button);
  }));
}

function renderProblem(p) {
  let state = load(p.id);
  const main = $("#main");
  main.dataset.field = p.field;
  document.title = `${p.title.replace(/\$/g, "")} | Open Question`;

  const hintList = el("ol");
  const hintButton = el("button", { type: "button", className: "btn", onclick: () => {
    state = save(p.id, { hints: (state.hints || 0) + 1 });
    drawHints();
  } });
  function drawHints() {
    const n = Math.min(state.hints || 0, p.hints.length);
    hintList.replaceChildren(...p.hints.slice(0, n).map((h) => math(el("li", { className: "prose" }, h))));
    hintButton.hidden = n === p.hints.length;
    hintButton.textContent = n ? `Show hint ${n + 1} of ${p.hints.length}` : "Show a hint";
  }
  drawHints();

  const kind = { solved: "Solved problem", active: "Active research", open: "Open problem" }[p.type] || p.type;
  const problem = el("article", {},
    el("p", { className: "meta" }, el("b", {}, p.field), el("span", {}, p.subtopic), el("span", {}, kind),
      el("span", {}, `${p.minutes || 15} min`)),
    math(el("h1", {}, p.title)),
    p.context ? el("section", { className: "context" }, el("h2", {}, "Background"), prose(p.context)) : null,
    el("section", { className: "question" }, p.context ? el("h2", {}, "The question") : null, prose(p.statement)),
    el("section", { className: "hints", "aria-live": "polite" }, hintList, hintButton));

  const preview = el("div", { className: "preview prose", hidden: true });
  const box = el("textarea", {
    id: "answer", value: state.draft || "", readOnly: !!state.submitted,
    placeholder: "Your approach, argument or estimate. What would you try first, and why?",
    oninput: () => { state = save(p.id, { draft: box.value }); drawAnswer(); },
  });
  const submit = el("button", { type: "button", className: "btn primary", onclick: () => {
    state = save(p.id, { submitted: today });
    renderProblem(p); renderDays(); streak();
    $(".reveal").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  } }, "Submit and reveal");
  function drawAnswer() {
    submit.disabled = !box.value.trim();
    preview.hidden = !box.value.includes("$");
    preview.textContent = box.value;
    math(preview);
  }

  const panel = el("section", { className: "panel" },
    el("h2", {}, el("label", { htmlFor: "answer" }, "Your answer")),
    box,
    el("p", { className: "tip" }, "Write maths between dollar signs, like $e^{i\\pi}$. Saved on this device."),
    preview);
  if (state.submitted) panel.append(copyButton("Copy my answer", () => `${p.title}\n\n${box.value}`));
  else panel.append(el("div", { className: "row" }, submit),
    el("div", { className: "sealed" }, el("span", {}, "The answer stays sealed until you submit.")));
  drawAnswer();

  main.replaceChildren(el("div", { className: "columns" }, problem, panel));
  if (state.submitted) main.append(renderReveal(p, state));
}

function copyButton(label, getText) {
  const b = el("button", { type: "button", className: "btn", onclick: async () => {
    try { await navigator.clipboard.writeText(getText()); b.textContent = "Copied"; }
    catch { b.textContent = "Could not copy"; }
    setTimeout(() => { b.textContent = label; }, 2000);
  } }, label);
  return b;
}

function renderReveal(p, state) {
  const r = p.reveal;
  const checked = new Set(state.checks || []);
  const score = el("p", { className: "tip", "aria-live": "polite" });
  const drawScore = () => { score.textContent = `You covered ${checked.size} of ${r.key_ideas.length}.`; };
  const ideas = r.key_ideas.map((idea, i) => el("li", {}, el("label", {},
    el("input", { type: "checkbox", checked: checked.has(i), onchange: (e) => {
      e.target.checked ? checked.add(i) : checked.delete(i);
      save(p.id, { checks: [...checked] }); drawScore();
    } }),
    math(el("span", {}, idea)))));
  drawScore();

  const sources = r.sources.map((s) => el("li", {},
    /^https?:\/\//i.test(s.url) ? el("a", { href: s.url, target: "_blank", rel: "noopener noreferrer" }, s.title) : s.title,
    s.year ? ` (${s.year})` : ""));

  const report = `Problem ${p.id}: ${p.title}\n\nWhat looks wrong:\n`;
  const flag = REPO_URL
    ? el("a", { href: `${REPO_URL}/issues/new?title=${encodeURIComponent("Check " + p.id)}&body=${encodeURIComponent(report)}`, target: "_blank", rel: "noopener" }, "This looks wrong")
    : copyButton("This looks wrong: copy a report", () => report);

  return el("div", { className: "reveal" },
    el("h2", {}, p.type === "open" ? "What is known" : "Answer"),
    prose(r.answer),
    el("section", {}, el("h2", {}, "Tick the ideas you had"), el("ul", { className: "checks" }, ...ideas), score),
    el("section", {}, el("h2", {}, "Push further"), el("ul", { className: "prose" }, ...r.push_further.map((q) => math(el("li", {}, q))))),
    el("section", {}, el("h2", {}, "Sources"), el("ul", {}, ...sources)),
    el("section", {}, flag));
}

function route() {
  const id = location.hash.slice(1);
  const all = weeks.flatMap((w) => (w.problems || []).map((p) => ({ w, p }))).filter((x) => x.p.date <= today);
  const hit = all.find((x) => x.p.id === id) || all.filter((x) => !current || x.w === current).sort((a, b) => b.p.date.localeCompare(a.p.date))[0];
  if (!hit) return;
  if (location.hash !== "#" + hit.p.id) history.replaceState(null, "", "#" + hit.p.id);
  current = hit.w;
  $("#weeks").value = current.start;
  renderProblem(hit.p);
  renderDays();
}

async function start() {
  weeks = await loadWeeks();
  const good = weeks.filter((w) => w.problems);
  const broken = weeks.filter((w) => w.errors);
  $("#weeks").replaceChildren(...good.map((w) => el("option", { value: w.start }, fmt(w.start, { day: "numeric", month: "short", year: "numeric" }))));
  $("#weeks").onchange = (e) => {
    current = good.find((w) => w.start === e.target.value);
    history.replaceState(null, "", location.pathname);
    route();
  };
  $(".week").hidden = !good.length;
  if (good.length) { route(); streak(); window.addEventListener("hashchange", route); }
  else $("#main").replaceChildren(el("p", { className: "notice" },
    location.protocol === "file:"
      ? "Open this through a web server, not as a file. In this folder run: python3 -m http.server"
      : "No problems yet. Add a problems-YYYY-MM-DD.json file (dated a Monday) to the data folder."));
  if (broken.length) $("#main").prepend(el("div", { className: "errors", role: "alert" },
    ...broken.map((w) => el("p", {}, `problems-${w.start}.json was skipped. ${w.errors.join(" ")}`))));
}
start();
