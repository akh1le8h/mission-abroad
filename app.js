(function () {
  "use strict";

  const TRACKS = window.TRACKS || [];
  let TR = TRACKS[0] || { id: "", title: "", groups: [], masters: [] };
  let DATA = [];
  let byId = {};
  const useTrack = (t) => {
    TR = t;
    DATA = t.groups.flatMap((g) => g.items);
    byId = Object.fromEntries(DATA.map((s) => [s.id, s]));
  };
  const tkey = (s) => TR.id + ":" + s.id;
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

  // ---------- target year ----------
  const YEAR_KEY = "sch-year-v1";
  const YEARS = [2027, 2028, 2029, 2030];
  let year = Number((() => { try { return localStorage.getItem(YEAR_KEY); } catch (e) { return null; } })()) || 2028;
  if (!YEARS.includes(year)) year = 2028;
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const parseIso = (iso) => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); };
  const fill = (t, Y) => String(t || "").replace(/\{Y-1\}/g, Y - 1).replace(/\{Y\}/g, Y);

  // Application window for a start year: {open, close: {date, label, exact}}
  function windowFor(s, Y) {
    const p = s.plan || {};
    const k = (p.known || {})[String(Y)];
    const mk = (pair, edge) => {
      if (!pair) return null;
      const m = MON.indexOf(pair[0]), y = Y + pair[1];
      const date = edge === "end" ? new Date(y, m + 1, 0) : new Date(y, m, 1);
      return { date, label: `~${pair[0]} ${y}`, exact: false };
    };
    const ex = (iso) => iso ? { date: parseIso(iso), label: fmtDate(iso), exact: true, iso } : null;
    const open = k && k[0] ? ex(k[0]) : mk(p.open, "start");
    const close = k && k[1] ? ex(k[1]) : mk(p.close, "end");
    return { open, close, start: p.start ? `${p.start} ${Y}` : "Any time", rule: fill(p.rule, Y), flag: p.flag || "" };
  }

  const statusOf = (s) => {
    const w = windowFor(s, year), now = today();
    if (s.plan && s.plan.rolling) return { cls: "open", text: "Year-round", rank: 1 };
    if (!w.close) return { cls: "unk", text: "Dates unconfirmed", rank: 3 };
    if (w.close.date < now) return { cls: "closed", text: "Missed", rank: 4 };
    if (!w.open) return { cls: "soon", text: "Closes " + w.close.label, rank: 2 };
    if (w.open.date <= now) {
      return w.close.exact ? { cls: "open", text: "Open now", rank: 0 } : { cls: "soon", text: "Open around now", rank: 1 };
    }
    return { cls: "soon", text: "Opens " + w.open.label, rank: 2 };
  };
  const strip = (s) => `<span class="strip" aria-hidden="true">${(s.colors || []).filter((c) => /^#[0-9a-f]{6}$/i.test(c))
    .map((c) => `<i style="background:${c}"></i>`).join("")}</span>`;
  const initials = (t) => String(t || "").replace(/\(.*?\)/g, "").split(/[\s,–-]+/).filter((w) => /^[A-ZÀ-Ý]/.test(w)).slice(0, 3).map((w) => w[0]).join("");
  const firstPhoto = (s) => (s.programs || []).find((p) => p.photo);
  const BADGE = { "Fully Funded": "b-full", "Partially Funded": "b-part", "Paid": "b-paid", "Unverified": "b-unv", "Self-funded": "b-self" };
  const BICON = {
    "b-full": '<path d="M20 6 9 17l-5-5"/>',
    "b-part": '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16Z" fill="currentColor"/>',
    "b-paid": '<rect x="3" y="7" width="18" height="12" rx="2"/><path d="M8 7V5h8v2"/>',
    "b-unv": '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17h.01"/>',
    "b-self": '<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>',
  };
  const overlay = (s, withFlag) => {
    const b = BADGE[s.badge] || "b-part";
    return `${withFlag !== false ? `<span class="flagchip" title="${esc(s.country || "")}"><img src="https://flagcdn.com/w40/${esc(s.flag || "un")}.png" alt="" width="16" height="12">${esc((s.flag || "").toUpperCase())}</span>` : ""}<span class="badge ${b}"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${BICON[b]}</svg>${esc(s.badge || "")}</span>`;
  };
  const photo = (s, p, cls) => {
    const c = (s.colors || []).filter((x) => /^#[0-9a-f]{6}$/i.test(x));
    const bg = `--c1:${c[0] || "#3a35e0"};--c2:${c[c.length - 1] || "#111318"}`;
    const ph = p && p.photo;
    const ov = cls === "cover" || cls === "banner" ? overlay(s) : "";
    if (!ph || !safeUrl(ph.src)) return `<figure class="ph noimg ${cls}" style="${bg}"><span>${esc(initials(p ? p.institute : s.short))}</span>${ov}</figure>`;
    return `<figure class="ph ${cls}" style="${bg}"><span>${esc(initials(p.institute))}</span>
      <img src="${safeUrl(ph.src)}" alt="${esc(p.institute)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add('noimg');this.remove()">
      ${ov}${cls !== "banner" && cls !== "campus" ? "" : `<a class="credit" href="${safeUrl(ph.page)}" target="_blank" rel="noopener noreferrer">Wikimedia Commons</a>`}</figure>`;
  };
  const fundCls = (f) => (/fully|paid/i.test(f) ? "full" : /mostly/i.test(f) ? "mostly" : "partly");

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
    const c = windowFor(s, year).close;
    if (s.plan && s.plan.rolling) return `<span class="v">Year-round</span>`;
    if (!c) return val("Unconfirmed");
    if (c.exact) {
      const left = daysLeft(c.iso);
      return `<span class="v">${esc(c.label)}</span>${left >= 0 ? " · " + (left === 0 ? "today" : left + " days") : ""}`;
    }
    return `<span class="approx">${esc(c.label)}</span>`;
  };
  const short = (t, n) => { t = String(t || ""); return t.length > n ? t.slice(0, n - 1).replace(/[\s,;(]+\S*$/, "") + "…" : t; };

  // ---------- home ----------
  let filter = "all";
  const FILTERS = [
    ["all", "All", () => true],
    ["open", "Open now", (s) => statusOf(s).cls === "open" || /^Open/.test(statusOf(s).text)],
    ["full", "Fully funded", (s) => s.badge === "Fully Funded"],
    ["paid", "Paid", (s) => s.badge === "Paid"],
    ["part", "Partially funded", (s) => s.badge === "Partially Funded"],
  ];

  function card(s, i) {
    const st = statusOf(s);
    const t = track[tkey(s)];
    const tLabel = t ? (TRACK.find((x) => x[0] === t) || [])[1] : "";
    return `<a class="card${st.cls === "closed" ? " missed" : ""}" href="#/${esc(TR.id)}/${esc(s.id)}" style="animation-delay:${Math.min(i, 8) * 50}ms">
      ${photo(s, firstPhoto(s), "cover")}
      <div class="card-top"><span class="region">${esc(s.region_label || s.country)}</span><span class="pill ${st.cls}"><span class="dot"></span>${st.text}</span></div>
      <h3>${esc(s.short)}</h3>
      <p>${esc(s.card_line)}</p>
      <div class="card-tags">${s.kind ? `<span class="pill kind">${esc(s.kind)}</span>` : ""}<span class="pill ${fundCls(s.funding)}">${esc(s.funding)}</span>${pctFlag(s)}${s.plan && s.plan.flag ? `<span class="pill flag" title="${esc(windowFor(s, year).rule)}">${esc(s.plan.flag)}</span>` : ""}${tLabel ? `<span class="pill track">${esc(tLabel)}</span>` : ""}</div>
      <ul class="facts">
        <li title="Stipend" aria-label="Stipend">${icon.money}<span>${val(short(s.stipend, 96))}</span></li>
        <li title="Deadline" aria-label="Deadline">${icon.cal}<span>${deadlineText(s)}</span></li>
        <li title="Academic minimum" aria-label="Academic minimum">${icon.cap}<span>${val(short(s.academic_min, 70))}</span></li>
      </ul>
    </a>`;
  }

  function renderHome() {
    document.title = TR.title + " · Mission abroad";
    const now = today();
    const closeOf = (s) => { const c = windowFor(s, year).close; return c ? c.date : new Date(9e15); };
    const upcoming = DATA.filter((s) => { const c = windowFor(s, year).close; return c && c.date >= now; })
      .sort((a, b) => closeOf(a) - closeOf(b)).slice(0, 8);

    app.innerHTML = `<div class="wrap">
      <section class="hero">
        <a class="back" href="#/">${icon.back}Tracks</a>
        <div class="hero-top"><h1><span class="h-icon">${ticon(TR.id, 34)}</span>${esc(TR.title)}</h1>${yearPicker()}</div>
        <dl class="stats">
          <div><dt>Options</dt><dd>${DATA.length}</dd></div>
          <div><dt>Fully funded</dt><dd>${DATA.filter(FILTERS[2][2]).length}</dd></div>
          <div><dt>Open now</dt><dd>${DATA.filter(FILTERS[1][2]).length}</dd></div>
          <div><dt>${TR.id === "general" ? "Routes" : "Programs"}</dt><dd>${TR.id === "general" ? TR.groups.length : DATA.reduce((n, s) => n + (s.programs || []).length, 0)}</dd></div>
        </dl>
      </section>
      ${upcoming.length ? `<div class="deadlines">${upcoming.map((s) => {
        const c = windowFor(s, year).close;
        if (c.exact) {
          const l = daysLeft(c.iso);
          return `<a class="dl ${l <= 30 ? "soon" : ""}" href="#/${esc(TR.id)}/${esc(s.id)}"><img class="dl-flag" src="https://flagcdn.com/w40/${esc(s.flag || "un")}.png" alt="" width="20" height="15" loading="lazy"><div class="days">${l}<small>days</small></div><div><div class="dl-name">${esc(s.short)}</div><div class="dl-date">${esc(c.label)}</div></div></a>`;
        }
        return `<a class="dl approx-tile" href="#/${esc(TR.id)}/${esc(s.id)}"><img class="dl-flag" src="https://flagcdn.com/w40/${esc(s.flag || "un")}.png" alt="" width="20" height="15" loading="lazy"><div class="days">${MON[c.date.getMonth()]}<small>~${c.date.getFullYear()}</small></div><div><div class="dl-name">${esc(s.short)}</div><div class="dl-date">${esc(windowFor(s, year).open ? "from " + windowFor(s, year).open.label : c.label)}</div></div></a>`;
      }).join("")}</div>` : ""}
      <div class="filters" role="group" aria-label="Filter">${chipsHTML()}</div>
      <div id="groups">${groupsHTML()}</div>
      <footer class="foot">Checked ${CHECKED} · ${esc(window.RATES_NOTE || "")}</footer>
    </div>`;

    wireFilters();
    wireYears();
  }

  function activeFilters() {
    const list = FILTERS.filter(([k, , fn]) => k === "all" || DATA.some(fn));
    if (!list.some((f) => f[0] === filter)) filter = "all";
    return list;
  }
  function chipsHTML() {
    return activeFilters().map(([k, label, fn]) =>
      `<button type="button" class="chip" data-f="${k}" aria-pressed="${filter === k}">${label}<span class="n">${DATA.filter(fn).length}</span></button>`).join("");
  }
  function groupsHTML() {
    const pass = (FILTERS.find((f) => f[0] === filter) || FILTERS[0])[2];
    const closeOf = (s) => { const c = windowFor(s, year).close; return c ? c.date : new Date(9e15); };
    const order = (a, b) => (statusOf(a).rank === 4) - (statusOf(b).rank === 4) || closeOf(a) - closeOf(b);
    let n = 0;
    return TR.groups.map((g) => {
      const list = g.items.filter(pass).sort(order);
      if (!list.length && filter !== "all") return "";
      const grid = list.length ? `<div class="grid">${list.map((s) => card(s, n++)).join("")}</div>` : `<p class="empty">—</p>`;
      return `<section class="group"><h2>${esc(g.title)} <span class="n">${list.length}</span></h2>${grid}</section>`;
    }).join("");
  }
  function wireFilters() {
    const box = app.querySelector(".filters");
    if (!box) return;
    box.addEventListener("click", (e) => {
      const b = e.target.closest(".chip");
      if (!b || b.dataset.f === filter) return;
      filter = b.dataset.f;
      box.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", String(c === b)));
      const g = app.querySelector("#groups");
      g.classList.add("still");
      g.innerHTML = groupsHTML();
    });
  }

  function yearPicker() {
    return `<div class="seg years" role="group" aria-label="Start year">${YEARS.map((y) =>
      `<button data-y="${y}" aria-pressed="${y === year}">${y}</button>`).join("")}</div>`;
  }
  function wireYears() {
    app.querySelectorAll(".years button").forEach((b) =>
      b.addEventListener("click", () => {
        year = Number(b.dataset.y);
        try { localStorage.setItem(YEAR_KEY, String(year)); } catch (e) {}
        const y = window.scrollY; route(); window.scrollTo(0, y);
      }));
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
      ${photo(CURRENT, p, "campus")}
      <div class="prog-body">
      <h3>${title}</h3>
      <div class="inst">${esc(p.institute)}${p.city ? " · " + esc(p.city) : ""}</div>
      ${meta ? `<div class="meta">${meta}</div>` : ""}
      ${p.entry ? `<p>${val(p.entry)}</p>` : ""}
      ${p.note ? `<p class="note">${esc(p.note)}</p>` : ""}
      </div>
    </article>`;
  }

  let CURRENT = null;
  function renderDetail(s) {
    CURRENT = s;
    document.title = s.short + " · " + TR.title + " · Mission abroad";
    const st = statusOf(s);
    const w = windowFor(s, year);
    const left = w.close && w.close.exact ? daysLeft(w.close.iso) : null;
    const c = s.cycle || {};
    const t = track[tkey(s)] || "";

    app.innerHTML = `<div class="wrap">
      <div class="d-top"><a class="back" href="#/${esc(TR.id)}">${icon.back}${esc(TR.title)}</a>${yearPicker()}</div>
      ${photo(s, firstPhoto(s), "banner")}
      <header class="d-head">
        <span class="region">${esc(s.region_label || s.country)} · ${esc(s.level)}</span>
        <h1>${esc(s.name)}</h1>
        <p class="lead">${esc(s.card_line)}</p>
        <div class="tags">${s.kind ? `<span class="pill kind">${esc(s.kind)}</span>` : ""}<span class="pill ${st.cls}"><span class="dot"></span>${st.text}</span><span class="pill ${fundCls(s.funding)}">${esc(s.funding)}</span>${pctFlag(s)}${w.flag ? `<span class="pill flag">${esc(w.flag)}</span>` : ""}</div>
      </header>

      <div class="kpis">
        <div class="kpi"><span class="k">Deadline</span>${left != null && left >= 0
          ? `<span class="v big">${left} days</span><span class="v">${esc(w.close.label)}</span>`
          : w.close ? `<span class="v ${w.close.exact ? "" : "approx"}">${esc(w.close.label)}</span>` : `<span class="v">${val("Unconfirmed")}</span>`}</div>
        <div class="kpi"><span class="k">Stipend</span><span class="v">${val(s.stipend)}</span></div>
        <div class="kpi"><span class="k">Academic minimum</span><span class="v">${val(s.academic_min)}</span></div>
        <div class="kpi"><span class="k">Start</span><span class="v">${esc(w.start)}</span></div>
      </div>

      <div class="seg" role="group" aria-label="My progress">${TRACK.map(([k, label]) =>
        `<button data-s="${k}" aria-pressed="${t === k}">${label}</button>`).join("")}</div>

      <div class="layout">
        <div>
          ${s.programs && s.programs.length ? `<section class="section"><h2>${s.kind === "Job + visa" ? "Employers" : /Residency|Fellowship|Traineeship|Travel grant|Training|Apprenticeship/.test(s.kind || "") ? "Where" : "Programs"}</h2><div class="progs">${s.programs.map(prog).join("")}</div></section>` : ""}
          <section class="section"><h2>What it covers</h2>${s.funding_note ? `<p style="margin:0 0 14px;color:var(--ink-2)">${esc(s.funding_note)}</p>` : ""}${rows(s.covers)}</section>
          <section class="section"><h2>Eligibility</h2>${rows(s.eligibility)}</section>
          ${s.how_to_apply && s.how_to_apply.length ? `<section class="section"><h2>How to apply</h2><ol class="steps">${s.how_to_apply.map((x) => `<li><span>${val(x)}</span></li>`).join("")}</ol></section>` : ""}
        </div>
        <aside class="side">
          ${s.fit ? `<div class="panel fit"><h2>Why it fits?</h2><p>${esc(s.fit)}</p></div>` : ""}
          <div class="panel"><h2>For a ${year} start</h2><div class="cyc">
            <div><span class="k">Opens</span><span class="v ${w.open && !w.open.exact ? "approx" : ""}">${w.open ? esc(w.open.label) : val("Unconfirmed")}</span></div>
            <div><span class="k">Closes</span><span class="v ${w.close && !w.close.exact ? "approx" : ""}">${w.close ? esc(w.close.label) : val("Unconfirmed")}</span></div>
            ${w.rule ? `<div><span class="k">Check</span><span class="v">${esc(w.rule)}</span></div>` : ""}
          </div></div>
          <div class="panel"><h2>Latest official round</h2><div class="cyc">
            <div><span class="k">Start</span><span class="v">${val(c.intake)}</span></div>
            <div><span class="k">Opens</span><span class="v">${val(c.opens)}</span></div>
            <div><span class="k">Closes</span><span class="v">${val(c.deadline)}</span></div>
          </div></div>
          ${s.unconfirmed && s.unconfirmed.filter(Boolean).length ? `<div class="panel"><h2>Unconfirmed</h2><ul>${s.unconfirmed.filter(Boolean).map((u) => `<li>${esc(u)}</li>`).join("")}</ul></div>` : ""}
          <div class="panel"><h2>Sources</h2><ul class="sources">${(s.sources || []).map((r) => {
            const u = safeUrl(r.url);
            return u ? `<li><a href="${u}" target="_blank" rel="noopener noreferrer">${icon.out}<span>${esc(r.label || r.url)}</span></a></li>` : "";
          }).join("")}</ul></div>
        </aside>
      </div>
    </div>`;

    wireYears();
    app.querySelectorAll(".seg button[data-s]").forEach((b) =>
      b.addEventListener("click", () => {
        if (b.dataset.s) track[tkey(s)] = b.dataset.s; else delete track[tkey(s)];
        saveTrack(track);
        app.querySelectorAll(".seg button[data-s]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      }));
  }

  // ---------- track picker ----------
  const TICON = {
    games: '<path d="M7 9v4M5 11h4" /><circle cx="15.5" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="17.5" cy="12.5" r="1" fill="currentColor" stroke="none"/><rect x="2" y="6" width="20" height="12" rx="6"/>',
    animation: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
    mba: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12.5h18"/>',
    psychology: '<path d="M9.5 4a3.5 3.5 0 0 0-3.4 4.3A3.5 3.5 0 0 0 5 14.5 3.5 3.5 0 0 0 9.5 20H12V4H9.5ZM14.5 4a3.5 3.5 0 0 1 3.4 4.3 3.5 3.5 0 0 1 1.1 6.2 3.5 3.5 0 0 1-4.5 5.5H12"/>',
    general: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3Z"/>',
  };
  const ticon = (id, size) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TICON[id] || TICON.general}</svg>`;
  function renderNav(current) {
    const nav = document.getElementById("tracknav");
    if (!nav) return;
    nav.innerHTML = current ? TRACKS.map((t) =>
      `<a href="#/${esc(t.id)}" aria-current="${t.id === current ? "page" : "false"}" title="${esc(t.title)}">${ticon(t.id, 16)}<span>${esc(t.title)}</span></a>`).join("") : "";
  }
  function renderPicker() {
    document.title = "Mission abroad";
    app.innerHTML = `<div class="wrap">
      <section class="hero picker-hero">
        <div class="hero-top"><h1>Mission<br>abroad.</h1></div>
        <dl class="stats">
          <div><dt>Tracks</dt><dd>${TRACKS.length}</dd></div>
          <div><dt>Options</dt><dd>${new Set(TRACKS.flatMap((t) => t.groups.flatMap((g) => g.items.map((x) => x.id)))).size}</dd></div>
          <div><dt>Programs</dt><dd>${TRACKS.reduce((n, t) => n + t.groups.reduce((m, g) => m + g.items.reduce((k, x) => k + (x.programs || []).length, 0), 0), 0)}</dd></div>
          <div><dt>Data checked</dt><dd class="sm">${CHECKED}</dd></div>
        </dl>
        <h2 class="pick-h">Select your track</h2>
      </section>
      <div class="tracks">${TRACKS.map((t, i) => {
        const items = t.groups.flatMap((g) => g.items);
        const lead = items.find((s) => (s.programs || []).some((p) => p.photo)) || items[0];
        const p = lead && (lead.programs || []).find((x) => x.photo);
        const full = items.filter((s) => /fully|paid/i.test(s.funding)).length;
        return `<a class="track t-${esc(t.id)}" href="#/${esc(t.id)}" style="animation-delay:${Math.min(i, 8) * 50}ms">
          ${lead ? photo(lead, p, "cover tile") : ""}
          <div class="track-body">
            <span class="track-icon">${ticon(t.id, 22)}</span>
            <h3>${esc(t.title)}</h3>
            <div class="track-meta"><span>${items.length} options</span><span>${full} fully funded</span></div>
          </div>
          <span class="track-go" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>
        </a>`;
      }).join("")}</div>
      <footer class="foot">Checked ${CHECKED} · ${esc(window.RATES_NOTE || "")}</footer>
    </div>`;
  }

  // ---------- router ----------
  function route() {
    const parts = decodeURIComponent(location.hash.replace(/^#\/?/, "")).split("/").filter(Boolean);
    const t = TRACKS.find((x) => x.id === parts[0]);
    renderNav(t && t.id);
    if (!t) renderPicker();
    else {
      if (TR !== t || !DATA.length) { useTrack(t); filter = "all"; }
      if (parts[1] && byId[parts[1]]) renderDetail(byId[parts[1]]);
      else renderHome();
    }
    window.scrollTo(0, 0);
    app.focus({ preventScroll: true });
  }
  window.addEventListener("hashchange", route);
  route();
})();
