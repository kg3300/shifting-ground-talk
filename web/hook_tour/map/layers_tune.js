// Tuning panel for the layers map (rebuilt 2 Dec, Krishna: categories, the title page, editable text, draggable callouts and labels).
// T opens it. Tabs: Lines · Text · Dots · Layout · Satellite · Save. Every value is live; settings stay in this browser.
// "Copy settings" puts them on the clipboard to send to Claude, who bakes them into data/layers_tune.json (loaded first).
// Map values are copied into window.LAYERS_TUNE, which layers.js reads on every draw.
(function () {
"use strict";
const KEY = "hook_map_tune_v1";   // HOOK COPY: its own browser storage, so nothing here touches the exhibition map's saved tuning
const $ = id => document.getElementById(id);
const W = "#ffffff";
const DEF = {
  all: 1, intro: 1, introW: 620, introCase: "none", introKickC: "#f04640", introTitleC: W, introBodyC: W,
  cap: 1, capW: 440, capA: 0.84, capSrc: true, capCase: "none", capKickC: "#f04640", capTitleC: W, capBodyC: W, capSrcC: "#9a9a9a",
  nav: 1, navCase: "none", key: 1, keyA: 0.84,
  // italic switches, one per text group (Krishna, 2 Dec); defaults keep the look as it was
  introKickI: false, introTitleI: true, introBodyI: false, capKickI: false, capTitleI: true, capBodyI: false, capSrcI: false, navI: false, keyI: false, callI: false,
  blkI: false, pctI: false, townI: true, tBigI: false, tSmallI: false, tRivI: true, tCallI: false,
  call: 1, callOn: true, callW: 230, callBgA: 0.88, callTxtC: W, callCase: "none",
  blkS: 10.5, blkC: W, blkA: 0.82, blkCase: "upper", pctS: 12, pctC: "#ff6054", pctA: 1, pctCase: "none", townS: 10, townC: W, townA: 0.7, townCase: "none",
  tBigS: 34, tBigC: W, tBigA: 0.96, tBigLS: 0.32, tBigCase: "none", tSmallS: 13, tSmallC: W, tSmallA: 0.62, tSmallLS: 0.22, tSmallCase: "none",
  tRivS: 14, tRivC: "#96c8e4", tRivCase: "none", tCallS: 15, tCallC: W, tCallCase: "none",
  satDim: 0.5, satA: 1, riceR: 0.47, pitch: 4.6, riceCol: "#c9aa6c", riceA: 0.95, ghost: 0.28, ctxCol: "#beb4a0", ctxA: 0.4,
  unitCol: "#e8242c", unitK: 1, unitA: 1, ringCol: "#f03434", ringK: 1, ringW: 2, fireCol: "#ea8030", pjRiceA: 0.95,
  lwBelt: 2.2, lcBelt: W, lwBlock: 0.8, laBlock: 0.5, lcBlock: W, lwCanal: 1.1, lwRiver: 2, lwDrain: 0.7, lwStream: 0.5, laWater: 1, lcWater: "#5692b6",
  leadW: 0.8, leadA: 0.5, callLineC: W, callLineW: 1.2,
  pjw_punjab_line: 2.25, pja_punjab_line: 1, pjc_punjab_line: W, pjw_india_line: 2.5, pja_india_line: 1, pjc_india_line: W,
  pjw_states: 0.75, pja_states: 0.35, pjc_states: W, pjw_districts: 0.5, pja_districts: 0.75, pjc_districts: W,
  pjw_rivers: 4, pja_rivers: 1, pjc_rivers: "#6facce", pjw_canals: 1.5, pja_canals: 1, pjc_canals: "#6090a9",
  pjw_area: 2, pja_area: 1, pjc_area: W, pjAreaCol: W, pjHatchA: 0.45, pjHatchSp: 6, pjDimP: 0.5, pjDimI: 0.6, tCallLineC: W, tCallLineW: 1.2,
  // HOOK COPY (9 Dec): the opening India and belt views. null / 0 = follow the title page's value
  preK: 1, preW: 0, saBigS: 34, saSmallS: 13, saCallS: 14, saDim: 0.5, saHatchA: 0.95, saCountryA: 0.3, saCountryW: 0.75, saStateA: 0.35, saStateW: 0.75,
  saRiverA: 0.8, saRiverW: 1.5, saIndiaW: 2.5, saBeltW: 1.75,
  pre0Z: 1, pre0X: 0, pre0Y: 0, pre1Z: 1, pre1X: 0, pre1Y: 0, preFly: 2600, preFade: 0.6, preCardAt: 0.58,
  // HOOK COPY (10 Dec): the title screen (India), px before the card's size (Claude's first values; Krishna tunes). Round 2: the kicker INDIA
  // (white), SHIFTING GROUND in the map's red (#cap .kicker), the credit lines where the two numbers were
  kickS: 13, ttlS: 54, subS: 20, credS: 18, preKickC: W, ttlC: "#f04640", subC: W, credC: W,
  txt: {}, pos: {}, lab: {},
};
let BAKED = {}, T = JSON.parse(JSON.stringify(DEF)), TAB = "Lines", editing = false, moving = false;
const PANELS = { cap: "Caption", stepnav: "Step tabs", introBox: "Title card" };   // India locator removed (Krishna, 2 Dec)   // the key follows the caption (2 Dec)
const LINEVARS = { lwBelt: "--lw-belt", lwBlock: "--lw-block", laBlock: "--la-block", lwCanal: "--lw-canal", lwRiver: "--lw-river", lwDrain: "--lw-drain",
  lwStream: "--lw-stream", laWater: "--la-water", lcBelt: "--lc-belt", lcBlock: "--lc-block", lcWater: "--lc-water" };
const screenK = () => Math.max(0.6, Math.min(1, innerWidth / 1920, innerHeight / 1080));
// Positions (2 Dec, so a layout tuned on one screen holds on any other):
// panels  {a: "tl"|"tr"|"bl"|"br", x, y} = distance from that screen corner to the panel's same corner, in 1920-screen px (× the screen scale on draw);
// callouts {u: 1, x, y} = offset from the default spot, in 1920-screen px. Entries without a/u are the old screen-pixel form:
// those saved in this browser are converted on this screen (LEGACY); baked ones are converted once by Claude.
let LEGACY = new Set();
function load() { let s = {}; try { s = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) {}
  T = { ...JSON.parse(JSON.stringify(DEF)), ...BAKED, ...s }; for (const k of ["txt", "pos", "lab"]) T[k] = { ...(BAKED[k] || {}), ...(s[k] || {}) };
  LEGACY = new Set(Object.keys(s.pos || {}).filter(id => !s.pos[id].a && !s.pos[id].u));
  const k = screenK() * T.all;
  for (const id of [...LEGACY]) if (id.startsWith("call:")) { const p = T.pos[id]; T.pos[id] = { u: 1, x: p.x / k, y: p.y / k }; LEGACY.delete(id); } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(T)); } catch (e) {} }
function toCorner(x, y, w, h) { const k = screenK() * T.all, r = x + w / 2 > innerWidth / 2, b = y + h / 2 > innerHeight / 2;
  return { a: (b ? "b" : "t") + (r ? "r" : "l"), x: (r ? innerWidth - x - w : x) / k, y: (b ? innerHeight - y - h : y) / k }; }
function fromCorner(p, w, h) { if (!p.a) return { x: p.x, y: p.y }; const k = screenK() * T.all;
  return { x: p.a[1] === "r" ? innerWidth - w - p.x * k : p.x * k, y: p.a[0] === "b" ? innerHeight - h - p.y * k : p.y * k }; }
const css = (el, o) => { if (el) Object.assign(el.style, o); };
const each = (sel, f) => document.querySelectorAll(sel).forEach(f);
const tt = v => v === "upper" ? "uppercase" : v === "lower" ? "lowercase" : v === "title" ? "capitalize" : "none";

// ---------- editable HTML text (title card, captions, step tabs) ----------
function editTargets() {
  const L = window.__layers, SS = L ? L.STEPS : [], st = L && SS[L.S.step] ? SS[L.S.step].id : "blocks", out = [], G = [...new Set(SS.map(q => q.g))];   // keyed by step id (4 Dec)
  // HOOK COPY (10 Dec): the title screen's words have their own keys (title:…), so no edit saved for the 9 Dec cards lands on the wrong line
  const pb = $("preBox"); if (pb && !pb.hidden && L) { for (const [sel, k] of [["#preBox .kicker", "kick"], ["#preBox h1", "h1"], ["#preBox .sub", "sub"]]) { const e = document.querySelector(sel); if (e) out.push([e, "title:" + k]); }
    each("#preBox .cred p", (e, i) => out.push([e, "title:cred" + i])); }   // Round 2: the credit lines, one key each
  for (const [sel, k] of [["#cap .kicker", "kick"], ["#cap h2", "h2"], ["#cap .src", "src"]]) { const e = document.querySelector(sel); if (e) out.push([e, `cap:${st}:${k}`]); }
  each("#cap p", (e, i) => out.push([e, `cap:${st}:${i ? "p" + (i + 1) : "p"}`]));   // the belt's card has two paragraphs (p, p2)
  each("#stepnav .gk", (e, i) => out.push([e, "navg:" + (e.dataset.g || G[i] || i)])); each("#stepnav button", (e, i) => out.push([e, "nav:" + (SS[i] ? SS[i].id : i)]));
  return out;
}
function applyText() { for (const [e, k] of editTargets()) {
  if (T.txt[k] != null && document.activeElement !== e && e.innerHTML !== T.txt[k]) e.innerHTML = T.txt[k];
  e.contentEditable = editing ? "true" : "false"; e.dataset.tk = k; } }
document.addEventListener("input", e => { const k = e.target.dataset && e.target.dataset.tk; if (k && editing) { T.txt[k] = e.target.innerHTML; save(); } });
document.addEventListener("click", e => { if (editing && e.target.closest("#cap .nav button, #stepnav button, #intro button")) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);

// ---------- apply ----------
let applying = false;
const fs = v => v ? "italic" : "normal";
function apply() {
  if (applying) return; applying = true;
  const k = screenK() * T.all, R = document.documentElement.style;
  const cap = $("cap"), nav = $("stepnav"), key = $("key"), box = $("introBox");
  if (box) { css(box, { zoom: k * T.intro, maxWidth: T.introW + "px" }); css(box.querySelector("h1"), { color: T.introTitleC, textTransform: tt(T.introCase), fontStyle: fs(T.introTitleI) });
    css(box.querySelector(".kicker"), { color: T.introKickC, fontStyle: fs(T.introKickI) }); each("#introBox p", e => css(e, { color: T.introBodyC, fontStyle: fs(T.introBodyI) })); }
  if (cap) { css(cap, { zoom: k * T.cap, width: T.capW + "px", background: `rgba(0,0,0,${T.capA})` }); cap.classList.toggle("nosrc", !T.capSrc);
    css(cap.querySelector("h2"), { color: T.capTitleC, textTransform: tt(T.capCase), fontStyle: fs(T.capTitleI) }); css(cap.querySelector("p"), { color: T.capBodyC, fontStyle: fs(T.capBodyI) });
    css(cap.querySelector(".kicker"), { color: T.capKickC, fontStyle: fs(T.capKickI) }); css(cap.querySelector(".src"), { color: T.capSrcC, fontStyle: fs(T.capSrcI) }); }
  if (nav) { css(nav, { zoom: k * T.nav }); each("#stepnav button", e => css(e, { textTransform: tt(T.navCase), fontStyle: fs(T.navI) })); }
  if (key) css(key, { zoom: k * T.key, background: `rgba(0,0,0,${T.keyA})`, fontStyle: fs(T.keyI) });
  R.setProperty("--callK", k * T.call); R.setProperty("--callW", T.callW + "px"); R.setProperty("--callBg", `rgba(0,0,0,${T.callBgA})`);
  R.setProperty("--drawerBg", `rgba(0,0,0,${T.capA})`); R.setProperty("--callC", T.callTxtC); R.setProperty("--callCase", tt(T.callCase)); R.setProperty("--callI", fs(T.callI));
  for (const g of ["blk", "pct", "town"]) { R.setProperty(`--t-${g}-s`, T[g + "S"] + "px"); R.setProperty(`--t-${g}-c`, T[g + "C"]); R.setProperty(`--t-${g}-a`, T[g + "A"]); R.setProperty(`--t-${g}-case`, tt(T[g + "Case"])); R.setProperty(`--t-${g}-i`, fs(T[g + "I"])); }
  for (const [id, v] of Object.entries(LINEVARS)) R.setProperty(v, T[id]);
  document.body.classList.toggle("nocall", !T.callOn);
  for (const id of Object.keys(PANELS)) {
    const el = $(id); if (!el) continue; const p = T.pos[id];
    if (p) { const z = parseFloat(el.style.zoom) || 1, w = el.offsetWidth * z, h = el.offsetHeight * z;
      if (LEGACY.has(id) && w > 0) { T.pos[id] = toCorner(p.x, p.y, w, h); LEGACY.delete(id); save(); }
      const q = fromCorner(T.pos[id], w, h);
      const x = Math.max(0, Math.min(innerWidth - Math.min(w, 80), q.x)), y = Math.max(0, Math.min(innerHeight - Math.min(h, 40), q.y));
      css(el, { position: id === "introBox" ? "absolute" : "", left: (x / z) + "px", top: (y / z) + "px", right: "auto", bottom: "auto" }); }
    else css(el, { position: "", left: "", top: "", right: "", bottom: "" });
  }
  placeCapKey(k);
  placePreBox(k);
  applyText();
  if (window.LAYERS_TUNE) Object.assign(window.LAYERS_TUNE, JSON.parse(JSON.stringify(T)), { _k: k });
  if (window.__layers) { if (window.__layers.rePre) window.__layers.rePre(); window.__layers.redraw(); }   // rePre: India / belt camera, after LAYERS_TUNE is current
  applying = false;
}

// ---------- HOOK COPY: the title screen's card (India; 9 Dec the India and belt cards, 10 Dec India only, now the title) ----------
// Same type as the title card; its own size, width and colours. Unmoved, the two numbers stayed exactly where they sat on 9 Dec (Krishna,
// 10 Dec): the top of that sentence 123.2 card px above the title card's tuned bottom-left corner (measured on the 9 Dec card at 1536 x 864:
// 98.6 px at zoom 0.8), with the title and subtitle above it. Round 2: the credit lines take the numbers' place (their first line there).
// Dragged (Layout → Move), the card keeps its own place, "pre:0", anchored to a screen corner like the panels.
const NUMS_AT = 123.2;
function placePreBox(k) {
  const box = $("preBox"), ib = $("introBox"), L = window.__layers; if (!box || box.hidden || !ib || !L) return;
  const z = k * T.intro * T.preK; css(box, { zoom: z, maxWidth: (T.preW || T.introW) + "px", position: "absolute" });
  css(box.querySelector(".kicker"), { fontSize: T.kickS + "px", color: T.preKickC, fontStyle: fs(T.introKickI) });
  css(box.querySelector("h1"), { fontSize: T.ttlS + "px", color: T.ttlC, textTransform: tt(T.introCase), fontStyle: fs(T.introTitleI) });
  css(box.querySelector(".sub"), { fontSize: T.subS + "px", color: T.subC }); each("#preBox .cred p", e => css(e, { fontSize: T.credS + "px", color: T.credC, fontStyle: fs(T.introBodyI) }));
  const p = T.pos["pre:" + L.S.pre], w = box.offsetWidth * z, h = box.offsetHeight * z, nums = box.querySelector(".cred");
  if (p) { const q = fromCorner(p, w, h); css(box, { left: (Math.max(0, q.x) / z) + "px", top: (Math.max(0, Math.min(innerHeight - 40, q.y)) / z) + "px", right: "auto", bottom: "auto" }); }
  else { const r = ib.getBoundingClientRect(), top = r.bottom - NUMS_AT * z - (nums ? nums.offsetTop * z : 0);
    css(box, { left: (r.left / z) + "px", top: (Math.max(0, top) / z) + "px", right: "auto", bottom: "auto" }); }
}

// ---------- the caption and the key (Krishna, 2 Dec) ----------
// The caption sits as far from the left and bottom edges as the step tabs sit from the left and top. The key (legend) stands on the caption,
// at its width, on every step; on Explore the caption goes and the key takes its place. A dragged caption (Layout → Move) still wins; the key follows it.
let capWH = [0, 0];
function placeCapKey(k) {
  const cap = $("cap"), key = $("key"), nav = $("stepnav"); if (!cap || !key) return;
  const zc = parseFloat(cap.style.zoom) || 1, zk = parseFloat(key.style.zoom) || 1;
  const nr = nav && nav.offsetParent ? nav.getBoundingClientRect() : null, m = nr && nr.width ? nr.left : 16 * k * T.nav, mt = nr && nr.width ? nr.top : 16 * k * T.nav;
  const pn = $("panel"), secB = document.body.classList.contains("sec-bottom") && !document.body.classList.contains("panel-off") && pn ? pn.getBoundingClientRect().height : 0;
  if (cap.offsetParent) capWH = [cap.offsetWidth * zc, cap.offsetHeight * zc];
  let left, bottom;                                    // the caption's bottom-left corner, in screen px
  if (T.pos.cap && T.pos.cap.a) { const q = fromCorner(T.pos.cap, capWH[0], capWH[1]); left = q.x; bottom = innerHeight - q.y - capWH[1]; }
  else if (T.pos.cap) { left = T.pos.cap.x; bottom = innerHeight - T.pos.cap.y - capWH[1]; }
  else { left = m; bottom = mt + secB; css(cap, { left: (left / zc) + "px", bottom: (bottom / zc) + "px", top: "auto", right: "auto" }); }
  const up = cap.offsetParent ? capWH[1] + mt / 2 : 0;  // on a step the key stands on the caption with half the margin between; on Explore it takes its place
  css(key, { left: (left / zk) + "px", bottom: ((bottom + up) / zk) + "px", top: "auto", right: "auto", width: (T.capW * zc / zk) + "px" });
}

// ---------- move mode: panels, callout boxes, labels on the map ----------
function setMove(v) { moving = v; document.body.classList.toggle("tune-move", v); }
function drag(e, onMove) { e.preventDefault(); e.stopImmediatePropagation(); let lx = e.clientX, ly = e.clientY;
  const mv = ev => { onMove(ev.clientX - lx, ev.clientY - ly, ev); lx = ev.clientX; ly = ev.clientY; apply(); };
  const up = () => { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); save(); render(); };
  addEventListener("pointermove", mv); addEventListener("pointerup", up); }
addEventListener("pointerdown", e => {
  if (!moving || e.target.closest("#tune")) return;
  const cb = e.target.closest("#call .cb");
  if (cb) { const id = "call:" + cb.dataset.k, p = T.pos[id] || (T.pos[id] = { u: 1, x: 0, y: 0 }), k = screenK() * T.all;
    return drag(e, dx => { p.x += dx / k; }); }   // sideways only: the line stays level (Krishna, 2 Dec)
  const pb = $("preBox"), L0 = window.__layers;
  if (pb && !pb.hidden && L0 && pb.contains(e.target)) { const id = "pre:" + L0.S.pre, r = pb.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top;   // HOOK COPY
    return drag(e, (dx, dy, ev) => { T.pos[id] = toCorner(ev.clientX - ox, ev.clientY - oy, r.width, r.height); }); }
  for (const id of Object.keys(PANELS)) { const el = $(id); if (el && el.offsetParent && el.contains(e.target)) {
    const r = el.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top;
    return drag(e, (dx, dy, ev) => { LEGACY.delete(id); T.pos[id] = toCorner(ev.clientX - ox, ev.clientY - oy, r.width, r.height); }); } }
  const L = window.__layers; if (!L) return;
  const m = $("mapwrap").getBoundingClientRect(), x = e.clientX - m.left, y = e.clientY - m.top;
  const hit = L.labelBoxes().find(b => x >= b.x - 4 && x <= b.x + b.w + 4 && y >= b.y - 4 && y <= b.y + b.h + 4);
  if (hit) { const o = T.lab[hit.key] || (T.lab[hit.key] = { dx: 0, dy: 0 }); return drag(e, (dx, dy) => { o.dx += dx / L.S.k; o.dy += dy / L.S.k; }); }
}, true);

// ---------- the panel ----------
const fmt = (v, st) => st >= 1 ? Math.round(v) : st >= 0.1 ? (+v).toFixed(1) : (+v).toFixed(2);
const R_ = (id, label, min, max, step) => `<label class="tr"><span>${label}</span><input type="range" data-id="${id}" min="${min}" max="${max}" step="${step}" value="${T[id]}"><output>${fmt(T[id], step)}</output></label>`;
const C_ = (id, label) => `<label class="tr"><span>${label}</span><input type="color" data-id="${id}" value="${T[id]}"><output></output></label>`;
const K_ = (id, label) => `<label class="tc"><input type="checkbox" data-id="${id}" ${T[id] ? "checked" : ""}> ${label}</label>`;
const S_ = (id, label) => `<label class="tr"><span>${label}</span><select data-id="${id}">${[["none", "As written"], ["upper", "UPPERCASE"], ["lower", "lowercase"], ["title", "Title Case"]]
  .map(([v, t]) => `<option value="${v}" ${T[id] === v ? "selected" : ""}>${t}</option>`).join("")}</select><output></output></label>`;
// italic: one row of checkboxes per group, under its case setting
const I_ = list => `<div class="ti"><span>Italic</span>${list.map(([id, l]) => `<label><input type="checkbox" data-id="${id}" ${T[id] ? "checked" : ""}> ${l}</label>`).join("")}</div>`;
const esc = s => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const X_ = (key, label, def) => `<label class="tw"><span>${label}</span><input type="text" data-txt="${key}" value="${esc(T.txt[key] ?? "")}" placeholder="${esc(def)}"></label>`;
const G = (title, body) => `<details><summary>${title}</summary>${body}</details>`;
const line3 = (p, label) => R_("pjw_" + p, label + ", width", 0, 8, 0.25) + R_("pja_" + p, "opacity", 0, 1, 0.05) + C_("pjc_" + p, "colour");
const TABS = {
  Lines: () =>
    G("Title page (Punjab): borders and water", line3("punjab_line", "Punjab outline") + line3("india_line", "India's border") + line3("states", "State lines") + line3("districts", "District lines")
      + line3("rivers", "Rivers") + line3("canals", "Main canals"))
    + G("Title page: the 11 blocks, callout, dimming", line3("area", "11 blocks, dotted") + R_("pjHatchA", "Hatch opacity", 0, 1, 0.05) + R_("pjHatchSp", "Hatch spacing", 3, 16, 1) + C_("pjAreaCol", "Hatch colour")
      + R_("tCallLineW", "Callout line", 0.5, 4, 0.1) + C_("tCallLineC", "colour") + R_("pjDimP", "Dim outside Punjab", 0, 0.95, 0.02) + R_("pjDimI", "Dim outside India", 0, 0.95, 0.02))
    + G("India and belt: lines", R_("saDim", "Dim outside India", 0, 0.95, 0.02) + R_("saIndiaW", "India's border, width", 0, 8, 0.25)
      + R_("saCountryW", "Other borders, width", 0, 4, 0.05) + R_("saCountryA", "opacity", 0, 1, 0.05) + R_("saStateW", "State lines, width", 0, 4, 0.05) + R_("saStateA", "opacity", 0, 1, 0.05)
      + R_("saRiverW", "Rivers, width", 0, 6, 0.1) + R_("saRiverA", "opacity", 0, 1, 0.05) + R_("saBeltW", "Belt outline, width", 0, 6, 0.05) + R_("saHatchA", "Belt hatch, opacity", 0, 1, 0.05))
    + G("The 11 blocks map: boundaries", R_("lwBelt", "Site outline", 0.5, 6, 0.1) + C_("lcBelt", "colour") + R_("lwBlock", "Block lines", 0.2, 3, 0.1) + R_("laBlock", "opacity", 0.1, 1, 0.05) + C_("lcBlock", "colour"))
    + G("The 11 blocks map: water", R_("lwCanal", "Canals", 0.2, 4, 0.1) + R_("lwRiver", "Rivers", 0.5, 6, 0.1) + R_("lwDrain", "Drains", 0.2, 3, 0.1) + R_("lwStream", "Streams", 0, 2, 0.1)
      + R_("laWater", "Water opacity", 0, 2, 0.05) + C_("lcWater", "Water colour"))
    + G("Well lines and callout lines", R_("leadW", "Well lines", 0.3, 3, 0.1) + R_("leadA", "opacity", 0.1, 1, 0.05) + R_("callLineW", "Callout line", 0.5, 4, 0.1) + C_("callLineC", "colour")),
  Text: () =>
    `<button id="tuneEdit">${editing ? "Done editing" : "Edit text on the page (then click any text)"}</button><div class="tn">Title card, captions, step tabs. Caption edits are kept per step (numbers stay as typed).</div>`
    + G("Words on the map", X_("pjcall1", "Callout, line 1", "Sangrur and Barnala") + X_("pjcall2", "Callout, line 2", "the 11 blocks of this map")
      + ["PUNJAB", "PAKISTAN", "HARYANA", "HIMACHAL PRADESH", "RAJASTHAN", "JAMMU AND KASHMIR"].map(n => X_("name:" + n, n, n)).join("")
      + ["Sutlej", "Beas", "Ravi", "Chenab", "Jhelum"].map(n => X_("river:" + n, n, n)).join("")
      + ["rice", "unit", "well", "fire"].map(c => X_("call:" + c, "Callout box, " + ({ rice: "rice", unit: "water", well: "wells", fire: "fire" })[c], (window.__layers && window.__layers.callText(c)) || "")).join(""))
    + G("Title screen (India)", R_("preK", "Card size (× the title card)", 0.5, 1.6, 0.01) + R_("preW", "Card width, px (0 = as the title card)", 0, 900, 10)
      + R_("kickS", "INDIA (kicker), size", 8, 32, 0.5) + R_("ttlS", "SHIFTING GROUND, size", 24, 120, 1) + R_("subS", "Subtitle, size", 10, 48, 0.5) + R_("credS", "Credit lines, size", 10, 40, 0.5)
      + C_("preKickC", "Kicker colour") + C_("ttlC", "Title colour") + C_("subC", "Subtitle colour") + C_("credC", "Credits colour")
      + `<div class="tn">Sizes in px before the card size and the screen scale. Unmoved, the credits' first line stays where the two numbers' first line was; bigger sizes grow downward there and upward above it. Words: Edit text on the page while India is showing.</div>`)
    + G("India and the belt: names and callout", R_("saBigS", "INDIA, size", 12, 80, 1) + R_("saSmallS", "Other names, size", 8, 30, 0.5) + R_("saCallS", "Belt callout, size", 8, 30, 0.5)
      + X_("sacall1", "Belt callout, line 1", "Punjab and Haryana") + X_("sacall2", "Belt callout, line 2", "the Green Revolution belt")
      + (typeof SOUTHASIA_LAYER !== "undefined" ? SOUTHASIA_LAYER.names.map(n => X_(`sa:${n.v}:${n.t}`, (n.v === "india" ? "India view: " : "Belt view: ") + n.t, n.t)).join("") : ""))
    + G("All text", R_("all", "Everything", 0.5, 1.3, 0.01) + `<div class="tn">Screen scale now <b>${screenK().toFixed(2)}</b> (this screen ÷ 1920 × 1080); sizes multiply it.</div>`)
    + G("Title card", R_("intro", "Size", 0.5, 1.4, 0.01) + R_("introW", "Width, px", 380, 900, 10) + S_("introCase", "Title case") + C_("introKickC", "Kicker colour") + C_("introTitleC", "Title colour") + C_("introBodyC", "Text colour")
      + I_([["introKickI", "kicker"], ["introTitleI", "title"], ["introBodyI", "text"]]))
    + G("Names on the title map", R_("tBigS", "PUNJAB, size", 14, 80, 1) + C_("tBigC", "colour") + R_("tBigA", "opacity", 0.2, 1, 0.02) + R_("tBigLS", "letter spacing", 0, 1, 0.02) + S_("tBigCase", "case") + I_([["tBigI", "PUNJAB"]])
      + R_("tSmallS", "Neighbours, size", 8, 30, 0.5) + C_("tSmallC", "colour") + R_("tSmallA", "opacity", 0.2, 1, 0.02) + R_("tSmallLS", "letter spacing", 0, 1, 0.02) + S_("tSmallCase", "case") + I_([["tSmallI", "neighbours"]])
      + R_("tRivS", "Rivers, size", 8, 30, 0.5) + C_("tRivC", "colour") + S_("tRivCase", "case") + I_([["tRivI", "rivers"]]) + R_("tCallS", "Callout, size", 8, 30, 0.5) + C_("tCallC", "colour") + S_("tCallCase", "case") + I_([["tCallI", "callout"]]))
    + G("Caption (steps)", R_("cap", "Size", 0.5, 1.3, 0.01) + R_("capW", "Width, px", 300, 640, 10) + R_("capA", "Background", 0.3, 1, 0.02) + S_("capCase", "Title case")
      + C_("capKickC", "Kicker colour") + C_("capTitleC", "Title colour") + C_("capBodyC", "Text colour") + C_("capSrcC", "Source colour") + I_([["capKickI", "kicker"], ["capTitleI", "title"], ["capBodyI", "text"], ["capSrcI", "source"]]) + K_("capSrc", "Show the source line"))
    + G("Callout boxes (\"each dot = …\")", R_("call", "Size", 0.5, 1.6, 0.01) + R_("callW", "Width, px", 140, 420, 5) + R_("callBgA", "Background", 0.2, 1, 0.02) + C_("callTxtC", "Text colour") + S_("callCase", "case") + I_([["callI", "callouts"]]) + K_("callOn", "Show callouts"))
    + G("Labels on the 11 blocks map", R_("blkS", "Block names", 7, 24, 0.5) + C_("blkC", "colour") + R_("blkA", "opacity", 0.2, 1, 0.02) + S_("blkCase", "case") + I_([["blkI", "block names"]])
      + R_("pctS", "Block values", 7, 24, 0.5) + C_("pctC", "colour") + R_("pctA", "opacity", 0.2, 1, 0.02) + S_("pctCase", "case") + I_([["pctI", "values"]])
      + R_("townS", "Towns", 6, 20, 0.5) + C_("townC", "colour") + R_("townA", "opacity", 0.2, 1, 0.02) + S_("townCase", "case") + I_([["townI", "towns"]]))
    + G("Step tabs, key", R_("nav", "Step tabs, size", 0.5, 1.3, 0.01) + S_("navCase", "case") + I_([["navI", "step tabs"]]) + R_("key", "Key, size", 0.5, 1.3, 0.01) + R_("keyA", "Key background", 0.3, 1, 0.02) + I_([["keyI", "key"]])),
  Dots: () =>
    G("Rice", C_("riceCol", "Colour") + R_("riceR", "Size (0.5 = touching)", 0.15, 0.5, 0.01) + R_("riceA", "Opacity", 0.1, 1, 0.02) + R_("ghost", "Faded (later steps)", 0, 0.9, 0.02)
      + R_("pjRiceA", "Title page opacity", 0, 1, 0.02) + R_("pitch", "Grain, px (higher = coarser)", 3, 12, 0.2))
    + G("Water (red dots)", C_("unitCol", "Colour") + R_("unitK", "Size", 0.5, 2.5, 0.05) + R_("unitA", "Opacity", 0.1, 1, 0.02))
    + G("Well rings", C_("ringCol", "Colour (fallen)") + R_("ringK", "Size", 0.5, 2, 0.05) + R_("ringW", "Line width", 0.5, 5, 0.1))
    + G("Fire and the grey dots beyond", C_("fireCol", "Fire colour") + C_("ctxCol", "Grey dots, colour") + R_("ctxA", "Grey dots, opacity", 0, 1, 0.02)),
  Layout: () =>
    `<button id="tuneMove">${moving ? "Done moving" : "Move: drag panels, callouts, labels"}</button><button id="tunePosReset">Reset panels</button><button id="tuneLabReset">Reset labels</button>
    <div class="tn">While moving, drag: the India card (the title screen), the names and belt callout on India and the belt, the caption, the step tabs, any callout box (sideways: its line stays level), and any label on the map (PUNJAB, neighbours, rivers, the 11-block callout, block names, values, towns). Map labels follow the zoom.</div>
    ${G("Camera: India and the belt (live on the view showing)", R_("pre0Z", "India, zoom", 0.5, 3, 0.01) + R_("pre0X", "India, shift across", -0.5, 0.5, 0.005) + R_("pre0Y", "India, shift down", -0.5, 0.5, 0.005)
      + R_("pre1Z", "Belt, zoom", 0.5, 3, 0.01) + R_("pre1X", "Belt, shift across", -0.5, 0.5, 0.005) + R_("pre1Y", "Belt, shift down", -0.5, 0.5, 0.005)
      + R_("preFly", "Flight between views, ms", 800, 6000, 100) + R_("preFade", "Layers cross-fade (share of the flight)", 0.1, 1, 0.05) + R_("preCardAt", "Next card appears at (share of the flight)", 0.1, 1, 0.02)
      + `<div class="tn">The flights to, from and between India, the belt and Punjab use these too (Punjab → the 11 blocks keeps its 5 s). Zoom above 1 = closer. Shifts are a share of the screen.</div>`)}
    <div class="tn">Moved: ${esc([...Object.keys(T.pos).map(k => PANELS[k] || k.replace("call:", "callout ")), ...Object.keys(T.lab)].join(", ") || "nothing yet")}</div>`,
  Satellite: () => R_("satDim", "Dim under data", 0, 0.9, 0.02) + R_("satA", "Brightness", 0.2, 1, 0.02) + `<div class="tn">Dim under data: how dark the satellite goes once rice, water or fire is on.</div>`,
  Save: () => `<button id="tuneCopy">Copy settings</button><button id="tuneReset">Reset everything</button>
    <div class="tn">Changes stay in this browser. Copy settings and paste them to Claude to make them the defaults everywhere.</div><div class="tn">This screen: ${innerWidth} × ${innerHeight} px (scale ${screenK().toFixed(3)}). Copy settings records it.</div><textarea id="tuneOut" readonly hidden></textarea>`,
};
function render() {
  const el = $("tune"); if (!el || el.hidden) return;
  const tb0 = el.querySelector(".tb"), sc = tb0 ? tb0.scrollTop : 0, openG = tb0 && el.dataset.tab === TAB ? [...el.querySelectorAll("details")].map(d => d.open) : [];
  el.innerHTML = `<div class="th"><b>Tune</b><span>T closes</span></div><div class="tt">${Object.keys(TABS).map(t => `<button data-tab="${t}" class="${t === TAB ? "on" : ""}">${t}</button>`).join("")}</div><div class="tb">${TABS[TAB]()}</div>`;
  el.dataset.tab = TAB; el.querySelectorAll("details").forEach((d, i) => { if (openG[i]) d.open = true; }); el.querySelector(".tb").scrollTop = sc;
  el.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { TAB = b.dataset.tab; render(); });
  el.querySelectorAll("[data-id]").forEach(i => { const id = i.dataset.id, out = i.parentNode.querySelector("output");
    i.addEventListener(i.type === "checkbox" || i.tagName === "SELECT" ? "change" : "input", () => {
      T[id] = i.type === "checkbox" ? i.checked : (i.type === "range" ? +i.value : i.value); if (out && i.type === "range") out.textContent = fmt(i.value, +i.step); apply(); save(); }); });
  el.querySelectorAll("[data-txt]").forEach(i => i.addEventListener("input", () => { const k = i.dataset.txt; if (i.value === "") delete T.txt[k]; else T.txt[k] = i.value; apply(); save(); }));
  const b = id => el.querySelector("#" + id);
  if (b("tuneEdit")) b("tuneEdit").onclick = () => { editing = !editing; if (editing) setMove(false); document.body.classList.toggle("tune-edit", editing); apply(); render(); };
  if (b("tuneMove")) b("tuneMove").onclick = () => { setMove(!moving); if (moving) { editing = false; document.body.classList.remove("tune-edit"); apply(); } render(); };
  if (b("tunePosReset")) b("tunePosReset").onclick = () => { T.pos = {}; save(); apply(); render(); };
  if (b("tuneLabReset")) b("tuneLabReset").onclick = () => { T.lab = {}; save(); apply(); render(); };
  if (b("tuneReset")) b("tuneReset").onclick = () => { if (!confirm("Reset every tuning setting in this browser?")) return; try { localStorage.removeItem(KEY); } catch (e) {} load(); apply(); render(); };
  if (b("tuneCopy")) b("tuneCopy").onclick = async () => { const txt = JSON.stringify({ ...T, _screen: `${innerWidth} x ${innerHeight}` }, null, 1), out = b("tuneOut"); out.hidden = false; out.value = txt;
    try { await navigator.clipboard.writeText(txt); b("tuneCopy").textContent = "Copied ✓"; } catch (e) { out.select(); b("tuneCopy").textContent = "Select and copy below"; } };
}
function toggle(v) { const el = $("tune"); el.hidden = v === undefined ? !el.hidden : !v; if (!el.hidden) render(); else { setMove(false); editing = false; document.body.classList.remove("tune-edit"); apply(); } }
async function init() {
  try { const r = await fetch("data/layers_tune.json", { cache: "no-store" }); if (r.ok) BAKED = await r.json(); } catch (e) {}
  load(); apply();
  addEventListener("resize", apply);
  addEventListener("keydown", e => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable) return; if (e.key === "t" || e.key === "T") toggle(); });
  const ob = $("tuneOpen"); if (ob) ob.onclick = () => toggle(true);
  for (const id of ["cap", "stepnav"]) { const el = $(id); if (el) new MutationObserver(() => apply()).observe(el, { childList: true }); }
  const ky = $("key"); if (ky) new MutationObserver(() => apply()).observe(ky, { childList: true, attributes: true, attributeFilter: ["hidden"] });
}
window.__tune = { toggle, get: () => T, apply };
init();
})();
