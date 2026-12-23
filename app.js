(function () {
  "use strict";

  const DATA = window.SCHOLARSHIPS || [];
  const byId = Object.fromEntries(DATA.map((s) => [s.id, s]));
  const app = document.getElementById("app");
  const CHECKED = "23 Dec 2026";
  const TRACK_KEY = "sch-track-v1";
  const TRACK = [
    ["", "Not started"],
    ["prep", "Preparing"],
    ["applied", "Applied"],
    ["won", "Won"],
  ];

  // ---------- helpers ----------
  const esc = (v) =>
    String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeUrl = (u) => (/^https?:\/\//i.test(String(u || "")) ? esc(u) : "");
  const isUnc = (v) => /unconfirmed|not stated/i.test(String(v || ""));
  const val = (v) => (isUnc(v) ? `<span class="unconf">${esc(v)}</span>` : esc(v));

  const loadTrack = () => {
    try { return JSON.parse(localStorage.getItem(TRACK_KEY)) || {}; } catch (e) { return {}; }
  };
  const saveTrack = (t) => { try { localStorage.setItem(TRACK_KEY, JSON.stringify(t)); } catch (e) {} };
  let track = loadTrack();

  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const daysLeft = (iso) => {
    if (!iso) return null;
    const [y, m, d] = iso.split("-").map(Number);
    return Math.round((new Date(y, m - 1, d) - today()) / 86400000);
  };
  const fmtDate = (iso) =>
    new Date(iso + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  const statusOf = (s) => {
    const left = daysLeft(s.deadline_iso);
    if (left != null && left < 0) return { cls: "closed", text: "Closed" };
    const st = (s.cycle && s.cycle.status) || "";
    if (/open now/i.test(st)) return { cls: "open", text: "Open now" };
    if (/opens soon/i.test(st)) return { cls: "soon", text: "Opens soon" };
    if (/closed/i.test(st)) return { cls: "closed", text: "Closed this round" };
    return { cls: "unk", text: "Dates unconfirmed" };
  };
  const fundCls = (f) => (/fully/i.test(f) ? "full" : /mostly/i.test(f) ? "mostly" : "partly");

  const pctFlag = (s) =>
    s.above_70 === null ? '<span class="pill flag">% unclear</span>' : s.above_70 ? '<span class="pill flag">Above 70%</span>' : "";

  const icon = {
    money: '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    cal: '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 10h18M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    cap: '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 9.5 12 5l10 4.5L12 14 2 9.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M6.5 11.6V16c1.6 1.6 3.4 2.4 5.5 2.4s3.9-.8 5.5-2.4v-4.4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    level: '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19V9M10 19V5M16 19v-7M22 19H2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    back: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    out: '<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };

  const deadlineText = (s) => {
    const left = daysLeft(s.deadline_iso);
    if (left != null && left >= 0) return `<span class="v">${esc(fmtDate(s.deadline_iso))}</span> · ${left === 0 ? "today" : left + " days"}`;
    return val(s.cycle && s.cycle.deadline);
  };
  const short = (t, n) => { t = String(t || ""); return t.length > n ? t.slice(0, n - 1).replace(/[\s,;(]+\S*$/, "") + "…" : t; };

  // ---------- home ----------
  let filter = "all";
  const FILTERS = [
    ["all", "All", () => true],
    ["open", "Open now", (s) => statusOf(s).cls === "open"],
    ["full", "Fully funded", (s) => /fully/i.test(s.funding)],
    ["mine", "My list", (s) => !!track[s.id]],
  ];

  function card(s, i) {
    const st = statusOf(s);
    const t = track[s.id];
    const tLabel = t ? (TRACK.find((x) => x[0] === t) || [])[1] : "";
    return `<a class="card" href="#/${esc(s.id)}" style="animation-delay:${i * 70}ms">
      <div class="card-top"><span class="region">${esc(s.region_label || s.country)}</span><span class="pill ${st.cls}"><span class="dot"></span>${st.text}</span></div>
      <h3>${esc(s.short)}</h3>
      <p>${esc(s.card_line)}</p>
      <div class="card-tags"><span class="pill ${fundCls(s.funding)}">${esc(s.funding)}</span>${pctFlag(s)}${tLabel ? `<span class="pill track">${esc(tLabel)}</span>` : ""}</div>
      <ul class="facts">
        <li title="Stipend" aria-label="Stipend">${icon.money}<span>${val(short(s.stipend, 70))}</span></li>
        <li title="Deadline" aria-label="Deadline">${icon.cal}<span>${s.deadline_iso ? deadlineText(s) : val(short(s.cycle && s.cycle.deadline, 70))}</span></li>
        <li title="Academic minimum" aria-label="Academic minimum">${icon.cap}<span>${val(short(s.academic_min, 70))}</span></li>
      </ul>
    </a>`;
  }

  function renderHome() {
    document.title = "Game Design Scholarships";
    const pass = (FILTERS.find((f) => f[0] === filter) || FILTERS[0])[2];
    const upcoming = DATA.filter((s) => { const l = daysLeft(s.deadline_iso); return l != null && l >= 0; })
      .sort((a, b) => daysLeft(a.deadline_iso) - daysLeft(b.deadline_iso));
    const picks = DATA.filter((s) => s.group === "pick" && pass(s));
    const extras = DATA.filter((s) => s.group === "extra" && pass(s));
    let n = 0;
    const grid = (list) => list.length ? `<div class="grid">${list.map((s) => card(s, n++)).join("")}</div>` : `<p class="empty">—</p>`;

    app.innerHTML = `<div class="wrap">
      <div class="home-head"><h1>Game design, abroad, funded.</h1><span class="count">${DATA.length} scholarships</span></div>
      ${upcoming.length ? `<div class="deadlines">${upcoming.map((s) => {
        const l = daysLeft(s.deadline_iso);
        return `<a class="dl ${l <= 30 ? "soon" : ""}" href="#/${esc(s.id)}"><div class="days">${l}<small>days</small></div><div><div class="dl-name">${esc(s.short)}</div><div class="dl-date">${esc(fmtDate(s.deadline_iso))}</div></div></a>`;
      }).join("")}</div>` : ""}
      <div class="filters" role="group" aria-label="Filter">${FILTERS.map(([k, label, fn]) =>
        `<button class="chip" data-f="${k}" aria-pressed="${filter === k}">${label}<span class="n">${DATA.filter(fn).length}</span></button>`).join("")}</div>
      <section class="group"><h2>Your ten <span class="n">${picks.length}</span></h2>${grid(picks)}</section>
      <section class="group"><h2>Also worth a look <span class="n">${extras.length}</span></h2>${grid(extras)}</section>
      <footer class="foot">Checked ${CHECKED}</footer>
    </div>`;

    app.querySelectorAll(".chip").forEach((b) =>
      b.addEventListener("click", () => { filter = b.dataset.f; renderHome(); }));
  }

  // ---------- detail ----------
  function rows(list) {
    return `<div class="rows">${(list || []).map((r) =>
      `<div class="row"><div class="k">${esc(r.item)}</div><div class="v">${val(r.detail)}</div></div>`).join("")}</div>`;
  }

  function prog(p) {
    const link = safeUrl(p.link);
    const title = link ? `<a href="${link}" target="_blank" rel="noopener noreferrer">${esc(p.course)}</a>` : esc(p.course);
    const meta = [p.duration, p.language, p.tuition].filter(Boolean).map((m) => `<span>${val(m)}</span>`).join("");
    return `<article class="prog">
      <h3>${title}</h3>
      <div class="inst">${esc(p.institute)}${p.city ? " · " + esc(p.city) : ""}</div>
      ${meta ? `<div class="meta">${meta}</div>` : ""}
      ${p.entry ? `<p>${val(p.entry)}</p>` : ""}
      ${p.note ? `<p class="note">${esc(p.note)}</p>` : ""}
    </article>`;
  }

  function renderDetail(s) {
    document.title = s.short + " · Game Design Scholarships";
    const st = statusOf(s);
    const left = daysLeft(s.deadline_iso);
    const c = s.cycle || {};
    const t = track[s.id] || "";

    app.innerHTML = `<div class="wrap">
      <a class="back" href="#/">${icon.back}All scholarships</a>
      <header class="d-head">
        <span class="region">${esc(s.region_label || s.country)} · ${esc(s.level)}</span>
        <h1>${esc(s.name)}</h1>
        <p class="lead">${esc(s.card_line)}</p>
        <div class="tags"><span class="pill ${st.cls}"><span class="dot"></span>${st.text}</span><span class="pill ${fundCls(s.funding)}">${esc(s.funding)}</span>${pctFlag(s)}</div>
      </header>

      <div class="kpis">
        <div class="kpi"><span class="k">Deadline</span>${left != null && left >= 0
          ? `<span class="v big">${left} days</span><span class="v">${esc(fmtDate(s.deadline_iso))}</span>`
          : `<span class="v">${val(c.deadline)}</span>`}</div>
        <div class="kpi"><span class="k">Stipend</span><span class="v">${val(s.stipend)}</span></div>
        <div class="kpi"><span class="k">Academic minimum</span><span class="v">${val(s.academic_min)}</span></div>
        <div class="kpi"><span class="k">Intake</span><span class="v">${val(c.intake)}</span></div>
      </div>

      <div class="seg" role="group" aria-label="My progress">${TRACK.map(([k, label]) =>
        `<button data-s="${k}" aria-pressed="${t === k}">${label}</button>`).join("")}</div>

      <div class="layout">
        <div>
          ${s.programs && s.programs.length ? `<section class="section"><h2>Programs</h2><div class="progs">${s.programs.map(prog).join("")}</div></section>` : ""}
          <section class="section"><h2>What it covers</h2>${s.funding_note ? `<p style="margin:0 0 14px;color:var(--ink-2)">${esc(s.funding_note)}</p>` : ""}${rows(s.covers)}</section>
          <section class="section"><h2>Eligibility</h2>${rows(s.eligibility)}</section>
          ${s.how_to_apply && s.how_to_apply.length ? `<section class="section"><h2>How to apply</h2><ol class="steps">${s.how_to_apply.map((x) => `<li><span>${val(x)}</span></li>`).join("")}</ol></section>` : ""}
        </div>
        <aside class="side">
          ${s.fit ? `<div class="panel fit"><h2>For you</h2><p>${esc(s.fit)}</p></div>` : ""}
          <div class="panel"><h2>This round</h2><div class="cyc">
            <div><span class="k">Opens</span><span class="v">${val(c.opens)}</span></div>
            <div><span class="k">Closes</span><span class="v">${val(c.deadline)}</span></div>
          </div></div>
          <div class="panel"><h2>Degree notes</h2><p>${val(s.ignou_note)}</p></div>
          ${s.unconfirmed && s.unconfirmed.filter(Boolean).length ? `<div class="panel"><h2>Unconfirmed</h2><ul>${s.unconfirmed.filter(Boolean).map((u) => `<li>${esc(u)}</li>`).join("")}</ul></div>` : ""}
          <div class="panel"><h2>Sources</h2><ul class="sources">${(s.sources || []).map((r) => {
            const u = safeUrl(r.url);
            return u ? `<li><a href="${u}" target="_blank" rel="noopener noreferrer">${icon.out}<span>${esc(r.label || r.url)}</span></a></li>` : "";
          }).join("")}</ul></div>
        </aside>
      </div>
    </div>`;

    app.querySelectorAll(".seg button").forEach((b) =>
      b.addEventListener("click", () => {
        if (b.dataset.s) track[s.id] = b.dataset.s; else delete track[s.id];
        saveTrack(track);
        app.querySelectorAll(".seg button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      }));
  }

  // ---------- router ----------
  function route() {
    const id = decodeURIComponent(location.hash.replace(/^#\/?/, ""));
    if (id && byId[id]) renderDetail(byId[id]);
    else renderHome();
    window.scrollTo(0, 0);
    app.focus({ preventScroll: true });
  }
  window.addEventListener("hashchange", route);
  route();
})();
