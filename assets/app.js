/* Hyrox Trainer — main application
 * Vanilla JS. Single-page, hash-routed views, localStorage persistence.
 */
(function () {
  "use strict";

  const STORAGE_KEY = "hyrox.v1";
  const VIEWS = ["today", "calendar", "library", "records", "settings"];

  // ---------- State ----------
  const defaultState = () => ({
    settings: {
      units: "kg",
      division: "open",   // open | pro
      gender: "male",     // male | female
      raceDate: null,
      weekStartsOn: 1,    // 0 Sun, 1 Mon
      adminMode: false,
      activeTemplate: null,
      templateAnchorDate: null,
      stationOverrides: {},
    },
    media: {},   // { exerciseId: { imageUrl, videoUrl, notes } }
    schedule: {},// { 'YYYY-MM-DD': workout }
    records: {}, // { exerciseId: [entries...] }
    simulations: [],
  });

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const def = defaultState();
      // shallow merge keeps defaults for any missing top-level keys
      return Object.assign(def, parsed, {
        settings: Object.assign(def.settings, parsed.settings || {}),
      });
    } catch (e) {
      console.warn("Could not parse stored state, resetting.", e);
      return defaultState();
    }
  }
  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  let state = loadState();
  let currentView = "today";

  // ---------- Date helpers (timezone-safe via ISO YYYY-MM-DD) ----------
  function pad(n) { return String(n).padStart(2, "0"); }
  function dateKey(d) {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  function parseKey(k) {
    const [y, m, d] = k.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  function todayKey() { return dateKey(new Date()); }
  function addDays(d, n) {
    const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    r.setDate(r.getDate() + n);
    return r;
  }
  function diffDays(a, b) {
    return Math.round((parseKey(a) - parseKey(b)) / 86400000);
  }
  function formatDateLong(k) {
    return parseKey(k).toLocaleDateString(undefined, {
      weekday: "long", month: "long", day: "numeric", year: "numeric"
    });
  }
  function formatDateShort(k) {
    return parseKey(k).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }

  // ---------- Unit helpers ----------
  function kgToDisplayWeight(kg) {
    if (kg == null) return null;
    if (state.settings.units === "lbs") return Math.round(kg * 2.20462);
    return kg;
  }
  function displayUnit() { return state.settings.units; }
  function fmtWeight(kg) {
    if (kg == null || kg === 0) return "—";
    return `${kgToDisplayWeight(kg)} ${displayUnit()}`;
  }
  function fmtDistance(m) {
    if (m == null) return "—";
    if (m >= 1000) return `${(m / 1000).toFixed(m % 1000 === 0 ? 0 : 1)} km`;
    return `${m} m`;
  }
  function fmtTime(sec) {
    if (sec == null) return "—";
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m > 0 ? `${m}:${pad(s)}` : `${s}s`;
  }

  // ---------- DOM helpers ----------
  function el(tag, attrs = {}, children) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") e.className = v;
      else if (k === "html") e.innerHTML = v;
      else if (k.startsWith("on") && typeof v === "function") {
        e.addEventListener(k.slice(2).toLowerCase(), v);
      } else if (v != null && v !== false) {
        e.setAttribute(k, v === true ? "" : v);
      }
    }
    if (Array.isArray(children)) {
      children.forEach(c => c && e.appendChild(typeof c === "string" ? document.createTextNode(c) : c));
    } else if (typeof children === "string") {
      e.appendChild(document.createTextNode(children));
    }
    return e;
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }

  // ---------- Toast ----------
  function toast(msg, type = "good") {
    const t = el("div", { class: `toast ${type}` }, msg);
    $("#toastHost").appendChild(t);
    setTimeout(() => t.remove(), 2400);
  }

  // ---------- Modal ----------
  function openModal(contentNode, opts = {}) {
    const host = $("#modalHost");
    const inner = $("#modalContent");
    clear(inner);
    inner.appendChild(contentNode);
    host.classList.remove("hidden");
    // Click backdrop to close
    host.onclick = (e) => { if (e.target === host) closeModal(); };
    // ESC to close
    document.onkeydown = (e) => { if (e.key === "Escape") closeModal(); };
    if (opts.onClose) host.dataset.onClose = "1";
    host._onClose = opts.onClose;
  }
  function closeModal() {
    const host = $("#modalHost");
    host.classList.add("hidden");
    document.onkeydown = null;
    if (host._onClose) {
      try { host._onClose(); } catch {}
      host._onClose = null;
    }
  }

  // ---------- Routing ----------
  function switchView(name) {
    if (!VIEWS.includes(name)) name = "today";
    currentView = name;
    document.querySelectorAll(".tab").forEach(t => {
      t.classList.toggle("active", t.dataset.view === name);
    });
    history.replaceState(null, "", "#" + name);
    render();
  }

  function render() {
    const main = $("#main");
    clear(main);
    if (currentView === "today")    main.appendChild(renderToday());
    if (currentView === "calendar") main.appendChild(renderCalendar());
    if (currentView === "library")  main.appendChild(renderLibrary());
    if (currentView === "records")  main.appendChild(renderRecords());
    if (currentView === "settings") main.appendChild(renderSettings());
    updateRaceCountdown();
  }

  function updateRaceCountdown() {
    const sub = $("#raceCountdown");
    if (!state.settings.raceDate) {
      sub.textContent = "Set a race date in Settings";
      return;
    }
    const d = diffDays(state.settings.raceDate, todayKey());
    if (d < 0) sub.textContent = `Race was ${-d} day${-d === 1 ? "" : "s"} ago`;
    else if (d === 0) sub.textContent = "🏁 Race day — go get it.";
    else sub.textContent = `${d} day${d === 1 ? "" : "s"} until race · ${formatDateShort(state.settings.raceDate)}`;
  }

  // ---------- Workout helpers ----------
  function getWorkout(key) { return state.schedule[key] || null; }
  function setWorkout(key, w) { state.schedule[key] = w; saveState(); }
  function deleteWorkout(key) { delete state.schedule[key]; saveState(); }

  function ensureRecord(exerciseId, entry) {
    if (!state.records[exerciseId]) state.records[exerciseId] = [];
    state.records[exerciseId].push(entry);
    saveState();
  }

  function variantKey() {
    return `${state.settings.division}-${state.settings.gender}`;
  }
  function stationTarget(station) {
    const override = state.settings.stationOverrides[station.id];
    const base = station.variants[variantKey()] || station.target || {};
    return Object.assign({}, base, override || {});
  }

  // ---------- TODAY view ----------
  function renderToday() {
    const root = el("div");
    const tk = todayKey();
    const wk = getWorkout(tk);

    // Hero stats
    const hero = el("div", { class: "card" });
    const heroTitle = el("div", { class: "section-title" }, [
      el("h2", {}, `Today · ${formatDateLong(tk)}`),
      el("span", { class: "meta" }, "Stay consistent."),
    ]);
    hero.appendChild(heroTitle);

    const stats = el("div", { class: "today-hero" });
    const planned = wk ? wk.items.length : 0;
    const completedToday = wk && wk.completed ? "Yes" : "No";
    const streak = computeStreak();

    stats.appendChild(statBox(planned, "items planned"));
    stats.appendChild(statBox(completedToday, "completed today"));
    stats.appendChild(statBox(streak, "day streak"));
    if (state.settings.raceDate) {
      stats.appendChild(statBox(Math.max(0, diffDays(state.settings.raceDate, tk)), "days to race"));
    }
    hero.appendChild(stats);
    root.appendChild(hero);

    // Today's workout card
    if (!wk) {
      const empty = el("div", { class: "card" });
      empty.appendChild(el("h3", {}, "No workout planned today"));
      empty.appendChild(el("p", { class: "muted" }, "Plan one for today, or visit the calendar to plan ahead."));
      const row = el("div", { class: "row" });
      row.appendChild(btn("Plan today's workout", () => openDayEditor(tk), "primary"));
      row.appendChild(btn("Apply a template", () => switchView("settings")));
      empty.appendChild(row);
      root.appendChild(empty);
    } else {
      root.appendChild(renderWorkoutCard(tk, wk, true));
    }

    // Upcoming preview
    const upcoming = el("div", { class: "card" });
    upcoming.appendChild(el("h3", {}, "Next 7 days"));
    const list = el("div", { class: "stack" });
    for (let i = 1; i <= 7; i++) {
      const k = dateKey(addDays(parseKey(tk), i));
      const w = getWorkout(k);
      const row = el("div", { class: "spread" }, [
        el("div", {}, [
          el("strong", {}, formatDateShort(k) + " · "),
          el("span", { class: w ? "" : "muted" }, w ? w.title : "Rest / unplanned"),
        ]),
        el("div", {}, w ? [pillFor(w.focus)] : []),
      ]);
      row.style.cursor = "pointer";
      row.onclick = () => openDayEditor(k);
      list.appendChild(row);
    }
    upcoming.appendChild(list);
    root.appendChild(upcoming);

    return root;
  }

  function statBox(v, l) {
    const s = el("div", { class: "stat" });
    s.appendChild(el("div", { class: "v" }, String(v)));
    s.appendChild(el("div", { class: "l" }, l));
    return s;
  }

  function btn(label, onClick, variant) {
    const b = el("button", { class: `btn ${variant || ""}` }, label);
    b.onclick = onClick;
    return b;
  }

  function pillFor(focus) {
    return el("span", { class: `pill ${focus || ""}` }, HX.categoryLabel(focus) || focus || "");
  }

  function computeStreak() {
    let s = 0;
    let cursor = parseKey(todayKey());
    for (let i = 0; i < 365; i++) {
      const k = dateKey(cursor);
      const w = state.schedule[k];
      if (w && w.completed) s++;
      else if (i === 0) {
        // today not done yet — that's OK, look at yesterday
      } else {
        break;
      }
      cursor = addDays(cursor, -1);
    }
    return s;
  }

  // Render a single workout card (used in Today view + day editor preview)
  function renderWorkoutCard(key, wk, allowComplete) {
    const card = el("div", { class: "card" });
    const head = el("div", { class: "spread" }, [
      el("div", {}, [el("h3", {}, wk.title), pillFor(wk.focus)]),
      el("div", { class: "row" }, [
        btn("Edit", () => openDayEditor(key), "small"),
      ]),
    ]);
    card.appendChild(head);

    if (!wk.items.length) {
      card.appendChild(el("p", { class: "muted" }, "No items in this workout yet."));
    } else {
      const list = el("div");
      wk.items.forEach((it, idx) => {
        const ex = HX.findExercise(it.exerciseId);
        const item = el("div", { class: "wk-item" });
        const headRow = el("div", { class: "wk-head" }, [
          el("div", { class: "wk-name" }, [
            el("span", {}, ex ? ex.name : it.exerciseId),
            " ",
            ex ? el("span", { class: `pill ${ex.category}` }, HX.categoryLabel(ex.category)) : null,
          ].filter(Boolean)),
          el("div", { class: "muted", style: "font-size:12px;" }, summariseItem(it)),
        ]);
        item.appendChild(headRow);
        if (it.notes) item.appendChild(el("div", { class: "muted", style: "margin-top:4px;font-size:13px;" }, it.notes));

        // Logging row when allowed
        if (allowComplete && !wk.completed) {
          const logRow = el("div", { class: "row", style: "margin-top:8px;" });
          logRow.appendChild(makeNumberField("Sets done", it.actualSets ?? it.sets, v => { it.actualSets = v; setWorkout(key, wk); }));
          logRow.appendChild(makeNumberField("Reps done", it.actualReps ?? it.reps, v => { it.actualReps = v; setWorkout(key, wk); }));
          logRow.appendChild(makeNumberField(`Weight (${displayUnit()})`, it.actualWeight ?? kgToDisplayWeight(it.weightKg), v => {
            it.actualWeight = v;
            setWorkout(key, wk);
          }));
          item.appendChild(logRow);
        }
        list.appendChild(item);
      });
      card.appendChild(list);
    }

    if (allowComplete) {
      const actions = el("div", { class: "row", style: "margin-top:12px;" });
      if (wk.completed) {
        actions.appendChild(el("span", { class: "pill done" }, `Completed ${wk.completedAt ? formatDateShort(wk.completedAt) : ""}`));
        actions.appendChild(btn("Mark incomplete", () => {
          wk.completed = false; wk.completedAt = null; setWorkout(key, wk); render();
        }));
      } else {
        actions.appendChild(btn("Mark complete & log", () => {
          completeWorkout(key);
        }, "primary"));
      }
      card.appendChild(actions);
    }
    return card;
  }

  function summariseItem(it) {
    const parts = [];
    if (it.sets != null) parts.push(`${it.sets} sets`);
    if (it.reps != null) parts.push(`${it.reps} reps`);
    if (it.weightKg != null && it.weightKg !== 0) parts.push(fmtWeight(it.weightKg));
    if (it.distanceM != null) parts.push(fmtDistance(it.distanceM));
    if (it.distanceKm != null) parts.push(`${it.distanceKm} km`);
    if (it.timeSec != null) parts.push(fmtTime(it.timeSec));
    return parts.join(" · ") || "—";
  }

  function makeNumberField(label, value, onChange) {
    const wrap = el("div", { class: "field" });
    wrap.appendChild(el("label", {}, label));
    const input = el("input", { type: "number", step: "0.5", value: value ?? "" });
    input.oninput = () => onChange(input.value === "" ? null : Number(input.value));
    wrap.appendChild(input);
    return wrap;
  }

  function completeWorkout(key) {
    const wk = getWorkout(key);
    if (!wk) return;
    wk.completed = true;
    wk.completedAt = key;
    // Roll any logged actuals into records
    wk.items.forEach(it => {
      const entry = {
        date: key,
        sets: it.actualSets ?? it.sets ?? null,
        reps: it.actualReps ?? it.reps ?? null,
        weightKg: it.actualWeight != null
          ? (state.settings.units === "lbs" ? +(it.actualWeight / 2.20462).toFixed(1) : it.actualWeight)
          : (it.weightKg ?? null),
        distanceM: it.distanceM ?? null,
        distanceKm: it.distanceKm ?? null,
        timeSec: it.timeSec ?? null,
        notes: it.notes || "",
      };
      ensureRecord(it.exerciseId, entry);
    });
    setWorkout(key, wk);
    toast("Workout logged. Nice work.", "good");
    render();
  }

  // ---------- CALENDAR view ----------
  let calCursor = (() => { const d = new Date(); d.setDate(1); return d; })();

  function renderCalendar() {
    const root = el("div");
    const controls = el("div", { class: "cal-controls" });
    controls.appendChild(el("h2", {}, calCursor.toLocaleDateString(undefined, { month: "long", year: "numeric" })));
    const navRow = el("div", { class: "row" });
    navRow.appendChild(btn("‹", () => { calCursor.setMonth(calCursor.getMonth() - 1); render(); }));
    navRow.appendChild(btn("Today", () => { calCursor = new Date(); calCursor.setDate(1); render(); }));
    navRow.appendChild(btn("›", () => { calCursor.setMonth(calCursor.getMonth() + 1); render(); }));
    controls.appendChild(navRow);
    root.appendChild(controls);

    const card = el("div", { class: "card" });
    const grid = el("div", { class: "cal-grid" });
    const weekStart = state.settings.weekStartsOn;
    const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    for (let i = 0; i < 7; i++) {
      grid.appendChild(el("div", { class: "cal-head" }, dayLabels[(weekStart + i) % 7]));
    }

    // Build month grid
    const firstOfMonth = new Date(calCursor.getFullYear(), calCursor.getMonth(), 1);
    const offset = (firstOfMonth.getDay() - weekStart + 7) % 7;
    const start = addDays(firstOfMonth, -offset);
    for (let i = 0; i < 42; i++) {
      const d = addDays(start, i);
      const k = dateKey(d);
      const inMonth = d.getMonth() === calCursor.getMonth();
      const isToday = k === todayKey();
      const wk = state.schedule[k];

      const cell = el("div", { class: "cal-day" + (inMonth ? "" : " muted") + (isToday ? " today" : "") });
      cell.appendChild(el("div", { class: "num" }, String(d.getDate())));
      if (wk) {
        const tag = el("div", { class: "tag" + (wk.completed ? " completed" : "") }, wk.title.replace(/^W\d+\s\w+\s·\s/, ""));
        cell.appendChild(tag);
        const dot = el("div", { class: "dot" });
        dot.style.background = wk.completed ? "var(--good)" : focusColor(wk.focus);
        cell.appendChild(dot);
      }
      // Race date marker
      if (state.settings.raceDate === k) {
        const tag = el("div", { class: "tag" }, "🏁 Race day");
        tag.style.background = "var(--accent)";
        tag.style.color = "white";
        cell.appendChild(tag);
      }
      cell.onclick = () => openDayEditor(k);
      grid.appendChild(cell);
    }
    card.appendChild(grid);
    root.appendChild(card);

    // Quick legend
    const legend = el("div", { class: "card" });
    legend.appendChild(el("h3", {}, "Click any day to plan or edit a workout"));
    legend.appendChild(el("p", { class: "muted" },
      "Tip: apply a template in Settings to auto-fill the calendar with a structured plan anchored to your race date."));
    root.appendChild(legend);

    return root;
  }

  function focusColor(f) {
    return ({
      upper:  "#7dd3fc", lower: "#c4b5fd", cardio: "#34d399",
      core:   "#fbbf24", mobility: "#f9a8d4", hyrox: "#ff5a1f",
    })[f] || "#98a2b3";
  }

  // ---------- DAY EDITOR (modal) ----------
  function openDayEditor(key) {
    const root = el("div");
    const wk = getWorkout(key) || { title: "", focus: "upper", items: [], completed: false };
    let working = JSON.parse(JSON.stringify(wk)); // edit a copy

    function rebuild() {
      clear(root);
      root.appendChild(el("h2", {}, formatDateLong(key)));

      const titleField = el("div", { class: "field" });
      titleField.appendChild(el("label", {}, "Workout title"));
      const titleInput = el("input", { type: "text", value: working.title, placeholder: "e.g. Upper Body Strength" });
      titleInput.oninput = () => working.title = titleInput.value;
      titleField.appendChild(titleInput);
      root.appendChild(titleField);

      const focusField = el("div", { class: "field" });
      focusField.appendChild(el("label", {}, "Focus"));
      const sel = el("select");
      ["upper", "lower", "cardio", "core", "mobility", "hyrox"].forEach(c => {
        const o = el("option", { value: c }, HX.categoryLabel(c));
        if (working.focus === c) o.selected = true;
        sel.appendChild(o);
      });
      sel.onchange = () => working.focus = sel.value;
      focusField.appendChild(sel);
      root.appendChild(focusField);

      // Items list
      root.appendChild(el("h3", { style: "margin-top:16px;" }, "Items"));
      const itemsHost = el("div");
      working.items.forEach((it, idx) => {
        itemsHost.appendChild(renderItemEditor(working, it, idx, rebuild));
      });
      root.appendChild(itemsHost);

      // Add item
      const addRow = el("div", { class: "row", style: "margin-top:10px;" });
      const exSel = el("select");
      exSel.appendChild(el("option", { value: "" }, "+ Add exercise…"));
      ["upper", "lower", "cardio", "core", "mobility", "hyrox"].forEach(cat => {
        const grp = document.createElement("optgroup");
        grp.label = HX.categoryLabel(cat);
        HX.exercisesByCategory(cat).forEach(ex => {
          grp.appendChild(el("option", { value: ex.id }, ex.name));
        });
        exSel.appendChild(grp);
      });
      exSel.onchange = () => {
        const id = exSel.value;
        if (!id) return;
        const ex = HX.findExercise(id);
        const def = ex.defaults || {};
        working.items.push(Object.assign({ exerciseId: id, notes: "" }, def));
        exSel.value = "";
        rebuild();
      };
      addRow.appendChild(exSel);
      root.appendChild(addRow);

      // Templates quick-pick (suggest a workout for this day from a built-in)
      const suggestRow = el("div", { class: "row", style: "margin-top:10px;" });
      suggestRow.appendChild(btn("Quick: Upper", () => quickFill("upper")));
      suggestRow.appendChild(btn("Quick: Lower", () => quickFill("lower")));
      suggestRow.appendChild(btn("Quick: Easy Run", () => quickFill("cardio")));
      suggestRow.appendChild(btn("Quick: Hyrox Stations", () => quickFill("hyrox")));
      root.appendChild(suggestRow);

      // Modal actions
      const actions = el("div", { class: "modal-actions" });
      if (state.schedule[key]) {
        actions.appendChild(btn("Delete day", () => {
          if (confirm("Delete this day's workout?")) {
            deleteWorkout(key); closeModal(); render();
          }
        }, "danger"));
      }
      actions.appendChild(btn("Cancel", closeModal));
      actions.appendChild(btn("Save", () => {
        if (!working.title) working.title = HX.categoryLabel(working.focus);
        setWorkout(key, working);
        closeModal();
        render();
        toast("Saved.", "good");
      }, "primary"));
      root.appendChild(actions);

      function quickFill(focus) {
        working.focus = focus;
        if (!working.title) working.title = HX.categoryLabel(focus);
        const samples = ({
          upper:  ["push-up", "bench-press", "db-row", "overhead-press"],
          lower:  ["back-squat", "rdl", "walking-lunge", "deadbug"],
          cardio: ["easy-run"],
          hyrox:  ["hyrox-station-blocks", "compromised-running"],
        })[focus] || [];
        samples.forEach(id => {
          const ex = HX.findExercise(id);
          if (ex) working.items.push(Object.assign({ exerciseId: id, notes: "" }, ex.defaults || {}));
        });
        rebuild();
      }
    }
    rebuild();
    openModal(root);
  }

  function renderItemEditor(working, it, idx, rebuild) {
    const ex = HX.findExercise(it.exerciseId);
    const item = el("div", { class: "wk-item" });
    const head = el("div", { class: "wk-head" }, [
      el("div", { class: "wk-name" }, ex ? ex.name : it.exerciseId),
      el("button", { class: "btn small danger" }, "Remove"),
    ]);
    head.querySelector("button").onclick = () => { working.items.splice(idx, 1); rebuild(); };
    item.appendChild(head);

    const grid = el("div", { class: "inline-fields" });
    const num = (label, key, step) => {
      const f = el("div", {});
      f.appendChild(el("label", {}, label));
      const i = el("input", { type: "number", step: step || "1", value: it[key] ?? "" });
      i.oninput = () => it[key] = i.value === "" ? null : Number(i.value);
      f.appendChild(i);
      return f;
    };
    grid.appendChild(num("Sets", "sets"));
    grid.appendChild(num("Reps", "reps"));
    grid.appendChild(num(`Weight (kg)`, "weightKg", "0.5"));
    grid.appendChild(num("Distance (m)", "distanceM"));
    grid.appendChild(num("Distance (km)", "distanceKm", "0.1"));
    grid.appendChild(num("Time (sec)", "timeSec"));
    item.appendChild(grid);

    const notes = el("textarea", { placeholder: "Notes (optional)" });
    notes.value = it.notes || "";
    notes.oninput = () => it.notes = notes.value;
    item.appendChild(notes);

    return item;
  }

  // ---------- LIBRARY view ----------
  let libFilter = "all";

  function renderLibrary() {
    const root = el("div");

    const intro = el("div", { class: "card" });
    intro.appendChild(el("h2", {}, "Exercise Library"));
    intro.appendChild(el("p", { class: "muted" },
      "New to Hyrox? Start with the 8 race stations below. Tap any exercise for cues, defaults, and (if added) a video link."));
    root.appendChild(intro);

    // Filters
    const filterRow = el("div", { class: "lib-filters" });
    const cats = [["all", "All"], ["hyrox-stations", "Hyrox Stations"]]
      .concat(["hyrox", "upper", "lower", "cardio", "core", "mobility"].map(c => [c, HX.categoryLabel(c)]));
    cats.forEach(([k, label]) => {
      const b = el("button", { class: "btn small" + (libFilter === k ? " primary" : "") }, label);
      b.onclick = () => { libFilter = k; render(); };
      filterRow.appendChild(b);
    });
    root.appendChild(filterRow);

    // Hyrox stations always grouped first when "all" or "hyrox-stations"
    if (libFilter === "all" || libFilter === "hyrox-stations") {
      root.appendChild(renderStationsCard());
    }

    if (libFilter !== "hyrox-stations") {
      const grid = el("div", { class: "exercise-grid" });
      const list = libFilter === "all"
        ? HX.EXERCISES
        : HX.EXERCISES.filter(e => e.category === libFilter);
      list.forEach(ex => grid.appendChild(renderExerciseCard(ex)));
      root.appendChild(grid);
    }

    return root;
  }

  function renderStationsCard() {
    const card = el("div", { class: "card" });
    card.appendChild(el("h3", {}, "Hyrox Stations (race order)"));
    card.appendChild(el("p", { class: "sub" },
      `Targets shown for your settings: ${state.settings.division}/${state.settings.gender} · ${displayUnit()}. Override per-station in Settings.`));
    HX.STATIONS.forEach(s => {
      const t = stationTarget(s);
      const meta = [];
      if (t.distanceM != null) meta.push(fmtDistance(t.distanceM));
      if (t.reps != null) meta.push(`${t.reps} reps`);
      if (t.weightKg != null) meta.push(fmtWeight(t.weightKg));
      if (t.weightKgEach != null) meta.push(`2 × ${fmtWeight(t.weightKgEach)}`);
      if (t.targetHeightFt != null) meta.push(`${t.targetHeightFt} ft target`);

      const row = el("div", { class: "station-line" });
      row.appendChild(el("div", { class: "idx" }, String(s.order)));
      row.appendChild(el("div", {}, [
        el("div", { html: `<strong>${s.name}</strong>` }),
        el("div", { class: "meta" }, meta.join(" · ")),
      ]));
      const view = el("button", { class: "btn small" }, "Details");
      view.onclick = () => openStationDetail(s);
      row.appendChild(view);
      card.appendChild(row);
    });
    return card;
  }

  function renderExerciseCard(ex) {
    const c = el("div", { class: "exercise-card" });
    const svg = el("div", { class: "svg-wrap", html: HXSVG.forExercise(ex) });
    c.appendChild(svg);
    c.appendChild(el("div", { class: "ex-name" }, ex.name));
    c.appendChild(el("div", { class: "ex-sub" }, HX.categoryLabel(ex.category)));
    c.onclick = () => openExerciseDetail(ex);
    return c;
  }

  function openExerciseDetail(ex) {
    const root = el("div");
    root.appendChild(el("h2", {}, ex.name));
    root.appendChild(el("div", {}, [pillFor(ex.category)]));
    root.appendChild(el("div", { class: "svg-wrap", style: "margin:12px 0; padding:18px;", html: HXSVG.forExercise(ex) }));
    root.appendChild(el("p", {}, ex.desc));

    const def = ex.defaults || {};
    const defLines = [];
    if (def.sets) defLines.push(`${def.sets} sets`);
    if (def.reps) defLines.push(`${def.reps} reps`);
    if (def.weightKg) defLines.push(fmtWeight(def.weightKg));
    if (def.distanceKm) defLines.push(`${def.distanceKm} km`);
    if (def.distanceM) defLines.push(`${def.distanceM} m`);
    if (def.timeSec) defLines.push(fmtTime(def.timeSec));
    if (defLines.length) root.appendChild(el("p", { class: "muted" }, "Beginner default: " + defLines.join(" · ")));

    // Media (admin-added)
    const m = state.media[ex.id] || {};
    if (m.imageUrl) {
      const img = el("img", { src: m.imageUrl, style: "max-width:100%;border-radius:8px;margin-top:8px;" });
      root.appendChild(img);
    }
    if (m.videoUrl) {
      const v = embedVideo(m.videoUrl);
      if (v) root.appendChild(v);
    }
    if (m.notes) root.appendChild(el("p", {}, m.notes));

    // Admin editor
    if (state.settings.adminMode) {
      const adm = el("div", { class: "card", style: "margin-top:12px;" });
      adm.appendChild(el("h3", {}, "Admin: media for this exercise"));
      const fimg = el("input", { type: "url", placeholder: "Image URL" });
      fimg.value = m.imageUrl || "";
      const fvid = el("input", { type: "url", placeholder: "Video URL (YouTube watch URL or direct)" });
      fvid.value = m.videoUrl || "";
      const fno  = el("textarea", { placeholder: "Coaching notes (markdown not rendered)" });
      fno.value = m.notes || "";
      adm.appendChild(label("Image URL", fimg));
      adm.appendChild(label("Video URL", fvid));
      adm.appendChild(label("Notes", fno));
      const save = btn("Save media", () => {
        state.media[ex.id] = { imageUrl: fimg.value, videoUrl: fvid.value, notes: fno.value };
        saveState();
        toast("Saved.", "good");
        closeModal();
      }, "primary");
      adm.appendChild(save);
      root.appendChild(adm);
    }

    const actions = el("div", { class: "modal-actions" });
    actions.appendChild(btn("Close", closeModal));
    root.appendChild(actions);
    openModal(root);
  }

  function label(text, child) {
    const wrap = el("div", { class: "field" });
    wrap.appendChild(el("label", {}, text));
    wrap.appendChild(child);
    return wrap;
  }

  function embedVideo(url) {
    // YouTube watch URL → embed iframe
    const m = url.match(/[?&]v=([\w-]{6,})/) || url.match(/youtu\.be\/([\w-]{6,})/);
    if (m) {
      const id = m[1];
      return el("iframe", {
        src: `https://www.youtube.com/embed/${id}`,
        style: "width:100%;aspect-ratio:16/9;border:0;border-radius:8px;margin-top:8px;",
        allow: "accelerometer; autoplay; encrypted-media; picture-in-picture",
        allowfullscreen: true,
      });
    }
    if (/\.(mp4|webm)(\?|$)/i.test(url)) {
      const v = el("video", { src: url, controls: true, style: "width:100%;border-radius:8px;margin-top:8px;" });
      return v;
    }
    // Fallback: link
    const a = el("a", { href: url, target: "_blank", rel: "noopener" }, "Open video link");
    return a;
  }

  function openStationDetail(s) {
    const root = el("div");
    root.appendChild(el("h2", {}, `Station ${s.order}: ${s.name}`));
    root.appendChild(el("div", { class: "svg-wrap", style: "margin:12px 0; padding:18px;", html: HXSVG.forStation(s.id) }));
    const t = stationTarget(s);
    const meta = [];
    if (t.distanceM != null) meta.push(fmtDistance(t.distanceM));
    if (t.reps != null) meta.push(`${t.reps} reps`);
    if (t.weightKg != null) meta.push(fmtWeight(t.weightKg));
    if (t.weightKgEach != null) meta.push(`2 × ${fmtWeight(t.weightKgEach)}`);
    if (t.targetHeightFt != null) meta.push(`${t.targetHeightFt} ft target`);
    root.appendChild(el("p", { class: "muted" }, `Target (${state.settings.division}/${state.settings.gender}): ${meta.join(" · ")}`));
    root.appendChild(el("h3", {}, "Cues"));
    const ul = el("ul");
    s.cues.forEach(c => ul.appendChild(el("li", {}, c)));
    root.appendChild(ul);

    // Media (re-uses same media bucket keyed by station id)
    const m = state.media[s.id] || {};
    if (m.imageUrl) root.appendChild(el("img", { src: m.imageUrl, style: "max-width:100%;border-radius:8px;margin-top:8px;" }));
    if (m.videoUrl) {
      const v = embedVideo(m.videoUrl);
      if (v) root.appendChild(v);
    }
    if (m.notes) root.appendChild(el("p", {}, m.notes));

    if (state.settings.adminMode) {
      const adm = el("div", { class: "card", style: "margin-top:12px;" });
      adm.appendChild(el("h3", {}, "Admin: media for this station"));
      const fimg = el("input", { type: "url", placeholder: "Image URL" }); fimg.value = m.imageUrl || "";
      const fvid = el("input", { type: "url", placeholder: "Video URL" }); fvid.value = m.videoUrl || "";
      const fno  = el("textarea", { placeholder: "Coaching notes" }); fno.value = m.notes || "";
      adm.appendChild(label("Image URL", fimg));
      adm.appendChild(label("Video URL", fvid));
      adm.appendChild(label("Notes", fno));
      adm.appendChild(btn("Save media", () => {
        state.media[s.id] = { imageUrl: fimg.value, videoUrl: fvid.value, notes: fno.value };
        saveState(); toast("Saved.", "good"); closeModal();
      }, "primary"));
      root.appendChild(adm);
    }

    const actions = el("div", { class: "modal-actions" });
    actions.appendChild(btn("Close", closeModal));
    root.appendChild(actions);
    openModal(root);
  }

  // ---------- RECORDS view ----------
  function renderRecords() {
    const root = el("div");
    const head = el("div", { class: "card" });
    head.appendChild(el("h2", {}, "Personal Records"));
    head.appendChild(el("p", { class: "muted" },
      "Each completed workout adds entries here. PRs are the heaviest weight, longest distance, or fastest time per exercise."));
    root.appendChild(head);

    const ids = Object.keys(state.records);
    if (!ids.length) {
      const empty = el("div", { class: "card" });
      empty.appendChild(el("p", { class: "muted" }, "No records yet — complete a workout to start tracking."));
      root.appendChild(empty);
      return root;
    }

    ids.sort((a, b) => {
      const ea = HX.findExercise(a), eb = HX.findExercise(b);
      return (ea?.name || a).localeCompare(eb?.name || b);
    });

    ids.forEach(id => {
      const ex = HX.findExercise(id);
      const entries = state.records[id];
      const card = el("div", { class: "card" });
      card.appendChild(el("h3", {}, ex ? ex.name : id));
      const prs = computePRs(entries);
      const prRow = el("div", { class: "muted", style: "font-size:13px;margin-bottom:8px;" });
      const bits = [];
      if (prs.maxWeightKg != null) bits.push(`Heaviest: ${fmtWeight(prs.maxWeightKg)}`);
      if (prs.maxDistanceM != null) bits.push(`Longest: ${fmtDistance(prs.maxDistanceM)}`);
      if (prs.minTimeSec != null) bits.push(`Fastest: ${fmtTime(prs.minTimeSec)}`);
      if (prs.totalSessions) bits.push(`${prs.totalSessions} session${prs.totalSessions === 1 ? "" : "s"}`);
      prRow.textContent = bits.join(" · ");
      card.appendChild(prRow);

      // Mini bar chart of weights over time (if any)
      const weighted = entries.filter(e => e.weightKg != null && e.weightKg > 0);
      if (weighted.length > 1) {
        const max = Math.max(...weighted.map(e => e.weightKg));
        const chart = el("div", { class: "bar-chart" });
        weighted.slice(-20).forEach(e => {
          const b = el("div", { class: "bar", title: `${formatDateShort(e.date)} · ${fmtWeight(e.weightKg)}` });
          b.style.height = `${(e.weightKg / max) * 100}%`;
          chart.appendChild(b);
        });
        card.appendChild(chart);
      }

      // Recent entries
      const recent = entries.slice().reverse().slice(0, 6);
      recent.forEach(e => {
        const row = el("div", { class: "record-row" }, [
          el("div", {}, formatDateShort(e.date)),
          el("div", { class: "muted" }, summariseItem(e)),
        ]);
        card.appendChild(row);
      });
      root.appendChild(card);
    });

    return root;
  }

  function computePRs(entries) {
    const r = { maxWeightKg: null, maxDistanceM: null, minTimeSec: null, totalSessions: entries.length };
    entries.forEach(e => {
      if (e.weightKg != null && (r.maxWeightKg == null || e.weightKg > r.maxWeightKg)) r.maxWeightKg = e.weightKg;
      const m = e.distanceM ?? (e.distanceKm ? e.distanceKm * 1000 : null);
      if (m != null && (r.maxDistanceM == null || m > r.maxDistanceM)) r.maxDistanceM = m;
      if (e.timeSec != null && (r.minTimeSec == null || e.timeSec < r.minTimeSec)) r.minTimeSec = e.timeSec;
    });
    return r;
  }

  // ---------- SETTINGS view ----------
  function renderSettings() {
    const root = el("div");

    // Profile / race
    const profile = el("div", { class: "card" });
    profile.appendChild(el("h2", {}, "Settings"));

    const grid = el("div", { class: "row" });

    // Units
    grid.appendChild(makeSelectField("Units", state.settings.units,
      [["kg", "Kilograms (Hyrox standard)"], ["lbs", "Pounds"]],
      v => { state.settings.units = v; saveState(); render(); }));
    // Division
    grid.appendChild(makeSelectField("Division", state.settings.division,
      [["open", "Open"], ["pro", "Pro"]],
      v => { state.settings.division = v; saveState(); render(); }));
    // Gender (for default station weights)
    grid.appendChild(makeSelectField("Gender (default weights)", state.settings.gender,
      [["male", "Male"], ["female", "Female"]],
      v => { state.settings.gender = v; saveState(); render(); }));
    // Week starts on
    grid.appendChild(makeSelectField("Week starts on", String(state.settings.weekStartsOn),
      [["1", "Monday"], ["0", "Sunday"]],
      v => { state.settings.weekStartsOn = Number(v); saveState(); render(); }));

    profile.appendChild(grid);

    // Race date
    const rdField = el("div", { class: "field", style: "margin-top:10px;" });
    rdField.appendChild(el("label", {}, "Race date"));
    const rd = el("input", { type: "date", value: state.settings.raceDate || "" });
    rd.oninput = () => { state.settings.raceDate = rd.value || null; saveState(); render(); };
    rdField.appendChild(rd);
    profile.appendChild(rdField);

    // Admin mode toggle
    const adminRow = el("div", { class: "field" });
    const ck = el("input", { type: "checkbox" });
    ck.checked = !!state.settings.adminMode;
    ck.onchange = () => { state.settings.adminMode = ck.checked; saveState(); render(); };
    const adminLabel = el("label", { style: "display:flex;align-items:center;gap:8px;" }, [ck, document.createTextNode("Admin mode (show fields to add image / video URLs to exercises and stations)")]);
    adminRow.appendChild(adminLabel);
    profile.appendChild(adminRow);

    root.appendChild(profile);

    // Templates
    const tplCard = el("div", { class: "card" });
    tplCard.appendChild(el("h3", {}, "Training templates"));
    tplCard.appendChild(el("p", { class: "sub" },
      "Apply a structured plan to your calendar. The plan ends ON your race date — set it above first. Existing days will be overwritten only if you confirm."));
    Object.entries(HX.TEMPLATES).forEach(([key, tpl]) => {
      const row = el("div", { class: "spread" }, [
        el("div", {}, [
          el("strong", {}, tpl.name),
          el("span", { class: "muted", style: "margin-left:8px;font-size:12px;" }, `${tpl.weeks} week${tpl.weeks === 1 ? "" : "s"}`),
        ]),
        el("div", { class: "row" }, [
          btn("Apply", () => applyTemplate(key), "primary"),
        ]),
      ]);
      row.style.padding = "8px 0";
      row.style.borderBottom = "1px dashed var(--line)";
      tplCard.appendChild(row);
    });
    if (state.settings.activeTemplate) {
      tplCard.appendChild(el("p", { class: "muted", style: "margin-top:10px;" },
        `Active template: ${HX.TEMPLATES[state.settings.activeTemplate]?.name || state.settings.activeTemplate}, anchored ${state.settings.templateAnchorDate}.`));
    }
    root.appendChild(tplCard);

    // Station overrides
    const stCard = el("div", { class: "card" });
    stCard.appendChild(el("h3", {}, "Station overrides"));
    stCard.appendChild(el("p", { class: "sub" },
      "Customize default weights / distances / reps for any station. Leave blank to use the official default for your division/gender."));
    HX.STATIONS.forEach(s => {
      const t = stationTarget(s);
      const ov = state.settings.stationOverrides[s.id] || {};
      const block = el("div", { style: "border-top:1px solid var(--line);padding:10px 0;" });
      block.appendChild(el("strong", {}, s.name));
      const fields = el("div", { class: "inline-fields", style: "margin-top:6px;" });
      const fns = [
        ["Distance (m)", "distanceM"],
        ["Reps", "reps"],
        ["Weight (kg)", "weightKg"],
        ["Weight each (kg)", "weightKgEach"],
        ["Target ht (ft)", "targetHeightFt"],
      ];
      fns.forEach(([lab, key]) => {
        const f = el("div", {});
        f.appendChild(el("label", {}, lab));
        const i = el("input", { type: "number", step: "0.5", value: ov[key] ?? "" , placeholder: String(t[key] ?? "") });
        i.oninput = () => {
          if (i.value === "") delete ov[key];
          else ov[key] = Number(i.value);
          state.settings.stationOverrides[s.id] = ov;
          saveState();
        };
        f.appendChild(i);
        fields.appendChild(f);
      });
      block.appendChild(fields);
      stCard.appendChild(block);
    });
    root.appendChild(stCard);

    // Data management
    const dataCard = el("div", { class: "card" });
    dataCard.appendChild(el("h3", {}, "Data"));
    dataCard.appendChild(el("p", { class: "sub" },
      "All data is stored in this browser only. Export to a file before clearing your browser, switching devices, or sharing your plan."));
    const dRow = el("div", { class: "row" });
    dRow.appendChild(btn("Export JSON", exportData));
    dRow.appendChild(btn("Import JSON", importData));
    dRow.appendChild(btn("Reset all data", () => {
      if (confirm("Erase all settings, schedule, records, and media URLs? This cannot be undone.")) {
        state = defaultState();
        saveState();
        render();
        toast("Reset complete.", "good");
      }
    }, "danger"));
    dataCard.appendChild(dRow);
    root.appendChild(dataCard);

    return root;
  }

  function makeSelectField(label, value, options, onChange) {
    const wrap = el("div", { class: "field" });
    wrap.appendChild(el("label", {}, label));
    const sel = el("select");
    options.forEach(([v, l]) => {
      const o = el("option", { value: v }, l);
      if (String(v) === String(value)) o.selected = true;
      sel.appendChild(o);
    });
    sel.onchange = () => onChange(sel.value);
    wrap.appendChild(sel);
    return wrap;
  }

  // ---------- Templates ----------
  function applyTemplate(key) {
    const tpl = HX.TEMPLATES[key];
    if (!tpl) return;
    let anchorDate;
    if (state.settings.raceDate && key === "race-week") {
      // Race-week ends on race day — anchor 6 days before race
      anchorDate = dateKey(addDays(parseKey(state.settings.raceDate), -6));
    } else if (state.settings.raceDate) {
      // Multi-week templates end on race day — anchor (weeks*7 - 1) days before
      const totalDays = tpl.weeks * 7;
      anchorDate = dateKey(addDays(parseKey(state.settings.raceDate), -(totalDays - 1)));
    } else {
      // No race date set — anchor today
      anchorDate = todayKey();
    }

    const weeks = tpl.build();
    const collisions = [];
    weeks.forEach((week, wi) => {
      week.forEach((wkObj, di) => {
        const k = dateKey(addDays(parseKey(anchorDate), wi * 7 + di));
        if (state.schedule[k]) collisions.push(k);
      });
    });

    if (collisions.length) {
      const ok = confirm(`This template will overwrite ${collisions.length} existing day${collisions.length === 1 ? "" : "s"}.\n\nProceed?`);
      if (!ok) return;
    }

    weeks.forEach((week, wi) => {
      week.forEach((wkObj, di) => {
        const k = dateKey(addDays(parseKey(anchorDate), wi * 7 + di));
        // Deep clone so future template runs don't share references
        state.schedule[k] = JSON.parse(JSON.stringify({
          title: wkObj.title,
          focus: wkObj.focus,
          items: wkObj.items,
          completed: false,
          completedAt: null,
        }));
      });
    });
    state.settings.activeTemplate = key;
    state.settings.templateAnchorDate = anchorDate;
    saveState();
    toast(`Applied "${tpl.name}" starting ${anchorDate}.`, "good");
    render();
  }

  // ---------- Export / Import ----------
  function exportData() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = el("a", { href: url, download: `hyrox-trainer-${todayKey()}.json` });
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
  function importData() {
    const input = el("input", { type: "file", accept: "application/json" });
    input.onchange = () => {
      const f = input.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!confirm("Importing will REPLACE all current data. Continue?")) return;
          state = Object.assign(defaultState(), parsed, {
            settings: Object.assign(defaultState().settings, parsed.settings || {}),
          });
          saveState();
          render();
          toast("Imported.", "good");
        } catch (e) {
          toast("Could not parse file.", "bad");
        }
      };
      reader.readAsText(f);
    };
    input.click();
  }

  // ---------- Wire up ----------
  document.querySelectorAll(".tab").forEach(t => {
    t.onclick = () => switchView(t.dataset.view);
  });
  $("#exportLink").onclick = (e) => { e.preventDefault(); exportData(); };
  $("#importLink").onclick = (e) => { e.preventDefault(); importData(); };
  // Initial view from hash
  const hashView = (location.hash || "#today").slice(1);
  switchView(VIEWS.includes(hashView) ? hashView : "today");
})();
