/* global XLSX */
"use strict";

const CFG_KEY = "project-c-config";
const DEFAULTS = {
  owner: "Uozawa",
  repo: "Project_C",
  branch: "main",
  file: "records.xlsx",
  pat: "",
};

function loadConfig() {
  try {
    return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(CFG_KEY) || "{}")) };
  } catch {
    return { ...DEFAULTS };
  }
}

const cfg = loadConfig();
const statusEl = document.getElementById("status");
const nowTsEl = document.getElementById("now-ts");
const historyBody = document.getElementById("history-body");
const countEl = document.getElementById("count");
const form = document.getElementById("entry-form");
const saveBtn = document.getElementById("save-btn");

function setStatus(text, cls) {
  statusEl.textContent = text;
  statusEl.className = "status" + (cls ? " " + cls : "");
}

function nowIsoJst() {
  const d = new Date();
  const jst = new Date(d.getTime() + (9 * 60 - d.getTimezoneOffset()) * 60000);
  const pad = (n) => String(n).padStart(2, "0");
  return `${jst.getUTCFullYear()}-${pad(jst.getUTCMonth() + 1)}-${pad(jst.getUTCDate())} ` +
         `${pad(jst.getUTCHours())}:${pad(jst.getUTCMinutes())}:${pad(jst.getUTCSeconds())}+0900`;
}

function tickClock() {
  nowTsEl.textContent = nowIsoJst();
}
setInterval(tickClock, 1000);
tickClock();

if (!cfg.pat) {
  setStatus("PAT未設定 — ⚙ から設定してください", "err");
}

// --- GitHub API helpers ------------------------------------------------------

function ghHeaders() {
  return {
    "Authorization": `Bearer ${cfg.pat}`,
    "Accept": "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
}

async function fetchRecordsXlsx() {
  const url = `https://api.github.com/repos/${cfg.owner}/${cfg.repo}/contents/${encodeURIComponent(cfg.file)}?ref=${cfg.branch}`;
  const res = await fetch(url, { headers: ghHeaders() });
  if (res.status === 404) return { sha: null, bytes: null };
  if (!res.ok) throw new Error(`GET ${res.status}: ${await res.text()}`);
  const json = await res.json();
  const bin = atob(json.content.replace(/\s/g, ""));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return { sha: json.sha, bytes };
}

async function putRecordsXlsx(bytes, prevSha, message) {
  const url = `https://api.github.com/repos/${cfg.owner}/${cfg.repo}/contents/${encodeURIComponent(cfg.file)}`;
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  const body = {
    message,
    content: btoa(bin),
    branch: cfg.branch,
  };
  if (prevSha) body.sha = prevSha;
  const res = await fetch(url, {
    method: "PUT",
    headers: { ...ghHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text();
    const err = new Error(`PUT ${res.status}: ${text}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

// --- Workbook helpers --------------------------------------------------------

const HEADERS = ["timestamp_iso", "situation", "emotion", "body_sensation", "awareness", "tags"];

function emptyWorkbook() {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([HEADERS]);
  XLSX.utils.book_append_sheet(wb, ws, "records");
  return wb;
}

function parseWorkbook(bytes) {
  if (!bytes) return emptyWorkbook();
  return XLSX.read(bytes, { type: "array" });
}

function sheetToRows(wb) {
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" });
  // drop header row
  return rows.slice(1).filter((r) => r.some((c) => c !== ""));
}

function rowsToWorkbook(rows) {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([HEADERS, ...rows]);
  ws["!freeze"] = { xSplit: 0, ySplit: 1 };
  ws["!cols"] = [{ wch: 22 }, { wch: 28 }, { wch: 18 }, { wch: 32 }, { wch: 40 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(wb, ws, "records");
  return wb;
}

function workbookToBytes(wb) {
  return new Uint8Array(XLSX.write(wb, { type: "array", bookType: "xlsx" }));
}

// --- Sanitization ------------------------------------------------------------

const DANGER = /^[=+\-@]/;
function sanitize(v) {
  const s = (v ?? "").toString();
  return DANGER.test(s) ? "'" + s : s;
}

// --- Rendering ---------------------------------------------------------------

function renderHistory(rows) {
  countEl.textContent = rows.length ? `(${rows.length}件)` : "";
  if (!rows.length) {
    historyBody.innerHTML = '<tr><td colspan="6" class="empty">まだ記録がありません</td></tr>';
    return;
  }
  const reversed = [...rows].reverse();
  const html = reversed.map((r) => {
    const cells = HEADERS.map((_, i) => {
      const val = r[i] ?? "";
      const cls = i === 0 ? "ts" : "";
      return `<td class="${cls}">${escapeHtml(val)}</td>`;
    }).join("");
    return `<tr>${cells}</tr>`;
  }).join("");
  historyBody.innerHTML = html;
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

// --- Load flow ---------------------------------------------------------------

let currentSha = null;
let currentRows = [];

async function reload() {
  if (!cfg.pat) return;
  setStatus("読み込み中…", "saving");
  try {
    const { sha, bytes } = await fetchRecordsXlsx();
    const wb = parseWorkbook(bytes);
    currentRows = sheetToRows(wb);
    currentSha = sha;
    renderHistory(currentRows);
    setStatus(`同期済 (${currentRows.length}件)`, "ok");
  } catch (e) {
    console.error(e);
    setStatus("読み込み失敗: " + e.message, "err");
  }
}

// --- Save flow ---------------------------------------------------------------

async function saveNewRow(newRow) {
  const emotionForMsg = newRow[2] || "entry";
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const rows = [...currentRows, newRow];
      const bytes = workbookToBytes(rowsToWorkbook(rows));
      const result = await putRecordsXlsx(bytes, currentSha, `log: ${emotionForMsg}`);
      currentSha = result.content.sha;
      currentRows = rows;
      return;
    } catch (e) {
      if (e.status === 409 || (e.status === 422 && /sha/i.test(e.message))) {
        await reload();
        continue;
      }
      throw e;
    }
  }
  throw new Error("競合が解消できませんでした。リロードしてください。");
}

form.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  if (!cfg.pat) {
    setStatus("PAT未設定 — ⚙ から設定してください", "err");
    return;
  }
  const fd = new FormData(form);
  const row = [
    nowIsoJst(),
    sanitize(fd.get("situation")),
    sanitize(fd.get("emotion")),
    sanitize(fd.get("body_sensation")),
    sanitize(fd.get("awareness")),
    sanitize(fd.get("tags")),
  ];
  if (!row.slice(1, 5).some((v) => v.trim() !== "")) {
    setStatus("situation / emotion / body / awareness のどれかを入力してください", "err");
    return;
  }
  saveBtn.disabled = true;
  setStatus("保存中…", "saving");
  try {
    await saveNewRow(row);
    form.reset();
    form.situation.focus();
    renderHistory(currentRows);
    flashOk();
    setStatus(`保存しました (${currentRows.length}件)`, "ok");
  } catch (e) {
    console.error(e);
    setStatus("保存失敗: " + e.message, "err");
  } finally {
    saveBtn.disabled = false;
  }
});

function flashOk() {
  const tr = historyBody.querySelector("tr");
  if (!tr) return;
  tr.classList.add("flash-ok");
  setTimeout(() => tr.classList.remove("flash-ok"), 1200);
}

// --- Boot --------------------------------------------------------------------

reload();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => { /* ignore */ });
}
