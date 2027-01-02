(function () {
  "use strict";

  const STORAGE_KEY = "calypso_qa_bugs_v1";
  const STATUSES = [
    { id: "ungeprueft", label: "Ungeprüft" },
    { id: "ok", label: "OK" },
    { id: "klein", label: "Kleiner Bug" },
    { id: "schwer", label: "Schwerer Bug" }
  ];
  const TAGS = ["Steuerung", "Grafik/UI", "Kollision/Physik", "Restart/Game Over", "Sound", "Lag/FPS", "Vollbild/Größe", "Absturz"];
  const FILTERS = [
    { id: "alle", label: "Alle" },
    { id: "ungeprueft", label: "Ungeprüft" },
    { id: "ok", label: "OK" },
    { id: "bugs", label: "Hat Bugs" },
    { id: "kritisch", label: "Kritisch" }
  ];

  const catalog = (window.CalypsoCatalog && window.CalypsoCatalog.games) || [];
  const frame = document.getElementById("gameFrame");
  const gameList = document.getElementById("gameList");
  const search = document.getElementById("search");
  const filtersEl = document.getElementById("filters");
  const progressEl = document.getElementById("progress");
  const saveBadge = document.getElementById("saveBadge");
  const gameTitle = document.getElementById("gameTitle");
  const statusPills = document.getElementById("statusPills");
  const tagPills = document.getElementById("tagPills");
  const bugText = document.getElementById("bugText");
  const bugSeverity = document.getElementById("bugSeverity");
  const bugList = document.getElementById("bugList");
  const shotStatus = document.getElementById("shotStatus");
  const consolePanel = document.getElementById("consolePanel");
  const consoleLog = document.getElementById("consoleLog");
  const errorBadge = document.getElementById("errorBadge");
  const stageWrap = document.getElementById("stageWrap");

  let state = loadLocal();
  let currentId = catalog[0] ? catalog[0].id : null;
  let filter = "alle";
  let query = "";
  let selectedTags = [];
  let pendingShot = "";
  let mobile = false;
  let errors = [];
  let persistTimer = 0;
  let localApi = false;

  function emptyGame() {
    return { status: "ungeprueft", bugs: [] };
  }

  function gameState(id) {
    if (!state.games[id]) state.games[id] = emptyGame();
    if (!Array.isArray(state.games[id].bugs)) state.games[id].bugs = [];
    return state.games[id];
  }

  function loadLocal() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed && typeof parsed === "object" && parsed.games && typeof parsed.games === "object") return parsed;
    } catch {}
    return { games: {} };
  }

  function saveLocal() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
  }

  function markdownOf(data) {
    const lines = ["# QA-Fehlerbericht", ""];
    for (const game of catalog) {
      const row = (data.games && data.games[game.id]) || emptyGame();
      lines.push("## " + game.title + " (" + game.id + ") — " + (row.status || "ungeprueft"));
      for (const bug of row.bugs || []) {
        lines.push("- [" + (bug.resolved ? "x" : " ") + "] " + (bug.severity || "klein") + " · " + (bug.tags || []).join(", ") + " · " + (bug.text || ""));
      }
      lines.push("");
    }
    return lines.join("\n");
  }

  function download(name, text, type) {
    const blob = new Blob([text], { type: type || "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 500);
  }

  function persist() {
    saveLocal();
    saveBadge.textContent = localApi ? "Lokal gespeichert" : "Nur lokal im Browser";
    if (!localApi) return;
    clearTimeout(persistTimer);
    persistTimer = setTimeout(() => {
      fetch("/api/qa-bugs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state })
      }).then((res) => {
        saveBadge.textContent = res.ok ? "Lokal gespeichert" : "Nur lokal im Browser";
      }).catch(() => {
        saveBadge.textContent = "Nur lokal im Browser";
      });
    }, 180);
  }

  function reviewedCount() {
    return catalog.filter((game) => {
      const status = gameState(game.id).status;
      return status && status !== "ungeprueft";
    }).length;
  }

  function openBugs() {
    return catalog.reduce((sum, game) => sum + gameState(game.id).bugs.filter((bug) => !bug.resolved).length, 0);
  }

  function matchesFilter(game) {
    const row = gameState(game.id);
    const open = row.bugs.filter((bug) => !bug.resolved);
    if (filter === "ungeprueft") return !row.status || row.status === "ungeprueft";
    if (filter === "ok") return row.status === "ok";
    if (filter === "bugs") return open.length > 0 || row.status === "klein" || row.status === "schwer";
    if (filter === "kritisch") return row.status === "schwer" || open.some((bug) => bug.severity === "schwer");
    return true;
  }

  function renderFilters() {
    filtersEl.innerHTML = "";
    FILTERS.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pill" + (filter === item.id ? " active" : "");
      btn.textContent = item.label;
      btn.addEventListener("click", () => { filter = item.id; renderFilters(); renderList(); });
      filtersEl.appendChild(btn);
    });
  }

  function renderList() {
    const q = query.trim().toLowerCase();
    gameList.innerHTML = "";
    catalog.filter((game) => matchesFilter(game) && (!q || game.title.toLowerCase().includes(q) || game.id.includes(q))).forEach((game) => {
      const row = gameState(game.id);
      const open = row.bugs.filter((bug) => !bug.resolved).length;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "game-item" + (game.id === currentId ? " active" : "");
      btn.innerHTML = '<img alt=""><div><strong></strong><small></small></div>';
      btn.querySelector("img").src = game.cover;
      btn.querySelector("strong").textContent = game.title;
      btn.querySelector("small").textContent = (STATUSES.find((s) => s.id === row.status) || STATUSES[0]).label + (open ? " · " + open + " offen" : "");
      btn.addEventListener("click", () => selectGame(game.id));
      gameList.appendChild(btn);
    });
    progressEl.textContent = reviewedCount() + " / " + catalog.length + " geprüft · " + openBugs() + " Bugs offen";
  }

  function renderStatus() {
    const row = gameState(currentId);
    statusPills.innerHTML = "";
    STATUSES.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pill" + (row.status === item.id ? " active" : "");
      btn.textContent = item.label;
      btn.addEventListener("click", () => { row.status = item.id; persist(); renderAll(); });
      statusPills.appendChild(btn);
    });
  }

  function renderTags() {
    tagPills.innerHTML = "";
    TAGS.forEach((tag) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pill" + (selectedTags.includes(tag) ? " active" : "");
      btn.textContent = tag;
      btn.addEventListener("click", () => {
        selectedTags = selectedTags.includes(tag) ? selectedTags.filter((item) => item !== tag) : selectedTags.concat(tag);
        renderTags();
      });
      tagPills.appendChild(btn);
    });
  }

  function renderBugs() {
    const row = gameState(currentId);
    bugList.innerHTML = "";
    row.bugs.forEach((bug) => {
      const el = document.createElement("article");
      el.className = "bug" + (bug.resolved ? " resolved" : "");
      const title = document.createElement("strong");
      title.textContent = (bug.severity === "schwer" ? "Schwerer Bug" : "Kleiner Bug") + (bug.resolved ? " · erledigt" : "");
      const meta = document.createElement("p");
      meta.className = "muted";
      meta.textContent = (bug.tags || []).join(", ") || "Ohne Kategorie";
      const text = document.createElement("p");
      text.textContent = bug.text || "";
      el.append(title, meta, text);
      if (bug.screenshot) {
        const img = document.createElement("img");
        img.src = bug.screenshot;
        img.alt = "Canvas-Screenshot";
        img.style.maxWidth = "100%";
        img.style.borderRadius = "8px";
        el.appendChild(img);
      }
      const actions = document.createElement("div");
      actions.className = "pills";
      const resolveBtn = document.createElement("button");
      resolveBtn.type = "button";
      resolveBtn.className = "pill";
      resolveBtn.textContent = bug.resolved ? "Wieder öffnen" : "Erledigt";
      resolveBtn.addEventListener("click", () => { bug.resolved = !bug.resolved; persist(); renderAll(); });
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "pill";
      delBtn.textContent = "Löschen";
      delBtn.addEventListener("click", () => {
        row.bugs = row.bugs.filter((item) => item.id !== bug.id);
        persist();
        renderAll();
      });
      actions.append(resolveBtn, delBtn);
      el.appendChild(actions);
      bugList.appendChild(el);
    });
  }

  function renderConsole() {
    consoleLog.textContent = errors.length ? errors.join("\n") : "Keine Fehler im aktuellen Spiel.";
    errorBadge.hidden = errors.length === 0;
    errorBadge.textContent = String(errors.length);
  }

  function renderAll() {
    const game = catalog.find((item) => item.id === currentId);
    gameTitle.textContent = game ? game.title : "Spiel";
    renderFilters();
    renderList();
    renderStatus();
    renderTags();
    renderBugs();
    renderConsole();
  }

  function pushError(message) {
    const line = new Date().toLocaleTimeString("de-DE") + " · " + message;
    errors.push(line);
    if (errors.length > 80) errors.shift();
    renderConsole();
  }

  function hookFrame() {
    try {
      const win = frame.contentWindow;
      if (!win || win.__calypsoQaHooked) return;
      win.__calypsoQaHooked = true;
      win.addEventListener("error", (event) => pushError(event.message || "Fensterfehler"));
      win.addEventListener("unhandledrejection", (event) => pushError(String(event.reason || "Promise abgelehnt")));
      const original = win.console && win.console.error;
      if (original) {
        win.console.error = function () {
          pushError(Array.from(arguments).map(String).join(" "));
          return original.apply(this, arguments);
        };
      }
    } catch (error) {
      pushError("Konsole konnte nicht verbunden werden: " + error.message);
    }
  }

  function selectGame(id) {
    currentId = id;
    selectedTags = [];
    pendingShot = "";
    shotStatus.textContent = "";
    errors = [];
    const game = catalog.find((item) => item.id === id);
    if (game) frame.src = game.playUrl;
    renderAll();
  }

  function step(delta) {
    const index = Math.max(0, catalog.findIndex((game) => game.id === currentId));
    const next = catalog[(index + delta + catalog.length) % catalog.length];
    if (next) selectGame(next.id);
  }

  function captureShot() {
    pendingShot = "";
    try {
      const canvas = frame.contentDocument && frame.contentDocument.querySelector("canvas");
      if (!canvas) {
        shotStatus.textContent = "Kein Canvas gefunden. Der Bug kann trotzdem gespeichert werden.";
        return;
      }
      pendingShot = canvas.toDataURL("image/png");
      shotStatus.textContent = "Screenshot angehängt.";
    } catch {
      shotStatus.textContent = "Screenshot nicht möglich (Canvas geschützt). Der Bug kann trotzdem gespeichert werden.";
    }
  }

  search.addEventListener("input", () => { query = search.value; renderList(); });
  document.getElementById("reloadBtn").addEventListener("click", () => { errors = []; frame.src = frame.src; });
  document.getElementById("fullBtn").addEventListener("click", () => {
    const req = stageWrap.requestFullscreen || stageWrap.webkitRequestFullscreen;
    if (req) Promise.resolve(req.call(stageWrap)).catch(() => {});
  });
  document.getElementById("deviceBtn").addEventListener("click", () => {
    mobile = !mobile;
    stageWrap.classList.toggle("mobile", mobile);
  });
  document.getElementById("prevBtn").addEventListener("click", () => step(-1));
  document.getElementById("nextBtn").addEventListener("click", () => step(1));
  document.getElementById("consoleBtn").addEventListener("click", () => { consolePanel.hidden = !consolePanel.hidden; });
  document.getElementById("shotBtn").addEventListener("click", captureShot);
  document.getElementById("addBug").addEventListener("click", () => {
    const text = bugText.value.trim();
    if (!text) { bugText.focus(); return; }
    const row = gameState(currentId);
    row.bugs.push({
      id: "bug-" + Date.now() + "-" + Math.random().toString(16).slice(2),
      text,
      severity: bugSeverity.value === "schwer" ? "schwer" : "klein",
      tags: selectedTags.slice(),
      screenshot: pendingShot || "",
      resolved: false,
      createdAt: new Date().toISOString()
    });
    if (row.status === "ungeprueft" || row.status === "ok") row.status = bugSeverity.value === "schwer" ? "schwer" : "klein";
    bugText.value = "";
    pendingShot = "";
    shotStatus.textContent = "";
    selectedTags = [];
    persist();
    renderAll();
  });
  document.getElementById("copyMd").addEventListener("click", async () => {
    const md = markdownOf(state);
    try { await navigator.clipboard.writeText(md); saveBadge.textContent = "Markdown kopiert"; }
    catch { download("qa-bugs.md", md, "text/markdown;charset=utf-8"); }
  });
  document.getElementById("downloadJson").addEventListener("click", () => download("qa-bugs.json", JSON.stringify(state, null, 2), "application/json"));
  document.getElementById("downloadMd").addEventListener("click", () => download("qa-bugs.md", markdownOf(state), "text/markdown;charset=utf-8"));
  frame.addEventListener("load", hookFrame);

  renderAll();
  fetch("/api/qa-bugs").then((res) => {
    if (!res.ok) return null;
    return res.json();
  }).then((payload) => {
    if (!payload || !payload.ok || !payload.state) return;
    localApi = true;
    if (payload.state.games && Object.keys(payload.state.games).length) state = payload.state;
    saveLocal();
    saveBadge.textContent = "Lokal gespeichert";
    renderAll();
  }).catch(() => {});

  if (currentId) selectGame(currentId);
})();
