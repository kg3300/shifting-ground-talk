// The belt, layer by layer: the steps map for the exhibition (title page on Punjab, five steps, Explore).
// Claude's code to Krishna's design and tuning (layers_tune.js, data/layers_tune.json). Data: data/layers_data.js (build_layers_data.py).
// Coordinates are the drawing kit's frame in mm (1 mm = 200 m, UTM 43N), so this map, the 24 x 36 drawing and the kit register.
// 2 Dec cleanup: the earlier versions (30 Nov red cores, 1 Dec colour map, the story panel, the block table, the negative base) are gone;
// a frozen copy is in ../../archive/layers_2026-12-02_before_cleanup/. ?base=paper (the Figma exports) still works.
(function () {
"use strict";
// map settings the tuning panel (T) drives; layers_tune.js writes into this object and redraws
const TU = window.LAYERS_TUNE = Object.assign({ satDim: 0.5, satA: 1, riceR: 0.47, pitch: 4.6, unitK: 1, ringK: 1, ghost: 0.28, ctxA: 0.4, leadW: 0.8, leadA: 0.5,
  riceCol: "#c9aa6c", riceA: 0.95, ctxCol: "#beb4a0", unitCol: "#e8242c", unitA: 1, ringCol: "#f03434", ringW: 2, fireCol: "#ea8030", pjRiceA: 0.95,
  pjDimP: 0.5, pjDimI: 0.6, pjHatchA: 0.45, pjHatchSp: 6, pjAreaCol: "#ffffff",
  tBigS: 34, tBigC: "#ffffff", tBigA: 0.96, tBigLS: 0.32, tBigCase: "none", tSmallS: 13, tSmallC: "#ffffff", tSmallA: 0.62, tSmallLS: 0.22, tSmallCase: "none",
  tBigI: false, tSmallI: false, tRivI: true, tCallI: false,
  tRivS: 14, tRivC: "#96c8e4", tRivCase: "none", tCallS: 15, tCallC: "#ffffff", tCallCase: "none", tCallLineC: "#ffffff", tCallLineW: 1.2,
  callLineC: "#ffffff", callLineW: 1.2, lwBelt: 2.2, lcBelt: "#ffffff", lcBlock: "#ffffff", lwCanal: 1.1, lwRiver: 2, lwDrain: 0.7, lwStream: 0.5, laWater: 1, lcWater: "#5692b6",
  txt: {}, lab: {} }, window.LAYERS_TUNE || {});
const D = LAYERS_DATA, F = D.frame, NX = F.nx, NY = F.ny;
const $ = id => document.getElementById(id);
const dec = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const COL = { rice: [201,170,108], ctx: [190,180,160], red: [172,42,34], navy: [28,42,70], ember: [234,128,48], ink: [52,27,20], paper: [244,240,231] };
const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const fmt = n => n == null ? "–" : Math.round(n).toLocaleString("en-US");
const pct = n => n == null ? "–" : Math.round(n) + "%";
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const hex = (h, f) => { if (!h || h[0] !== "#") return f; const v = parseInt(h.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; };
const escH = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// ---------- base grid and pyramid (levels 1, 2, 4, 8 cells: 200 m, 400 m, 800 m, 1.6 km) ----------
const P0 = dec(D.grid.paddy), B0 = dec(D.grid.block), FIRE0 = {};
for (const y of D.years_fire) FIRE0[y] = dec(D.grid.burnt[y]);
const LEVELS = [1, 2, 4, 8], PYR = {};
for (const L of LEVELS) {
  const nx = Math.ceil(NX / L), ny = Math.ceil(NY / L), n = nx * ny;
  const P = new Float32Array(n), B = new Uint8Array(n), Fy = {}; for (const y of D.years_fire) Fy[y] = new Float32Array(n);
  const cnt = new Float32Array(12);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    cnt.fill(0); let s = 0; const fs = {}; for (const y of D.years_fire) fs[y] = 0;
    for (let jj = j * L; jj < Math.min(NY, j * L + L); jj++) for (let ii = i * L; ii < Math.min(NX, i * L + L); ii++) {
      const o = jj * NX + ii, p = P0[o] / 255; s += p; cnt[B0[o]] += p + 1e-3;
      for (const y of D.years_fire) fs[y] += FIRE0[y][o] / 255;
    }
    const o = j * nx + i, kk = L * L; P[o] = s / kk;
    let best = 0; for (let b = 1; b < 12; b++) if (cnt[b] > cnt[best] && cnt[b] > cnt[0] * 0.5) best = b; B[o] = best;
    for (const y of D.years_fire) Fy[y][o] = fs[y] / kk;
  }
  PYR[L] = { nx, ny, P, B, F: Fy };
}

// ---------- the surroundings: the same 2021 rice map, kit frame + 40 km (build_context.py), so dots reach the screen edge ----------
const CX = CONTEXT_DATA, CP0 = dec(CX.paddy), CPYR = {}, EDGE = 60, CTX_BUCKETS = 6;   // context fades over its last 60 cells (12 km), off screen at home
for (const L of LEVELS) {
  const nx = Math.ceil(CX.nx / L), ny = Math.ceil(CX.ny / L), P = new Float32Array(nx * ny), F = new Float32Array(nx * ny), belt = new Uint8Array(nx * ny);
  const Pi = PYR[L], si = -CX.ox / L, sj = -CX.oy / L;                       // offset of the belt grid in this level's cells (200 / L, exact)
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    let sum = 0; for (let jj = j * L; jj < Math.min(CX.ny, j * L + L); jj++) for (let ii = i * L; ii < Math.min(CX.nx, i * L + L); ii++) sum += CP0[jj * CX.nx + ii] / 255;
    const o = j * nx + i; P[o] = sum / (L * L);
    const e = Math.min(i * L, CX.nx - (i + 1) * L, j * L, CX.ny - (j + 1) * L); F[o] = Math.max(0, Math.min(1, e / EDGE));
    const bi = i - si, bj = j - sj; if (bi >= 0 && bj >= 0 && bi < Pi.nx && bj < Pi.ny && Pi.B[bj * Pi.nx + bi]) belt[o] = 1;   // drawn by the belt's own grid
  }
  CPYR[L] = { nx, ny, P, F, belt };
}

// ---------- blocks, assessments, wells ----------
const BL = D.blocks;                                   // index b-1 in the grid's block numbers
BL.forEach((b, i) => { b.id = i + 1; b.pathEl = null; });
const assessFor = (b, Y) => { let best = null; for (const y of D.years_assess) if (y <= Y && b.years[y]) best = y; return best; };
const stageOf = (b, Y) => { const a = assessFor(b, Y); return a ? b.years[a].stage : null; };
const od = st => st == null ? 0 : Math.max(0, 1 - 100 / st);     // share of the yearly pumping beyond the safe limit
const fireYear = Y => D.years_fire.includes(Y) ? Y : null;
const W = D.wells.map(w => {
  const pre = w.s.filter(r => r[2] === 1), use = pre.length >= 2 ? pre : w.s;
  const first = use[0], b = BL.find(x => x.name.toLowerCase().replace(/\s/g, "") === (w.block || "").toLowerCase().replace(/\s/g, ""));
  return Object.assign(w, { use, first, blockRef: b });
});
// latest reading up to the end of Y, in a window of the 3 years before Y but never starting after 2021: the wells stop in Jan 2024,
// so 2024-26 use the last readings, 2021 to Jan 2024 (Krishna, 2 Dec: align the map to 2025-26). Pre-monsoon preferred.
const wellWin = Y => Math.min(Y - 2, 2021);
const wellWinTxt = Y => `${wellWin(Y)}–${Y >= 2024 ? "Jan 2024" : Y}`;
function depthAt(w, Y) {
  const c = w.use.filter(r => r[0] <= Y + 1 && r[0] > wellWin(Y));
  return c.length ? c[c.length - 1] : null;
}

// ---------- state ----------
const Q = new URLSearchParams(location.search);
const S = {
  year: 2026, k: 1, tx: 0, ty: 0, dpr: Q.has("dpr") ? Math.max(1, Math.min(2, +Q.get("dpr") || 1)) : 1,
  // ZOOM PASS (9-10 Dec, Krishna: "the standard density switch is smoother, let's run with that"): the talk copy draws the map at standard
  // density on every screen. On a high-density screen (Krishna's laptop runs at 250%; Laura's may be a Retina) that is a quarter of the
  // pixels, so the zooms run at full speed; the map's dots and canvas labels are a little softer up close, the cards and tabs stay sharp.
  // ?dpr=2 draws it sharp again (the old default on a high-density screen: min(2, devicePixelRatio)).
  on: { lines: true, rice: false, extract: false, wells: false, section: false, fire: false },
  t: { lines: 1, rice: 0, extract: 0, wells: 0, section: 0, fire: 0, gRice: 0, gUnits: 0, dim: 0, pan: 0, intro: 0, border: 0, pre: 0, saI: 0, saB: 0, saX: 1 },   // animated 0..1 (saX: the exhibition's photos, = 1 - pre except while they swap in late); g* = kept as a ghost, dim = satellite dimmed, border = step 1's state lines
  step: 0, playing: null,
  sec: Q.get("section") === "bottom" ? "bottom" : "right",          // section on the right (the design) or at the bottom (S key)
  base: Q.get("base") === "paper" ? "paper" : "dark",                // paper: no satellite, for the Figma exports
};

// ---------- the layers: the menu's switches and their notes ----------
const LAYERS = [
  { id: "lines", name: "Ground", icon: "line",
    read: "<em>WHITE LINES</em>: the 11 groundwater blocks and their outer edge. <em>BLUE</em>: rivers, canals and drains.",
    src: "Blocks: CGWB assessment units (INGRES). Rivers, canals, drains: © OpenStreetMap contributors, ODbL." },
  { id: "rice", name: "Rice", icon: "rice",
    read: "<em>DOT SIZE</em> = the share of its square of ground in paddy, kharif 2021; a full dot is all paddy. Beyond the 11 blocks, the same in grey.",
    src: "Open-SARice-10 (Sentinel-1 and -2, 10 m), Rudiyanto, Minasny et al. Checked: 80.9% of the 11 blocks on this grid vs 81.9% in DES statistics." },
  { id: "extract", name: "Water pumped", icon: "unit",
    read: "<em>RED DOT</em> = 1 million m³ pumped in a year beyond what the ground gives back (total extraction − annual extractable). Placed at random on the block's rice, not at wells.",
    src: "CGWB Dynamic Ground Water Resource Assessment (INGRES), the assessment in force for the year shown." },
  { id: "wells", name: "Wells", icon: "well",
    read: "<em>RING</em> = a monitoring well read in 2013 and again later; its size is how far the water fell. Its <em>LINE</em> runs straight across to the section. Small points: the other wells.",
    src: "CGWB and state monitoring wells (India Data Portal), 1981 to Jan 2024; pre-monsoon where a well has two or more readings." },
  { id: "section", name: "Section", icon: "section",
    read: "<em>ON THE RIGHT</em>: the map's north–south axis, cut through the ground. Each well's line ends in a <em>TICK</em> at its 2013 level and a <em>DOT</em> at its latest reading; <em>RED</em> between them where the water fell, blue where it rose.",
    src: "As Wells. 2013 is the first year with good well coverage." },
  { id: "fire", name: "Fire", icon: "wedge",
    read: "<em>EMBER SLICE</em> of a rice dot, from 12 o'clock = the share of its paddy Sentinel-2 saw freshly burnt that season. Shown at 200 and 400 m dots. A floor: scars fade in about three days; smoke and cloud hide some.",
    src: "Sentinel-2 burn scars, our method (20 m), checked blind (93.5%). 2021 doubtful; 2024 an undercount (smog); 2026 to 27 Nov." },
];

// ---------- canvases ----------
const mapC = $("map"), mctx = mapC.getContext("2d"), secC = $("sec"), sctx = secC.getContext("2d"), baseC = $("base"), bctx = baseC.getContext("2d");
let MW = 0, MH = 0, SW = 0, SH = 0, FIT = null;
// the section panel slides in over the full-screen map (Krishna, 1 Dec: only when the section is on). S.t.pan: 0 hidden .. 1 shown.
const edgeX = () => S.sec === "bottom" ? MW : MW - SW * S.t.pan;      // the map's visible right edge
const edgeY = () => S.sec === "bottom" ? MH - SH * S.t.pan : MH;      // and bottom edge
const panOf = () => S.on.section ? 1 : 0;
function resize() {
  const r = $("mapwrap").getBoundingClientRect(), q = $("secwrap").getBoundingClientRect();
  MW = r.width; MH = r.height; SW = q.width; SH = q.height;
  for (const [c, w, h] of [[mapC, MW, MH], [baseC, MW, MH], [secC, SW, SH]]) { c.width = Math.round(w * S.dpr); c.height = Math.round(h * S.dpr); }
  const pc = $("paper"); pc.width = 256; pc.height = 256; const pg = pc.getContext("2d"), im = pg.createImageData(256, 256);
  for (let i = 0; i < im.data.length; i += 4) { const v = 200 + Math.random() * 55; im.data[i] = v; im.data[i + 1] = v * .985; im.data[i + 2] = v * .95; im.data[i + 3] = 26; }
  pg.putImageData(im, 0, 0); pc.style.width = "100%"; pc.style.height = "100%";
  FIT = fitSite();
}
// the belt's box in mm, from the grid
const beltBox = (() => { let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) if (B0[j * NX + i]) { x0 = Math.min(x0, i); x1 = Math.max(x1, i + 1); y0 = Math.min(y0, j); y1 = Math.max(y1, j + 1); }
  return [x0, y0, x1, y1]; })();
function fitSite() {                                  // Krishna's frame, 1 Dec: the outline is 919 px tall in 1080, centred left of the panel
  let bb = null; try { const b = $("belt").getBBox(); if (b.height > 0) bb = [b.x, b.y, b.x + b.width, b.y + b.height]; } catch (e) {}
  const B = S.sec === "bottom", pan = panOf(), box = bb || beltBox, w = box[2] - box[0], h = box[3] - box[1];
  const k = Math.min(B ? (MH - SH) * 0.9 / h : MH * 919 / 1080 / h, (B ? MW : MW - SW) * 0.94 / w);   // scale as if the panel were there: it never jumps
  const aw = B ? MW : MW - SW * pan, ah = B ? MH - SH * pan : MH;                                  // centre in the space the panel leaves
  return { k, tx: aw / 2 - (box[0] + w / 2) * k, ty: ah / 2 - (box[1] + h / 2) * k };
}
function fitBox(box, pad) {
  const B = S.sec === "bottom", pan = panOf(), aw = B ? MW : MW - SW * pan, ah = B ? MH - SH * pan : MH;
  const w = box[2] - box[0], h = box[3] - box[1], k = Math.min(aw * (1 - 2 * pad) / w, ah * (1 - 2 * pad) / h);
  return { k, tx: aw / 2 - (box[0] + w / 2) * k, ty: ah / 2 - (box[1] + h / 2) * k };
}

// ---------- the satellite base: the hook's Sentinel-2 cloudless 2023 mosaic, greyscale, warped to the kit frame (build_satellite.py) ----------
// inner: 3816 x 4043 px of 25 m = 477 x 505.4 mm on the frame; outer and far: the same mosaic further out, coarser, fading at the edges; pj: all of Punjab (title page).
const SA = typeof SOUTHASIA_LAYER !== "undefined" ? SOUTHASIA_LAYER : null;   // HOOK COPY: India and the belt
const SAT = { inner: { img: new Image(), x: 0, y: 0, w: 3816 / 8, h: 4043 / 8 }, outer: { img: new Image(), x: -200, y: -200, w: 2192 * .4, h: 2264 * .4, fade: 150 },
              far: { img: new Image(), x: -500, y: -500, w: 1846 * .8, h: 1882 * .8, fade: 100 },
              pj: typeof PUNJAB_LAYER !== "undefined" ? { img: new Image(), ...PUNJAB_LAYER.sat, fade: 160 } : null,
              sa: SA ? { img: new Image(), ...SA.sat, fade: 1500 } : null, saB: SA ? { img: new Image(), ...SA.satBelt, fade: 300 } : null };   // HOOK COPY
let satN = 0;                                         // images loaded so far (the cached base redraws as each arrives)
for (const k of ["inner", "outer", "far", "pj", "sa", "saB"]) { const L = SAT[k]; if (!L) continue; L.img.onload = () => { L.ok = true; L.src = k === "inner" ? L.img : faded(L); satN++; dirty = true;
  // HOOK COPY (9 Dec): then as an ImageBitmap, the same pixels, which the GPU keeps: drawing it is several times faster than the faded canvas or the <img>
  if (window.createImageBitmap) createImageBitmap(L.src).then(async b => { L.src = b; L.mips = [b]; dirty = true;
    // and a chain of halves, each shrunk once with high quality, for frames while the camera moves (drawBase)
    for (let m = b; m.width > 256 && m.height > 256;) { m = await createImageBitmap(m, { resizeWidth: Math.round(m.width / 2), resizeHeight: Math.round(m.height / 2), resizeQuality: "high" }); L.mips.push(m); }
  }).catch(() => {});
  if (k === "inner" && L.img.decode) L.img.decode().catch(() => {}); }; }   // decode the 15-megapixel mosaic now, not on the flight's first frame over it
if (S.base === "dark") { SAT.inner.img.src = "data/satellite_s2_2023.jpg"; SAT.outer.img.src = "data/satellite_s2_2023_outer.jpg"; SAT.far.img.src = "data/satellite_s2_2023_far.jpg"; if (SAT.pj) SAT.pj.img.src = "data/satellite_s2_2023_punjab.jpg";
  if (SAT.sa) { SAT.sa.img.src = "data/satellite_s2_2023_southasia.jpg"; SAT.saB.img.src = "data/satellite_s2_2023_belt.jpg"; } }
function faded(L) {                                   // alpha ramps 0 -> 1 over L.fade mm from each edge
  const w = L.img.naturalWidth, h = L.img.naturalHeight, cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const g = cv.getContext("2d"); g.drawImage(L.img, 0, 0); g.globalCompositeOperation = "destination-in";
  const fx = L.fade / L.w, fy = L.fade / L.h;
  for (const [x0, y0, x1, y1, f] of [[0, 0, w, 0, fx], [0, 0, 0, h, fy]]) {
    const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(f, "#000"); gr.addColorStop(1 - f, "#000"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  return cv;
}
// HOOK COPY: each view shows only its own mosaic (the sharper ones would read as patches; the Punjab one has a hole west of the title page's view).
// Each set is cached on its own layer (drawMap), so a cross-fade only changes the layer's opacity instead of redrawing the images every frame.
const SAT_SETS = { exhibition: ["pj", "far", "outer", "inner"], india: ["sa"], belt: ["saB"] };
// fast (the camera is moving): each image's pre-shrunk copy closest above the size it is drawn at, with plain smoothing (about 8x quicker than
// "high" on the full image, and never shrunk by more than half, so no shimmer). At rest the full image with "high", as before (drawMap redraws it).
function drawBase(c, set = "exhibition", fast = false) {
  if (S.base === "paper") return;        // the Figma export draws the base on its own layer
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = fast ? "low" : "high"; c.globalAlpha = TU.satA;     // satellite brightness (on the black ground)
  for (const L of SAT_SETS[set].map(k => SAT[k])) { if (!L || !L.ok) continue; const w = L.w * S.k, h = L.h * S.k; let im = L.src;
    if (fast && L.mips) { const px = w * S.dpr; for (const m of L.mips) if (m.width >= px) im = m; }
    c.drawImage(im, S.tx + L.x * S.k, S.ty + L.y * S.k, w, h); }
  c.globalAlpha = 1;
}

// ---------- the water lines, out to the screen's edge (2 Dec: OpenStreetMap, build_water.py), and step 1's borders (build_borders.py) ----------
// Drawn on the base canvas, under the dots, in the kit frame's mm; widths are screen px from the tuning panel (lwCanal ...), as the SVG drew them.
const WATER = typeof WATER_LINES !== "undefined" ? WATER_LINES : null;
const WSTY = [["stream", "lwStream", .3], ["drain", "lwDrain", .4, [3, 2]], ["canal", "lwCanal", .55], ["river", "lwRiver", .6]];   // drawn in this order, rivers on top
const WP = WATER && Object.fromEntries(WSTY.map(([id]) => [id, new Path2D(WATER[id])]));
const BORDER = typeof BORDERS !== "undefined" ? new Path2D(BORDERS.l4 + BORDERS.l2) : null;   // one path: where state and national lines meet, no doubled opacity
function drawWater(c, a, off = 0) {                     // off: device px (the cached layer's margin)
  if (!WP || a < 0.001 || S.base === "paper") return;      // paper: the SVG copy (buildLines), so the Figma export keeps vectors
  const d = S.dpr, k = S.k, col = hex(TU.lcWater, [86, 146, 182]);
  c.save(); c.setTransform(d * k, 0, 0, d * k, d * S.tx + off, d * S.ty + off); c.lineJoin = "round";
  for (const [id, w, al, dash] of WSTY) { const lw = TU[w]; if (!(lw > 0)) continue;
    c.strokeStyle = rgba(col, Math.min(1, al * TU.laWater) * a); c.lineWidth = lw / k; c.setLineDash(dash ? dash.map(v => v / k) : []); c.stroke(WP[id]); }
  c.restore();
}
function drawBorders(c, a) {                              // Krishna, 2 Dec: step 1 only, the site line's white and width at half its opacity
  if (!BORDER || a < 0.001) return; const d = S.dpr, k = S.k;
  c.save(); c.setTransform(d * k, 0, 0, d * k, d * S.tx, d * S.ty); c.lineJoin = c.lineCap = "round";
  c.strokeStyle = rgba(hex(TU.lcBelt, [255, 255, 255]), 0.5 * a); c.lineWidth = TU.lwBelt / k; c.stroke(BORDER); c.restore();
}

// ---------- the key: how to read the map, on every step; it builds up, the step's new layer bright, the rest dimmed (Laura; Krishna 2 Dec) ----------
// Krishna, 2 Dec: bigger, and only what each mark shows (no dates or sources: the caption carries them). Glyphs at 1.2x their first drawing.
const glyph = (w, h, body) => `<svg width="${w * 1.2}" height="${h * 1.2}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
function renderKey() {
  const k = $("key"); if (!k || S.hold) return; k.hidden = !!STEPS[S.step].scene; if (k.hidden) return;   // S.hold: a step change is fading the key out (smoothness, 10 Dec)   // HOOK COPY (10 Dec): no key on the grain steps (none of its marks is on them)
  const st = STEPS[S.step], last = S.step === STEPS.length - 1, w = S.waiting && st.later, on = w ? Object.fromEntries(Object.entries(st.on || {}).filter(([l]) => !st.later.on[l])) : st.on || {},
    isNew = l => last || (w ? st.later.fig0 : st.fig) === l;
  const rows = [
    ["lines", glyph(62, 16, `<path d="M2,13 L14,3 L30,6 L42,2" fill="none" stroke="${TU.lcBlock}" stroke-width="1.2"/><path d="M46,14 Q53,4 60,9" fill="none" stroke="${TU.lcWater}" stroke-width="1.6"/>`),
      `<b>White line</b> = a groundwater block; <b>blue</b> = rivers, canals and drains`],
    ["rice", glyph(62, 20, [.25, .5, 1].map((s, i) => `<circle cx="${8 + i * 20}" cy="10" r="${7 * Math.sqrt(s)}" fill="${rgba(COL.rice)}"/>`).join("")),
      `<b>Dot size</b> = share of the ground in paddy`],
    ["extract", glyph(62, 14, `<circle cx="8" cy="7" r="3" fill="${rgba(UNIT_COL)}"/>`),
      `<b>Red dot</b> = 1 million m³ pumped in a year beyond the safe limit`],
    st.on.section ? ["wells", glyph(62, 34, [5, 10, 20].map((m, i) => `<circle cx="${[10, 26, 46][i]}" cy="17" r="${ringR(m)}" fill="none" stroke="${rgba(FALL)}" stroke-width="1.6"/>`).join("")),
      `<b>Ring</b> = a well's fall in water since 2013 <i>(5 · 10 · 20 m)</i>`]
      // HOOK COPY (Round 2, Krishna): on "On the ground" the rings are one size and mark the section's wells; no size legend
      : ["wells", glyph(62, 34, `<circle cx="17" cy="17" r="${RING_ONE}" fill="none" stroke="${rgba(FALL)}" stroke-width="1.6"/>`), `<b>Ring</b> = one of the 15 monitoring wells in the section`],
    ["fire", glyph(62, 18, `<circle cx="9" cy="9" r="7" fill="${rgba(COL.rice)}"/><path d="M9,2 A7,7 0 0,1 15.6,6.7 L9,9Z" fill="${rgba(COL.ember)}"/>`),
      `<b>Ember slice</b> = share of a dot seen burnt${last ? " <i>(zoom in)</i>" : ""}`],
  ].filter(([l]) => last || on[l]);
  const body = rows.map(([l, g, t]) => `<div class="kr${isNew(l) ? "" : " old"}">${g}<div>${t}</div></div>`).join("");
  k.classList.toggle("tab", last);
  if (!last) { k.innerHTML = `<div class="kh">How to read the map</div>` + body; return; }
  // Explore (Krishna, 2 Dec): the key folds to its header bar, so the map is clear; hover or tap opens it upward. Back / Start again stay below.
  k.innerHTML = `<div class="ktab"><div class="krows">${body}</div><div class="kh">How to read the map</div></div>` +
    `<div class="nav"><button class="back">← Back</button><button class="back restart">Start again</button></div>`;
  k.querySelector(".ktab .kh").onclick = () => k.classList.toggle("open");
  k.querySelector(".ktab").onmouseleave = () => k.classList.remove("open");
  k.querySelector(".back").onclick = () => goStep(S.step - 1); k.querySelector(".restart").onclick = () => showIntro();
}
function setSec(p) {                                  // section on the right or at the bottom; the map refits to the space left
  S.sec = p; document.body.classList.toggle("sec-bottom", p === "bottom");
  document.querySelectorAll("#secsel button").forEach(x => x.classList.toggle("on", x.dataset.s === p));
  resize(); Object.assign(S, FIT); dirty = true;
}

// ---------- water as a count (1 Dec, precedent study): 1 red dot = 100 ha-m = 1 million m³ pumped in a year beyond the safe limit ----------
// per block: (total extraction − annual extractable), INGRES, for the assessment in force; dots placed at random on the block's paddy cells,
// weighted by paddy share (as the Racial Dot Map places people at random within census blocks; said so on the page). Seeded: same places every load.
const FALL = [240, 52, 52], RISE = [90, 150, 220];      // water fell / rose since 2013: map rings and section bars share them
const UNIT_HAM = 100, UNIT_COL = [232, 36, 44];
function rngOf(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const blockCells = BL.map(b => { const idx = [], cum = []; let sum = 0; for (let o = 0; o < NX * NY; o++) if (B0[o] === b.id && P0[o] > 13) { sum += P0[o]; idx.push(o); cum.push(sum); } return { idx, cum, sum }; });
const unitCache = new Map();
function excessHam(b, Y) { const a = assessFor(b, Y); if (!a) return null; const y = b.years[a]; return Math.max(0, y.extraction - y.extractable); }
// the belt's stage of extraction (Krishna, 4 Dec: step 5 carries the hook's slide 6 line): sum of extraction / sum of annual extractable,
// the 11 blocks, for the assessment in force; over-exploited = a block's stage over 100% (CGWB). 2025-26: 268% (FACT_SHEET).
function beltStage(Y) { let e = 0, x = 0, n = 0, m = 0;
  for (const b of BL) { const a = assessFor(b, Y); if (!a) continue; const y = b.years[a]; e += y.extraction; x += y.extractable; m++; if (y.extraction > y.extractable) n++; }
  return { pct: x ? 100 * e / x : null, n, m }; }
function beltStageTxt(Y) { const q = beltStage(Y); if (!q.m || q.pct == null) return "";
  return `${q.n === q.m ? "All " + q.m + " blocks are" : q.n + " of " + q.m + " blocks are"} over-exploited. Together they pump <b>${Math.round(q.pct)}%</b> of the groundwater the ground gives back each year.`; }
function unitDots(Y) {
  const key = BL.map(b => assessFor(b, Y)).join(","); if (unitCache.has(key)) return unitCache.get(key);
  const out = [];
  BL.forEach((b, i) => { const a = assessFor(b, Y), e = excessHam(b, Y); if (!a || !e) return; const n = Math.round(e / UNIT_HAM), C = blockCells[i], r = rngOf(b.id * 10007 + a);
    for (let k = 0; k < n; k++) { const t = r() * C.sum; let lo = 0, hi = C.cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (C.cum[m] < t) lo = m + 1; else hi = m; }
      const o = C.idx[lo]; out.push({ x: (o % NX) + r(), y: Math.floor(o / NX) + r(), b: b.id }); } });
  unitCache.set(key, out); return out;
}
const ringR = drop => (3 + 13 * Math.sqrt(Math.min(25, Math.abs(drop)) / 20)) * TU.ringK;   // well ring: area grows with the fall since 2013 (5 m -> 9.5 px, 10 m -> 12 px, 20 m -> 16 px)

// ---------- the grain, fast (2 Dec): dots are stamped into a pixel buffer, and the picture is kept while the camera moves ----------
// Canvas arcs cost 55-170 ms a frame for the ~100k dots on screen. Here each dot copies a cached coverage mask (radius in 1/8 px, centre in 1/4 px),
// about 6x faster; and a drawn layer is reused, moved and scaled with the camera, until the camera rests for SETTLE ms (or it would leave a gap),
// then drawn sharp again. MARGIN px are drawn beyond each screen edge so a pan has picture to move into.
const RQ = 8, STAMPS = [];
function stampOf(rq, ph) {                            // coverage (0-255) of a disc of radius rq / RQ px, centred at sub-pixel phase ph (4 x 4)
  const key = rq * 16 + ph; let s = STAMPS[key]; if (s) return s;
  const r = rq / RQ, fx = ((ph & 3) + .5) / 4, fy = ((ph >> 2) + .5) / 4, R = Math.ceil(r + 1), n = 2 * R + 1, a = new Uint8Array(n * n), cap = Math.min(1, Math.PI * r * r);
  for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) a[v * n + u] = Math.round(255 * Math.min(cap, Math.max(0, r + .5 - Math.hypot(u - R + .5 - fx, v - R + .5 - fy))));
  return (STAMPS[key] = { R, n, a });
}
const packed = c => (c[0] | c[1] << 8 | c[2] << 16) >>> 0;
// one disc per grid cell into buf (bw x bh px, RGBA little-endian): cell (0, 0)'s corner at ox, oy; p px a cell; disc area = area(o) of the largest (radius R)
function dotsInto(buf, bw, bh, col, ox, oy, p, nx, ny, R, area, alpha) {
  const i0 = Math.max(0, Math.floor(-ox / p) - 1), i1 = Math.min(nx, Math.ceil((bw - ox) / p) + 1);
  const j0 = Math.max(0, Math.floor(-oy / p) - 1), j1 = Math.min(ny, Math.ceil((bh - oy) / p) + 1);
  for (let j = j0; j < j1; j++) { const cy = oy + (j + .5) * p, iy = Math.floor(cy), py = ((cy - iy) * 4) | 0;
    for (let i = i0; i < i1; i++) { const o = j * nx + i, P = area(o); if (!(P > 0)) continue;
      const rq = Math.round(R * Math.sqrt(P) * RQ); if (rq < 1) continue;
      const cx = ox + (i + .5) * p, ix = Math.floor(cx), st = stampOf(rq, (((cx - ix) * 4) | 0) + py * 4), n = st.n, a = st.a, A = alpha ? alpha(o) : 1, x0 = ix - st.R, y0 = iy - st.R;
      for (let v = 0; v < n; v++) { const y = y0 + v; if (y < 0 || y >= bh) continue; const row = y * bw;
        for (let u = 0; u < n; u++) { const x = x0 + u; if (x < 0 || x >= bw) continue; let q = a[v * n + u]; if (!q) continue; if (A !== 1) q = (q * A + .5) | 0;
          if ((buf[row + x] >>> 24) < q) buf[row + x] = (col | q << 24) >>> 0; } } } }
}
const MARGIN = 96, SETTLE = 160; let camAt = 0;
// ZOOM PASS (9 Dec): the layers take turns. A kept layer is redrawn once the camera has stretched it by 25% (s outside 0.8-1.25); every layer
// starts a move from the same picture, so all of them reached 25% on the same frame (4-5 redraws at once: the 150-220 ms frames). Now each
// layer's first redraw in a move comes at its own stretch, 1.25^(i/5) (1.05, 1.09, 1.14, 1.20, 1.25), and 1.25 after that, so their redraws
// fall on different frames. Each is redrawn earlier than before, never later: no layer is ever stretched more than before.
const SLIM = 1.25, NSTAG = 5;
const layerCache = (stag = NSTAG - 1) => ({ cv: document.createElement("canvas"), key: null, cam: null, stale: false, stag, lim: SLIM });
const C_CTX = layerCache(1), C_RICE = layerCache(2), C_FIRE = layerCache(3), C_PJ = layerCache(3), C_SAT = layerCache(0), C_WATER = layerCache(4), C_SA = layerCache(1), C_SAB = layerCache(2);
const CACHES = [C_CTX, C_RICE, C_FIRE, C_PJ, C_SAT, C_WATER, C_SA, C_SAB];
function onLayer(fn) { return (cv, md) => { const g = cv.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); fn(g, md); }; }
function cached(C, key, render, c, alpha, now) {
  const d = S.dpr, md = Math.round(MARGIN * d), w = mapC.width + 2 * md, h = mapC.height + 2 * md, cam = C.cam;
  const same = cam && cam.k === S.k && cam.tx === S.tx && cam.ty === S.ty;
  let s = 1, dx = -md, dy = -md, redo = C.key !== key || !cam || C.cv.width !== w || C.cv.height !== h;
  if (!redo && !same) {
    s = S.k / cam.k; dx = (-md - cam.tx * d) * s + S.tx * d; dy = (-md - cam.ty * d) * s + S.ty * d;
    redo = now - camAt >= SETTLE || s < 1 / C.lim || s > C.lim || level() !== cam.L || dx > 0 || dy > 0 || dx + w * s < mapC.width || dy + h * s < mapC.height;
  }
  if (redo) { if (C.cv.width !== w || C.cv.height !== h) { C.cv.width = w; C.cv.height = h; }
    render(C.cv, md); C.key = key; C.cam = { k: S.k, tx: S.tx, ty: S.ty, L: level() }; s = 1; dx = dy = -md;
    C.lim = now - camAt < SETTLE ? SLIM : Math.pow(SLIM, (C.stag + 1) / NSTAG); }   // zoom pass: drawn at rest, the next move's first redraw comes at this layer's turn
  C.stale = !redo && !same;
  if (alpha > 0.001) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = Math.min(1, alpha); c.imageSmoothingEnabled = true; c.drawImage(C.cv, dx, dy, w * s, h * s); c.restore(); }
}
function rasterInto(cv, fill) {                       // a pixel buffer the size of the layer, filled, then put on its canvas
  if (!cv._im || cv._im.width !== cv.width || cv._im.height !== cv.height) { cv._im = new ImageData(cv.width, cv.height); cv._buf = new Uint32Array(cv._im.data.buffer); }
  cv._buf.fill(0); fill(cv._buf, cv.width, cv.height); cv.getContext("2d").putImageData(cv._im, 0, 0);
}
const gridKey = (...v) => [...v, TU.riceR, TU.pitch, MW, MH, S.dpr].join("|");
function renderRice(tR) { return (cv, md) => { const d = S.dpr, L = level(), Pm = PYR[L], p = L * S.k * d;
  rasterInto(cv, (buf, w, h) => dotsInto(buf, w, h, packed(COL.rice), S.tx * d + md, S.ty * d + md, p, Pm.nx, Pm.ny, TU.riceR * p * tR, o => Pm.B[o] && Pm.P[o] >= .02 ? Pm.P[o] : 0)); }; }
function renderCtx(tR) { return (cv, md) => { const d = S.dpr, L = level(), Cm = CPYR[L], p = L * S.k * d;     // the surroundings, grey; the same rule, fading in steps at the data's edge
  rasterInto(cv, (buf, w, h) => dotsInto(buf, w, h, packed(COL.ctx), (S.tx + CX.ox * S.k) * d + md, (S.ty + CX.oy * S.k) * d + md, p, Cm.nx, Cm.ny, TU.riceR * p * tR,
    o => Cm.belt[o] || Cm.F[o] <= 0 || Cm.P[o] < .02 ? 0 : Cm.P[o], o => (Math.min(CTX_BUCKETS - 1, Math.floor(Cm.F[o] * CTX_BUCKETS)) + 1) / CTX_BUCKETS)); }; }
// fire: a slice of the rice dot, from 12 o'clock clockwise, = share of its paddy seen burnt. Stamped like the dots: a mask per
// (radius in 1/8 px, sub-pixel phase, share in 1/48ths), its coverage from 4 x 4 samples a pixel.
const SECT = [], SQ = 48, SANG = [];
// ZOOM PASS (9 Dec): each pixel's 16 samples, once per (radius, phase): the smallest share (in 1/48ths) whose slice covers the sample, by the
// same test as before (th <= sq / SQ * 2π), 255 outside the disc. A slice mask is then a count, with no atan2: the same pixels, ~20x quicker
// (sectorOf was 20-35% of the main thread on the zooms with fire). Built at load for every size the talk reaches (prebuild).
function anglesOf(rq, ph) {
  const key = rq * 16 + ph; let g = SANG[key]; if (g) return g;
  const r = rq / RQ, fx = ((ph & 3) + .5) / 4, fy = ((ph >> 2) + .5) / 4, R = Math.ceil(r + 1), n = 2 * R + 1, m = new Uint8Array(n * n * 16), r2 = r * r;
  for (let v = 0; v < n; v++) for (let u = 0; u < n; u++)
    for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < 4; sx++) { const dx = u - R + (sx + .5) / 4 - fx, dy = v - R + (sy + .5) / 4 - fy, i = (v * n + u) * 16 + sy * 4 + sx;
      if (dx * dx + dy * dy > r2) { m[i] = 255; continue; } let th = Math.atan2(dx, -dy); if (th < 0) th += 2 * Math.PI;
      let q = Math.max(0, Math.ceil(th / (2 * Math.PI) * SQ) - 1); while (!(th <= q / SQ * 2 * Math.PI)) q++; m[i] = q; }
  return (SANG[key] = { R, n, m });
}
function sectorOf(rq, ph, sq) {
  const key = (rq * 16 + ph) * (SQ + 1) + sq; let s = SECT[key]; if (s) return s;
  if (!sectorOf.old) { const { R, n, m } = anglesOf(rq, ph), a = new Uint8Array(n * n);
    for (let p = 0, i = 0; p < n * n; p++) { let hit = 0; for (const e = i + 16; i < e; i++) if (m[i] <= sq) hit++; a[p] = Math.round(hit / 16 * 255); }
    return (SECT[key] = { R, n, a }); }
  const r = rq / RQ, fx = ((ph & 3) + .5) / 4, fy = ((ph >> 2) + .5) / 4, R = Math.ceil(r + 1), n = 2 * R + 1, a = new Uint8Array(n * n), amax = sq / SQ * 2 * Math.PI, r2 = r * r;
  for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) { let hit = 0;
    for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < 4; sx++) { const dx = u - R + (sx + .5) / 4 - fx, dy = v - R + (sy + .5) / 4 - fy;
      if (dx * dx + dy * dy > r2) continue; let th = Math.atan2(dx, -dy); if (th < 0) th += 2 * Math.PI; if (th <= amax) hit++; }
    a[v * n + u] = Math.round(hit / 16 * 255); }
  return (SECT[key] = { R, n, a });
}
function renderFire(tF, fy) { return (cv, md) => {
  const d = S.dpr, L = level(), Pm = PYR[L], p = L * S.k * d, Rmax = TU.riceR * p, ox = S.tx * d + md, oy = S.ty * d + md, col = packed(COL.ember), Fy = Pm.F[fy];
  rasterInto(cv, (buf, bw, bh) => {
    const i0 = Math.max(0, Math.floor(-ox / p) - 1), i1 = Math.min(Pm.nx, Math.ceil((bw - ox) / p) + 1), j0 = Math.max(0, Math.floor(-oy / p) - 1), j1 = Math.min(Pm.ny, Math.ceil((bh - oy) / p) + 1);
    for (let j = j0; j < j1; j++) { const cy = oy + (j + .5) * p, iy = Math.floor(cy), py = ((cy - iy) * 4) | 0;
      for (let i = i0; i < i1; i++) { const o = j * Pm.nx + i, P = Pm.P[o]; if (P < .02 || !Pm.B[o]) continue;
        const sh = Math.min(1, Fy[o] / P) * tF, ro = Math.max(Rmax * Math.sqrt(P), 1.6 * d);
        if (!(sh > 0.004) || sh * ro * ro * 3.1416 <= 0.35 * d * d) continue;          // skip slices under ~0.35 px² (invisible)
        const sq = Math.max(1, Math.round(sh * SQ)), cx = ox + (i + .5) * p, ix = Math.floor(cx), st = sectorOf(Math.round(ro * RQ), (((cx - ix) * 4) | 0) + py * 4, sq);
        const n = st.n, a = st.a, x0 = ix - st.R, y0 = iy - st.R;
        for (let v = 0; v < n; v++) { const y = y0 + v; if (y < 0 || y >= bh) continue; const row = y * bw;
          for (let u = 0; u < n; u++) { const x = x0 + u; if (x < 0 || x >= bw) continue; const q = a[v * n + u]; if (q && (buf[row + x] >>> 24) < q) buf[row + x] = (col | q << 24) >>> 0; } } } } }); }; }

// ---------- the grain's level ----------
function level() { for (const L of LEVELS) if (L * S.k >= TU.pitch) return L; return 8; }

// ---------- the title page: Punjab, as the hook's slide 3 (Krishna's tuning, hook_tune.json slide 3), then one flight down to the 11 blocks ----------
const PJ = typeof PUNJAB_LAYER !== "undefined" ? PUNJAB_LAYER : null;
const PJP = PJ && Object.fromEntries(Object.entries(PJ.d).map(([k, d]) => [k, new Path2D(d)]));
const PJG = PJ && dec(PJ.grain.b64);
const PJS = {   // hook slide 3: px at 1920 x 1080, scaled with the screen as the hook does (its tuning "w" x scale())
  states: { col: [255, 255, 255], a: 0.35, w: 0.75 }, districts: { col: [255, 255, 255], a: 0.75, w: 0.5 }, canals: { col: [96, 144, 169], a: 1, w: 1.5 }, rivers: { col: [111, 172, 206], a: 1, w: 4 },
  punjab_line: { col: [255, 255, 255], a: 1, w: 2.25 }, india_line: { col: [255, 255, 255], a: 1, w: 2.5 }, area: { col: [255, 255, 255], a: 1, w: 2, dot: true } };
const hookScale = () => Math.min(innerWidth / 1920, innerHeight / 1080);
let hatchPat = null;
const tcase = (t, m) => m === "upper" ? t.toUpperCase() : m === "lower" ? t.toLowerCase() : m === "title" ? t.replace(/\b\w/g, x => x.toUpperCase()) : t;
const TXT = (key, def) => (TU.txt && TU.txt[key] != null && TU.txt[key] !== "") ? TU.txt[key] : def;
const LOFF = key => (TU.lab && TU.lab[key]) || { dx: 0, dy: 0 };          // dragged label offsets, in map mm (they follow the zoom)
let LBOX = [];                                                             // the title page's label boxes on screen, for dragging (layers_tune.js)
function drawIntro(c, now) {
  const a = S.t.intro * (1 - S.t.pre); if (!PJ || a < 0.001 || !(S.k > 0) || !(TU.riceR > 0)) { C_PJ.stale = false; return; }
  const d = S.dpr, k = S.k, g = PJ.grain; LBOX = [];
  // grain: the 2021 rice across Punjab, 1.6 km dots
  cached(C_PJ, gridKey("pj", TU.riceCol), (cv, md) => rasterInto(cv, (buf, w, h) => dotsInto(buf, w, h, packed(COL.rice), (S.tx + g.x * k) * d + md, (S.ty + g.y * k) * d + md,
    g.cell * k * d, g.nx, g.ny, TU.riceR * g.cell * k * d, o => { const P = PJG[o] / 255; return P < 0.03 ? 0 : P; })), c, a * TU.pjRiceA, now);
  c.save(); c.globalAlpha = a;
  c.setTransform(d * k, 0, 0, d * k, d * S.tx, d * S.ty);              // map mm from here
  const big = new Path2D(); big.rect(-20000, -20000, 40000, 40000);
  const outP = new Path2D(); outP.addPath(big); outP.addPath(PJP.punjab); c.fillStyle = `rgba(0,0,0,${TU.pjDimP})`; c.fill(outP, "evenodd");   // outside Punjab
  // ZOOM PASS (9 Dec): the darkening outside India arrives with the Punjab photos (saX), late on belt → Punjab. This layer's India outline
  // stops at straight lines just beyond the Punjab view, so seen from the wide belt view its darkening showed as dark rectangles.
  // Back (Punjab → belt) and at rest it is as before: saX and 1 - pre run together there.
  c.globalAlpha = S.t.intro * Math.min(1 - S.t.pre, S.t.saX);
  const outI = new Path2D(); outI.addPath(big); outI.addPath(PJP.india); c.fillStyle = `rgba(0,0,0,${TU.pjDimI})`; c.fill(outI, "evenodd");   // outside India
  c.globalAlpha = a;
  const hk = `${TU.pjHatchA}|${TU.pjHatchSp}|${TU.pjAreaCol}|${d}`;      // the 11 blocks' hatch
  if (!hatchPat || hatchPat.k !== hk) { const sp = TU.pjHatchSp, h = document.createElement("canvas"); h.width = h.height = sp * d; const hc = h.getContext("2d");
    hc.strokeStyle = rgba(hex(TU.pjAreaCol, [255, 255, 255]), TU.pjHatchA); hc.lineWidth = d; hc.beginPath(); hc.moveTo(0, sp * d); hc.lineTo(sp * d, 0); hc.stroke();
    hatchPat = c.createPattern(h, "repeat"); hatchPat.k = hk; }
  c.save(); c.clip(PJP.area); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = hatchPat; c.fillRect(0, 0, MW * d, MH * d); c.restore();
  const hs = hookScale();
  for (const id of ["states", "districts", "canals", "rivers", "punjab_line", "india_line", "area"]) {
    const st = PJS[id]; if (!PJP[id]) continue; const w = TU["pjw_" + id] ?? st.w, al = TU["pja_" + id] ?? st.a, col = hex(TU["pjc_" + id], st.col);
    if (w <= 0 || al <= 0) continue; c.strokeStyle = rgba(col, al); c.lineWidth = w * hs / k; c.lineJoin = c.lineCap = "round";
    c.setLineDash(st.dot ? [0, 4.2 * hs / k] : []); c.stroke(PJP[id]); }
  c.setLineDash([]); c.setTransform(d, 0, 0, d, 0, 0);
  const label = (key, txt, x, y, font, fill, align, base, stroke, sw, ls) => {        // one canvas label, draggable, recorded for hit tests
    const o = LOFF(key); x += o.dx * k; y += o.dy * k; c.font = font; c.textAlign = align; c.textBaseline = base;
    if ("letterSpacing" in c) c.letterSpacing = ls || "0px";
    if (sw > 0) { c.lineWidth = sw; c.strokeStyle = stroke; c.strokeText(txt, x, y); } c.fillStyle = fill; c.fillText(txt, x, y);
    const w = c.measureText(txt).width, fs = parseFloat(font.match(/(\d+(\.\d+)?)px/)[1]);
    const x0 = align === "center" ? x - w / 2 : x, y0 = base === "middle" ? y - fs / 2 : y - fs; LBOX.push({ key, x: x0, y: y0, w, h: fs * 1.2 });
  };
  // names: Punjab large, its neighbours small
  const it = v => v ? "italic " : "";                // italic switches (Text tab), 2 Dec
  for (const n of PJ.names) { const x = S.tx + n.x * k, y = S.ty + n.y * k; if (x < -300 || x > MW + 300 || y < -50 || y > MH + 50) continue;
    const B = n.k === "big", fs = (B ? TU.tBigS : TU.tSmallS) * Math.max(.7, hs), t = tcase(TXT("name:" + n.t, n.t), B ? TU.tBigCase : TU.tSmallCase);
    label("name:" + n.t, t, x, y, `${it(B ? TU.tBigI : TU.tSmallI)}${B ? 800 : 700} ${fs}px Inter`, rgba(hex(B ? TU.tBigC : TU.tSmallC, [255, 255, 255]), B ? TU.tBigA : TU.tSmallA), "center", "middle",
      "rgba(0,0,0,.55)", B ? 5 : 3, `${(B ? TU.tBigLS : TU.tSmallLS) * fs}px`); }
  // callout to the 11 blocks: its point stays on the blocks; the text and the elbow move with the drag
  { const ax = S.tx + PJ.area_pt[0] * k, ay = S.ty + PJ.area_pt[1] * k, o = LOFF("pjcall"), lx = ax + 150 * hs + o.dx * k, ly = ay - 120 * hs + o.dy * k;
    c.strokeStyle = rgba(hex(TU.tCallLineC, [255, 255, 255]), .9); c.lineWidth = TU.tCallLineW; c.beginPath(); c.moveTo(ax, ay); c.lineTo(lx, ly); c.lineTo(lx + 16, ly); c.stroke();
    c.beginPath(); c.arc(ax, ay, 3, 0, 6.2832); c.fillStyle = rgba(hex(TU.tCallLineC, [255, 255, 255])); c.fill();
    const fs1 = TU.tCallS * Math.max(.75, hs), fs2 = fs1 * .87, col = hex(TU.tCallC, [255, 255, 255]);
    const t1 = tcase(TXT("pjcall1", "Sangrur and Barnala"), TU.tCallCase), t2 = tcase(TXT("pjcall2", "the 11 blocks of this map"), TU.tCallCase);
    c.textBaseline = "alphabetic"; c.textAlign = "left"; c.lineWidth = 4; c.strokeStyle = "rgba(0,0,0,.7)";
    c.font = `${it(TU.tCallI)}700 ${fs1}px Inter`; c.strokeText(t1, lx + 22, ly - 8); c.fillStyle = rgba(col); c.fillText(t1, lx + 22, ly - 8);
    const w1 = c.measureText(t1).width; c.font = `${it(TU.tCallI)}500 ${fs2}px Inter`; c.strokeText(t2, lx + 22, ly + 10); c.fillStyle = rgba(col, .8); c.fillText(t2, lx + 22, ly + 10);
    LBOX.push({ key: "pjcall", x: lx + 22, y: ly - 8 - fs1, w: Math.max(w1, c.measureText(t2).width), h: fs1 + fs2 + 22 }); }
  // the five rivers' names
  for (const r of PJ.rivers) { const x = S.tx + r.x * k + 8, y = S.ty + r.y * k - 6; if (x < -100 || x > MW + 100 || y < -30 || y > MH + 30) continue;
    label("river:" + r.name, tcase(TXT("river:" + r.name, r.name), TU.tRivCase), x, y, `${it(TU.tRivI)}600 ${TU.tRivS * Math.max(.75, hs)}px Inter`, rgba(hex(TU.tRivC, [150, 200, 228])),
      "left", "alphabetic", "rgba(0,0,0,.65)", 3); }
  if ("letterSpacing" in c) c.letterSpacing = "0px";
  c.restore();
}

// HOOK COPY: India and the belt (build_southasia.py), drawn as the title page draws Punjab: outside India dimmed, white lines, the belt hatched
const SAP = SA && Object.fromEntries(Object.entries(SA.d).map(([k, d]) => [k, new Path2D(d)]));
let beltPat = null, SALBOX = [];                       // SALBOX: India and belt labels on screen, for dragging (Tune → Layout → Move)
function drawSA(c) {
  const a = S.t.pre; if (!SA || a < 0.001 || !(S.k > 0)) return;
  const d = S.dpr, k = S.k, hs = hookScale(), I = S.t.saI, B = S.t.saB, it = v => v ? "italic " : "";
  c.save(); c.setTransform(d * k, 0, 0, d * k, d * S.tx, d * S.ty);
  const big = new Path2D(); big.rect(-1e6, -1e6, 2e6, 2e6);
  const outI = new Path2D(); outI.addPath(big); outI.addPath(SAP.india); c.globalAlpha = a; c.fillStyle = `rgba(0,0,0,${TU.saDim ?? TU.pjDimI})`; c.fill(outI, "evenodd");
  if (B > 0.001) {                                    // the belt, hatched in the rice colour
    const sp = TU.pjHatchSp, hk = `${sp}|${TU.riceCol}|${TU.saHatchA}|${d}`;
    if (!beltPat || beltPat.k !== hk) { const h = document.createElement("canvas"); h.width = h.height = sp * d; const hc = h.getContext("2d");
      hc.strokeStyle = rgba(COL.rice, TU.saHatchA ?? 0.95); hc.lineWidth = d; hc.beginPath(); hc.moveTo(0, sp * d); hc.lineTo(sp * d, 0); hc.stroke(); beltPat = c.createPattern(h, "repeat"); beltPat.k = hk; }
    c.save(); c.globalAlpha = a * B; c.clip(SAP.belt); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = beltPat; c.fillRect(0, 0, MW * d, MH * d); c.restore(); }
  const line = (id, col, al, w) => { if (!SAP[id] || al <= 0.001) return; c.globalAlpha = a * al; c.strokeStyle = rgba(col); c.lineWidth = w * hs / k; c.lineJoin = c.lineCap = "round"; c.stroke(SAP[id]); };
  line("countries", [255, 255, 255], TU.saCountryA ?? 0.3, TU.saCountryW ?? 0.75);
  line("rivers", hex(TU.pjc_rivers, PJS.rivers.col), TU.saRiverA ?? 0.8, (TU.saRiverW ?? 1.5) * (1 + 0.5 * B));
  line("states", [255, 255, 255], TU.saStateA ?? PJS.states.a, TU.saStateW ?? PJS.states.w);
  line("india_line", hex(TU.pjc_india_line, PJS.india_line.col), PJS.india_line.a, TU.saIndiaW ?? TU.pjw_india_line ?? PJS.india_line.w);
  line("belt_line", [255, 255, 255], B, TU.saBeltW ?? 1.75);
  c.setTransform(d, 0, 0, d, 0, 0);
  SALBOX = [];
  for (const n of SA.names) {                         // names: India large, its neighbours small; on the belt, the states (Tune: words, sizes, drag)
    const al = n.v === "india" ? I : B; if (al < 0.001) continue;
    const key = `sa:${n.v}:${n.t}`, o = LOFF(key), x = S.tx + (n.x + o.dx) * k, y = S.ty + (n.y + o.dy) * k; if (x < -300 || x > MW + 300 || y < -50 || y > MH + 50) continue;
    const Bg = n.k === "big", fs = (Bg ? TU.saBigS ?? TU.tBigS : TU.saSmallS ?? TU.tSmallS) * Math.max(.7, hs), t = tcase(TXT(key, n.t), Bg ? TU.tBigCase : TU.tSmallCase);
    c.globalAlpha = a * al; c.font = `${it(Bg ? TU.tBigI : TU.tSmallI)}${Bg ? 800 : 700} ${fs}px Inter`; c.textAlign = "center"; c.textBaseline = "middle";
    if ("letterSpacing" in c) c.letterSpacing = `${(Bg ? TU.tBigLS : TU.tSmallLS) * fs}px`;
    c.lineWidth = Bg ? 5 : 3; c.strokeStyle = "rgba(0,0,0,.55)"; c.strokeText(t, x, y);
    c.fillStyle = rgba(hex(Bg ? TU.tBigC : TU.tSmallC, [255, 255, 255]), Bg ? TU.tBigA : TU.tSmallA); c.fillText(t, x, y);
    const w = c.measureText(t).width; SALBOX.push({ key, x: x - w / 2, y: y - fs / 2, w, h: fs * 1.2 }); }
  if ("letterSpacing" in c) c.letterSpacing = "0px";
  if (B > 0.001) {                                    // callout to the belt, as the title page's to the 11 blocks; its point stays on the belt, the text and elbow drag
    const o = LOFF("sacall"), ax = S.tx + SA.belt_pt[0] * k, ay = S.ty + SA.belt_pt[1] * k, lx = ax + 170 * hs + o.dx * k, ly = ay - 150 * hs + o.dy * k;
    c.globalAlpha = a * B; c.strokeStyle = rgba(hex(TU.tCallLineC, [255, 255, 255]), .9); c.lineWidth = TU.tCallLineW;
    c.beginPath(); c.moveTo(ax, ay); c.lineTo(lx, ly); c.lineTo(lx + 16, ly); c.stroke();
    c.beginPath(); c.arc(ax, ay, 3, 0, 6.2832); c.fillStyle = rgba(hex(TU.tCallLineC, [255, 255, 255])); c.fill();
    const fs1 = (TU.saCallS ?? TU.tCallS) * Math.max(.75, hs), fs2 = fs1 * .87, col = hex(TU.tCallC, [255, 255, 255]);
    const t1 = tcase(TXT("sacall1", "Punjab and Haryana"), TU.tCallCase), t2 = tcase(TXT("sacall2", "the Green Revolution belt"), TU.tCallCase);
    c.textBaseline = "alphabetic"; c.textAlign = "left"; c.lineWidth = 4; c.strokeStyle = "rgba(0,0,0,.7)";
    c.font = `${it(TU.tCallI)}700 ${fs1}px Inter`; c.strokeText(t1, lx + 22, ly - 8); c.fillStyle = rgba(col); c.fillText(t1, lx + 22, ly - 8);
    const w1 = c.measureText(t1).width; c.font = `${it(TU.tCallI)}500 ${fs2}px Inter`; c.strokeText(t2, lx + 22, ly + 10); c.fillStyle = rgba(col, .8); c.fillText(t2, lx + 22, ly + 10);
    SALBOX.push({ key: "sacall", x: lx + 22, y: ly - 8 - fs1, w: Math.max(w1, c.measureText(t2).width), h: fs1 + fs2 + 22 }); }
  c.restore();
}
// the title page's camera: Punjab in the space right of the title card
function punjabView() {
  const b = PJ.punjab_bbox, w = b[2] - b[0], h = b[3] - b[1], left = Math.min(MW * 0.42, 720 * Math.min(1, MW / 1920, MH / 1080));
  const aw = Math.max(100, MW - left - 60), ah = Math.max(100, MH - 140), k = Math.min(aw / w, ah / h);      // 70 px clear above and below Punjab
  return { k, tx: left + 30 + aw / 2 - (b[0] + w / 2) * k, ty: 70 + ah / 2 - (b[1] + h / 2) * k };
}
// one continuous flight: scale in log space, the centre with it (no swing), 5 s, nothing can be clicked meanwhile
function flyLong(to, ms, done) {
  stopCam();                                         // HOOK COPY (10 Dec): a new flight replaces any camera move under way
  const k0 = S.k, k1 = to.k, c0 = [(MW / 2 - S.tx) / k0, (MH / 2 - S.ty) / k0], c1 = [(MW / 2 - to.tx) / k1, (MH / 2 - to.ty) / k1];
  S.flight = { t0: performance.now(), ms, k0, k1, c0, c1, done }; dirty = true;
}
function stepFlight(now) {
  const f = S.flight; if (!f) return; const u = Math.min(1, (now - f.t0) / f.ms), e = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  const lk = Math.log(f.k0) + (Math.log(f.k1) - Math.log(f.k0)) * e, k = Math.exp(lk);
  const w = (k - f.k0) / ((f.k1 - f.k0) || 1);       // the centre follows the zoom, so the target stays in view all the way down
  const cx = f.c0[0] + (f.c1[0] - f.c0[0]) * w, cy = f.c0[1] + (f.c1[1] - f.c0[1]) * w;
  S.k = k; S.tx = MW / 2 - cx * k; S.ty = MH / 2 - cy * k; dirty = true;
  if (u >= 1) { S.flight = null; f.done && f.done(); }
}
function syncCols() {                    // the tuning panel's colours into the arrays every mark uses
  const set = (arr, h) => { const v = hex(h, null); if (v) { arr[0] = v[0]; arr[1] = v[1]; arr[2] = v[2]; } };
  set(COL.rice, TU.riceCol); set(COL.ctx, TU.ctxCol); set(UNIT_COL, TU.unitCol); set(FALL, TU.ringCol); set(COL.ember, TU.fireCol);
}
function drawMap(now = performance.now()) {
  syncCols();
  const c = mctx, d = S.dpr; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, MW, MH);
  bctx.setTransform(d, 0, 0, d, 0, 0); bctx.clearRect(0, 0, MW, MH);
  // the satellite and the water: four large images and ~3,000 lines cost ~35 ms a frame, so both are kept and moved like the dots
  if (S.base !== "paper") for (const [C, set, a] of [[C_SA, "india", S.t.saI], [C_SAB, "belt", S.t.saB], [C_SAT, "exhibition", S.t.saX]]) {   // HOOK COPY: India, the belt, then the exhibition's own
    if (a <= 0.001) { C.stale = C.fast = false; continue; }
    const fast = now - camAt < SETTLE; if (C.fast && !fast) C.key = null;           // drawn fast while moving: redraw at full quality once the camera rests
    cached(C, ["sat", set, TU.satA, satN, MW, MH, d].join("|"), onLayer((g, md) => { g.setTransform(d, 0, 0, d, md, md); drawBase(g, set, fast); C.fast = fast; }), bctx, a, now); }
  if (S.t.dim > 0.001 && S.base !== "paper") { bctx.fillStyle = `rgba(0,0,0,${TU.satDim * S.t.dim})`; bctx.fillRect(0, 0, MW, MH); }   // dimmed under data (Losing Ground)
  const la = S.t.lines * (1 - S.t.intro);
  if (la > 0.001 && WP && S.base !== "paper") cached(C_WATER, ["water", TU.lcWater, TU.lwCanal, TU.lwRiver, TU.lwDrain, TU.lwStream, TU.laWater, MW, MH, d].join("|"),
    onLayer((g, md) => drawWater(g, 1, md)), bctx, la, now); else C_WATER.stale = false;
  drawBorders(bctx, la * S.t.border);
  const tR = S.t.rice, tF = level() >= 4 && !STEPS[S.step].fireAll ? 0 : S.t.fire, fy = fireYear(S.year);     // fire only at 400 m dots or finer (HOOK COPY: but at any zoom on "On the ground")
  if (tR > 0.001) {                               // rice; the surroundings in grey, fading with it when it becomes a ghost
    cached(C_CTX, gridKey("ctx", tR.toFixed(3), TU.ctxCol), renderCtx(tR), c, TU.ctxA * (1 - 0.6 * S.t.gRice), now);
    cached(C_RICE, gridKey("rice", tR.toFixed(3), TU.riceCol), renderRice(tR), c, TU.riceA - (TU.riceA - TU.ghost) * S.t.gRice, now);
  } else C_CTX.stale = C_RICE.stale = false;
  if (S.t.extract > 0.001) {                      // the water, counted: one red dot per million m³ beyond the safe limit
    const ua = S.t.extract * (1 - 0.72 * S.t.gUnits), ur = Math.max(1.8, Math.min(5, 1.4 * Math.sqrt(S.k))) * TU.unitK, U = new Path2D();
    for (const q of unitDots(S.year)) { const x = S.tx + q.x * S.k, y = S.ty + q.y * S.k; if (x < -6 || x > MW + 6 || y < -6 || y > MH + 6) continue; U.moveTo(x + ur, y); U.arc(x, y, ur, 0, 6.2832); }
    c.fillStyle = rgba(UNIT_COL, ua * TU.unitA); c.fill(U);
  }
  if (tF > 0.001 && fy) cached(C_FIRE, gridKey("fire", tF.toFixed(3), fy, TU.fireCol), renderFire(tF, fy), c, 0.97, now); else C_FIRE.stale = false;
  drawSA(c); drawIntro(c, now);
  // wells in plan: a ring on the grain; with the section on, a line runs from each well across to the section
  if (S.t.wells > 0.01) {
    c.save(); c.globalAlpha = S.t.wells;
    const plumb = S.t.section > 0.5, dk = S.base === "dark", WL = dk ? [255, 255, 255] : COL.navy;
    // HOOK COPY (Round 2, 10 Dec): without the section panel the rings are the section page's 15 wells (FLIP_DATA), and nothing else is drawn
    // (no faint points), so every mark on the map has a well to land on in the flip. S.noRings: the flip takes the rings off its snapshot.
    const rows = plumb ? sectionRows() : flipRows(), inRows = new Map(rows.map(r => [r.w, r]));
    if (plumb) for (const w of W) {                         // wells not in the section: a small faint point, for reference
      if (inRows.has(w)) continue; const x = S.tx + w.x * S.k, y = S.ty + w.y * S.k; if (x < -10 || x > MW + 10 || y < -10 || y > MH + 10) continue;
      c.fillStyle = rgba(WL, S.hw === w ? .9 : .35); c.beginPath(); c.arc(x, y, 1.6, 0, 6.2832); c.fill();
    }
    if (plumb) for (const r of rows) {           // wells in the section: a solid leader straight across to the panel, at the well's own height
      const hot = S.hw === r.w; c.strokeStyle = rgba(hot ? COL.red : WL, hot ? 1 : TU.leadA); c.lineWidth = hot ? Math.max(1.4, TU.leadW + .6) : TU.leadW;
      const e0 = ringR(r.d - r.b);
      c.beginPath(); if (S.sec === "bottom") { c.moveTo(r.x, r.y + e0); c.lineTo(r.x, edgeY()); } else { c.moveTo(r.x + e0, r.y); c.lineTo(edgeX(), r.y); } c.stroke();
    }
    if (!S.noRings) for (const r of rows) {      // ring: area grows with the measured fall since 2013; the rice shows through it
      const hot = S.hw === r.w, rr = r.rr || ringR(r.d - r.b), fell = r.rr || r.d >= r.b;   // r.rr: the last screen's one size (HOOK COPY)
      c.strokeStyle = dk ? "rgba(0,0,0,.55)" : rgba(COL.paper, .8); c.lineWidth = hot ? 4.6 : 3.8; c.beginPath(); c.arc(r.x, r.y, rr, 0, 6.2832); c.stroke();
      c.strokeStyle = rgba(fell ? FALL : RISE); c.lineWidth = hot ? TU.ringW + .8 : TU.ringW; c.beginPath(); c.arc(r.x, r.y, rr, 0, 6.2832); c.stroke();
      c.fillStyle = rgba(WL); c.beginPath(); c.arc(r.x, r.y, 1.8, 0, 6.2832); c.fill();
    }
    c.restore();
  }
}

// ---------- the section, on the right: the map's north–south axis; one mark per well, its 2013 level to its latest, the drop in red ----------
// Only wells read in 2013 (pre-monsoon where a well has two or more readings) and in the 3 years up to the year shown, in the 11 blocks, in view.
const BASE = 2013;
function level2013(w) { const r = w.use.filter(q => Math.abs(q[0] - (BASE + .4)) <= 1.1); return r.length ? r.reduce((s, q) => s + q[1], 0) / r.length : null; }
// depth axis: fixed across years, from the wells that can enter the section (read in 2013; readings since 2012): 45.2 m -> 0-50 m.
const DMAX = Math.ceil(Math.max(...W.filter(w => w.blockRef && level2013(w) != null).flatMap(w => w.use.filter(r => r[0] >= BASE - 1).map(r => r[1]))) / 10) * 10;
const SEC_HEAD = 78, SEC_BOX = [350, 66];      // right: the header band's height; bottom: the header box (w, h), top left
function sectionRows() {
  const rows = [];
  for (const w of W) {
    if (!w.blockRef) continue; const x = S.tx + w.x * S.k, y = S.ty + w.y * S.k; if (x < 0 || x > edgeX() || y < 0 || y > edgeY()) continue;
    const d = depthAt(w, S.year), b = S.year >= BASE + 3 ? level2013(w) : null; if (!d || b == null) continue;
    rows.push({ w, x, y, d: d[1], dy: d[0], b });
  }
  const key = S.sec === "bottom" ? "x" : "y";    // rows at the wells' own positions along the section's axis; nudged apart where two share one
  rows.sort((p, q) => p[key] - q[key]);
  let last = -1e9; for (const r of rows) { r.ra = Math.max(r[key], last + 6); last = r.ra; }
  // Krishna, 1 Dec: zoomed in, rows ran under the section's header text. Keep only rows inside the section's own band.
  const lo = S.sec === "bottom" ? 0 : SEC_HEAD + 6, hi = S.sec === "bottom" ? SW - 4 : SH - 8;
  return rows.filter(r => r.ra >= lo && r.ra <= hi);
}
// HOOK COPY (Round 2, 10 Dec, Krishna): the last screen's rings are the section page's 15 wells (FLIP_DATA, matched by CGWB code), all one
// size: they mark where the section's wells are, and the section shows the fall. (The map's 2013 rule can't size them: only 8 of the 15 were
// read in 2013 and again since 2021.) RING_ONE: the median radius of the 19 rings the step drew before (13.0 px at ringK 1).
const FLIPW = typeof FLIP_DATA !== "undefined" ? FLIP_DATA.wells.map(f => W.find(q => q.code === f.code)).filter(Boolean) : [];
const RING_ONE = 13;
function flipRows() { return FLIPW.map(w => ({ w, x: S.tx + w.x * S.k, y: S.ty + w.y * S.k, rr: RING_ONE * TU.ringK })); }
const ringOf = code => FLIPW.some(w => w.code === code) ? { r: RING_ONE * TU.ringK, col: [...FALL], w: TU.ringW } : null;
const medOf = v => { const a = [...v].sort((x, y) => x - y), m = a.length >> 1; return a.length ? (a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2) : null; };
function wrapText(c, txt, x, y, maxW, lh) {
  const words = txt.split(" "), lines = []; let line = "";
  for (const w of words) { const t = line ? line + " " + w : w; if (c.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line); lines.forEach((l, i) => c.fillText(l, x, y + i * lh)); return lines.length;
}
function drawSection() {
  const c = sctx; c.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); c.clearRect(0, 0, SW, SH);
  const INK = [255, 255, 255], t = S.t.section;            // hook panel (Krishna, 1 Dec): white type and leaders on black; red = the fall
  if (t < 0.01) { c.fillStyle = rgba(INK, .55); c.font = "700 11px Inter"; c.fillText("UNDER THE GROUND", 16, 24);
    c.font = "15px Inter"; c.fillStyle = rgba(INK, .45); wrapText(c, S.step < STEPS.findIndex(q => q.id === "wells") ? `The ${STEPS.find(q => q.id === "wells").k} step draws the water under these fields here, well by well, level with each well on the map.` : "The section of the water returns in Explore, for the whole belt.", 16, 48, SW - 40, 20); return; }
  c.globalAlpha = t;
  const V = S.sec === "bottom";                 // bottom: depth runs down, as a section is usually drawn
  const G = V ? 26 : 30, D1 = V ? SH - 14 : SW - 26, DZ = (D1 - G) / DMAX, Dd = m => G + Math.min(DMAX, Math.max(0, m)) * DZ;
  const L0 = V ? 0 : 78, L1 = V ? SW : SH - 56;   // extent of the depth grid lines along the axis
  const P = (u, v) => V ? [u, v] : [v, u];         // (along, depth) -> canvas x, y
  const line = (u0, v0, u1, v1) => { c.beginPath(); c.moveTo(...P(u0, v0)); c.lineTo(...P(u1, v1)); c.stroke(); };
  const rows = sectionRows(); S.rows = rows;
  // depth axis: lines now, labels after the rows (so nothing draws over them)
  c.font = "9.5px Inter";
  for (let m = 0; m <= DMAX; m += 10) { const d = Dd(m); c.strokeStyle = rgba(INK, m ? .12 : .9); c.lineWidth = m ? 1 : 1.3; line(L0, d, L1, d); }
  c.textAlign = "left";
  c.save(); c.beginPath(); if (V) c.rect(0, 0, SW, SH); else c.rect(0, SEC_HEAD, SW, SH - SEC_HEAD); c.clip();      // rows stay in their band
  for (const r of rows) {
    const hot = S.hw === r.w, db = Dd(r.b), dd = Dd(r.d), drop = r.d - r.b, u = V ? r.x : r.y;
    // the leader, continued from the map, to the well's 2013 level
    c.strokeStyle = rgba(hot ? FALL : INK, hot ? 1 : TU.leadA); c.lineWidth = hot ? Math.max(1.4, TU.leadW + .6) : TU.leadW;
    c.beginPath(); c.moveTo(...P(u, 0)); c.lineTo(...P(r.ra, 12)); c.lineTo(...P(r.ra, Math.min(db, dd))); c.stroke();
    // 2013 to latest: red where the water fell, blue where it rose
    c.strokeStyle = rgba(drop >= 0 ? FALL : RISE, 1); c.lineWidth = hot ? 4 : 3; c.lineCap = "butt"; line(r.ra, db, r.ra, dd);
    c.strokeStyle = rgba(INK, .95); c.lineWidth = 1.2; line(r.ra - 4, db, r.ra + 4, db);                                          // 2013 tick
    c.fillStyle = rgba(hot ? FALL : INK); c.beginPath(); c.arc(...P(r.ra, dd), hot ? 3.4 : 2.4, 0, 6.2832); c.fill();            // latest
    if (hot) { c.fillStyle = rgba(INK); c.font = "700 10px Inter"; const lab = `${r.b.toFixed(1)} → ${r.d.toFixed(1)} m (${drop >= 0 ? "−" : "+"}${Math.abs(drop).toFixed(1)})`;
      const tw = c.measureText(lab).width;
      if (V) c.fillText(lab, Math.min(r.ra + 7, SW - tw - 6), Math.min(Math.max(db, dd) + 4, SH - 4));
      else c.fillText(lab, Math.min(Math.max(db, dd) + 7, SW - tw - 6), r.ra - 6);
      c.font = "9.5px Inter"; }
  }
  c.restore(); c.globalAlpha = 1;
  // the header sits on its own opaque band, so rows passing under it never cross the text
  c.fillStyle = "rgb(0,0,0)"; if (V) c.fillRect(0, 0, SEC_BOX[0], SEC_BOX[1]); else c.fillRect(0, 0, SW, SEC_HEAD - 1);
  c.globalAlpha = t; c.font = "9.5px Inter"; c.fillStyle = rgba(INK, .75);
  for (let m = 0; m <= DMAX; m += 10) { const d = Dd(m), lab = m ? m + " m" : "ground";
    if (V) { c.textAlign = "right"; c.fillText(lab, SW - 12, d - 3); } else { c.textAlign = "center"; c.fillText(lab, d, L0 - 6); } }
  c.textAlign = "left"; c.globalAlpha = 1;
  const a = medOf(rows.map(r => r.b)), z = medOf(rows.map(r => r.d)), f = medOf(rows.map(r => r.d - r.b));
  c.fillStyle = rgba(INK, .9); c.font = "700 10px Inter"; c.fillText(`WATER UNDER THE MAP · ${BASE} → ${S.year >= 2024 ? "LATEST READING (TO JAN 2024)" : S.year}`, 16, 18);
  c.font = "9.5px Inter"; c.fillStyle = rgba(INK, .8);
  if (rows.length) {
    c.fillText(`${rows.length} wells read in ${BASE} and ${wellWinTxt(S.year)}${S.year >= 2024 ? " (the latest)" : ""}, in view`, 16, 33);
    c.fillText(`median ${a.toFixed(1)} m → ${z.toFixed(1)} m · median fall ${f.toFixed(1)} m`, 16, 46);
  } else c.fillText(S.year < BASE + 3 ? `no ${BASE} comparison before ${BASE + 3}` : `no well read in ${BASE} and ${wellWinTxt(S.year)} in view`, 16, 33);
  c.fillStyle = rgba(INK, .65); c.fillText("tick: 2013 level · dot: latest reading · red: fallen · blue: risen", 16, 59);
}

// ---------- line work and labels (SVG: the 11 blocks and their outline; the water too on the paper base, for the Figma export) ----------
const NS = "http://www.w3.org/2000/svg";
function buildLines() {
  const g = $("blocks");
  for (const b of BL) { const p = document.createElementNS(NS, "path"); p.setAttribute("d", b.d); g.appendChild(p); b.pathEl = p; }
  $("belt").setAttribute("d", D.belt_d);
  if (S.base === "paper" && WATER) $("water").innerHTML = WSTY.map(([id]) => `<g id="waterway_${id}"><path d="${WATER[id]}"/></g>`).join("");
}
function placeLines() { const tr = `translate(${S.tx},${S.ty}) scale(${S.k})`, a = S.t.lines * (1 - S.t.intro);
  $("view").setAttribute("transform", tr); $("lines").style.opacity = a;
  if (S.base === "paper") { $("view0").setAttribute("transform", tr); $("under").style.opacity = a; } }
let labHTML = "";
function placeLabels() {
  const g = $("labels"); let h = "";
  // SMOOTHNESS (10 Dec, Round 2 Part 2): labels used to appear and vanish whole (at the title look's midpoint, at zoom 1.6 for the towns, at
  // the water layer's midpoint for the volumes, and at the screen edge). They now fade over the same thresholds, and a label whose mark has
  // left the screen is kept while it is within a screen of it (EDGE), so it slides off as the map does. At rest each label is as before.
  const cl = v => Math.max(0, Math.min(1, v)), la = cl((0.6 - S.t.intro) / 0.2), EDGE = Math.max(MW, MH);   // a screen beyond each edge: off-screen labels are clipped, never seen
  const inV = (x, y) => x > -EDGE && x < MW + EDGE && y > -EDGE && y < MH + EDGE;
  if (la > 0.005) {
    const add = (x, y, s, cls, anchor, key, a = 1) => { const o = LOFF(key); x += o.dx * S.k; y += o.dy * S.k; a *= la;
      h += `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" class="${cls}" data-k="${escH(key)}"${a < 0.995 ? ` style="opacity:${a.toFixed(2)}"` : ""}>${escH(TXT(key, s))}</text>`; };
    const va = cl((S.t.extract - 0.3) / 0.4), ta = cl((S.k - 1.6) / 0.25);   // towns: from zoom 1.6 as before, full by 1.85
    for (const b of BL) {
      const x = S.tx + b.cx * S.k, y = S.ty + b.cy * S.k; if (!inV(x, y)) continue;
      add(x, y, b.name, "blk", "middle", "blk:" + b.name);
      if (va > 0.005) { const s = stageOf(b, S.year); add(x, y + 14, s == null ? "not assessed" : `${Math.round(excessHam(b, S.year) / UNIT_HAM)} million m³`, "pct", "middle", "val:" + b.name, va); }
    }
    if (ta > 0.005) for (const p of D.places) { const x = S.tx + p.x * S.k, y = S.ty + p.y * S.k; if (!inV(x, y)) continue; add(x + 5, y - 5, p.name, "town", "start", "town:" + p.name, ta); }
  }
  if (h !== labHTML) { g.innerHTML = h; labHTML = h; }
}
function labelBoxes() {                               // for dragging labels (layers_tune.js): the title page's canvas labels, or the map's SVG ones
  if (S.t.pre > 0.5) return SALBOX;                    // HOOK COPY: the India and belt views
  if (S.t.intro > 0.5) return LBOX;
  return [...$("labels").querySelectorAll("text[data-k]")].map(t => { const b = t.getBBox(); return { key: t.dataset.k, x: b.x, y: b.y, w: b.width, h: b.height }; });
}

// ---------- render loop ----------
// Redraws only when something changed (dirty); a layer kept from a moving camera is redrawn sharp once the camera rests.
let dirty = true, camKey = ""; const anim = [];
function tween(obj, key, to, ms = 900) { anim.push({ obj, key, from: obj[key], to, t0: performance.now(), ms }); dirty = true; }
function frame(now) {
  stepFlight(now);
  for (let a = anim.length - 1; a >= 0; a--) { const q = anim[a], u = Math.min(1, (now - q.t0) / q.ms); q.obj[q.key] = q.from + (q.to - q.from) * ease(u); if (u >= 1) anim.splice(a, 1); dirty = true; }
  stepPhoto();
  const ck = S.k + "," + S.tx + "," + S.ty; if (ck !== camKey) { camKey = ck; camAt = now; }
  if (!dirty && now - camAt >= SETTLE && CACHES.some(C => C.stale || C.fast)) dirty = true;   // C.fast: a satellite layer drawn while moving (HOOK COPY)
  if (dirty) { dirty = false; drawMap(now); drawSection(); placeLines(); placeLabels(); placeCall(); }
  requestAnimationFrame(frame);
}
function setLayer(id, v) { S.on[id] = v; tweenOnly(S.t, id, v ? 1 : 0, (id === "extract" ? 1400 : 900) * (S.inStep ? S.pace || 1 : 1)); renderLegend(); if (id === "section") setPanel(v, !S.inStep); }
function setPanel(v, moveCam) {
  document.body.classList.toggle("panel-off", !v); tweenOnly(S.t, "pan", v ? 1 : 0, 900);
  if (moveCam) { const d = (v ? -1 : 1) / 2; if (S.sec === "bottom") tween(S, "ty", S.ty + d * SH, 900); else tween(S, "tx", S.tx + d * SW, 900); }
}
function flyTo(v, ms = 1400) { stopCam(); tween(S, "k", v.k, ms); tween(S, "tx", v.tx, ms); tween(S, "ty", v.ty, ms); }
// HOOK COPY (10 Dec): with the grain steps, one key can start a move while another runs; tween() keeps both, and the older one wins each
// frame, so these clear the old one first: stopCam (any flight or camera tween), tweenOnly (one value)
function stopCam() { S.flight = null; for (let i = anim.length - 1; i >= 0; i--) if (anim[i].obj === S) anim.splice(i, 1); }
// SMOOTHNESS (10 Dec, Round 2 Part 2): the satellite images hand over without a dark gap. They are drawn India (saI), the belt (saB), then
// the exhibition's (1 - pre). Before, the two crossing images faded together and the screen went dark between them (mid-flight from India to
// the belt, the corner outside the belt image went black). Now only the upper image fades, in or out; the lower one is switched where the
// upper one hides it: on at the press when it is coming in, off at the landing when it is going. Checked at 1536 x 864: at the belt and the
// Punjab views the upper image hides the lower one entirely (0 pixels differ). pre itself still fades as before (it also drives other layers).
function satHandover(sc, ms, land) {
  clearTimeout(S.satT); const held = {}, moves = k => Math.abs(sc[k] - S.t[k]) > 1e-3;
  for (const [k, up] of [["saI", ["saB", "saX"]], ["saB", ["saX"]]]) {
    const to = sc[k], from = S.t[k];
    if (!moves(k) || !up.some(moves)) { tweenOnly(S.t, k, to, ms); continue; }   // nothing above it changes: it fades itself
    if (to > from) tweenOnly(S.t, k, to, 1); else { tweenOnly(S.t, k, from, 1); held[k] = to; } }
  if (Object.keys(held).length) S.satT = setTimeout(() => { for (const k in held) tweenOnly(S.t, k, held[k], 1); }, land + 60);
}
const SATK = { saI: 1, saB: 1 };
// ZOOM PASS (9 Dec, Krishna: "only the photos"): belt → Punjab, the Punjab view's photos fade in only once they fill the screen. Before, they
// faded in on a clock (the first 60% of the 2.6 s flight), while the camera, easing in, had done only ~20% of its zoom: they arrived as darker
// rectangles over the wide belt photo. Now their opacity follows the zoom, over its last 14% (they cover ~96% of the screen at 86%, all of it
// at 92%, at 1536 x 864), the mirror of the way back. Only the photos: the Punjab dots, outline and labels keep their timing (pre).
const LATE_Z = 0.86;
function photoLate() { const f = S.flight; if (!f) return; tweenOnly(S.t, "saX", S.t.saX, 1); S.xLate = { f, a0: S.t.saX }; }
function stepPhoto() { const x = S.xLate; if (!x) return; const f = x.f;
  const z = Math.log(S.k / f.k0) / Math.log(f.k1 / f.k0), u = Math.max(0, Math.min(1, (z - LATE_Z) / (1 - LATE_Z)));
  S.t.saX = x.a0 + (1 - x.a0) * u * u * (3 - 2 * u);
  if (S.flight !== f) { S.xLate = null; if (S.t.saX < 1) tweenOnly(S.t, "saX", 1, 400); } }   // landed (or the flight was stopped): finish
function tweenOnly(obj, key, to, ms) { for (let i = anim.length - 1; i >= 0; i--) if (anim[i].obj === obj && anim[i].key === key) anim.splice(i, 1); tween(obj, key, to, ms); }

// ---------- the menu's layer switches ----------
function icon(kind) {                               // white on the dark drawer (2 Dec)
  const c = { rice: `<circle cx="11" cy="11" r="8" fill="${rgba(COL.rice)}"/>`,
    unit: `<circle cx="11" cy="11" r="8" fill="${rgba(COL.rice)}"/><circle cx="11" cy="11" r="3.4" fill="${rgba(UNIT_COL)}"/>`,
    wedge: `<circle cx="11" cy="11" r="8" fill="${rgba(COL.rice)}"/><path d="M11,3 A8,8 0 0,1 18.6,8.5 L11,11Z" fill="${rgba(COL.ember)}"/>`,
    well: `<circle cx="11" cy="11" r="7" fill="none" stroke="${rgba(FALL)}" stroke-width="2"/><circle cx="11" cy="11" r="1.8" fill="#fff"/>`,
    section: `<line x1="1" y1="5" x2="21" y2="5" stroke="#fff" stroke-width="1.5"/><line x1="7" y1="8" x2="7" y2="18" stroke="${rgba(FALL)}" stroke-width="3"/><line x1="15" y1="8" x2="15" y2="13" stroke="${rgba(FALL)}" stroke-width="3"/>`,
    line: `<path d="M2,16 C6,4 14,18 20,6" fill="none" stroke="#fff" stroke-width="1.6"/><path d="M4,20 Q12,10 21,15" fill="none" stroke="${TU.lcWater}" stroke-width="1.6"/>` }[kind];
  return `<svg width="22" height="22" viewBox="0 0 22 22">${c}</svg>`;
}
function renderLegend() {
  $("legend").innerHTML = LAYERS.map(l => `<div class="lrow ${S.on[l.id] ? "on" : ""}" data-id="${l.id}">
    <div class="lhead">${icon(l.icon)}<div><b>${l.name}</b></div><div class="sw"></div></div>
    <div class="lread">${l.read}</div><div class="lsrc">${l.src}</div></div>`).join("");
  $("legend").querySelectorAll(".lhead").forEach(h => h.onclick = () => { const id = h.parentNode.dataset.id; setLayer(id, !S.on[id]); if (S.step < STEPS.length - 1) goStep(STEPS.length - 1, true); });
}

// ---------- year ----------
function setYear(Y) {
  S.year = Y; renderKey(); $("yearsl").value = Y; $("yearbig").textContent = Y;
  const a = D.years_assess.filter(y => y <= Y).pop(), fy = fireYear(Y);
  const asTxt = a ? `assessment ${a - 1}–${String(a).slice(2)}` : "no assessment yet";
  const fn = fy ? (D.fire_notes[fy] ? ` (${D.fire_notes[fy]})` : "") : "";
  $("yearnote").innerHTML = `Water pumped: <b>${asTxt}</b>${a !== Y && a ? " (latest up to " + Y + ")" : ""}. Fire: <b>${fy ? "season " + fy + fn : "no map before 2019"}</b>. Wells: latest readings ${wellWinTxt(Y)}. Rice: 2021 throughout (one map). <i>Different years, layered: each named.</i>`;
  dirty = true;
}
function ticks() { let h = ""; for (let y = 2017; y <= 2026; y++) h += `<i class="${D.years_assess.includes(y) ? "a" : ""}" title="${D.years_assess.includes(y) ? "CGWB assessment" : ""}">${String(y).slice(2)}</i>`; $("yticks").innerHTML = h; }

// ---------- hover: every layer under the cursor, each with its source ----------
function hover(mx, my, ex, ey) {
  const tip = $("tip");
  const gx = (mx - S.tx) / S.k, gy = (my - S.ty) / S.k, i = Math.floor(gx), j = Math.floor(gy);
  if (i < 0 || j < 0 || i >= NX || j >= NY) { tip.style.display = "none"; return; }
  let best = null;                               // a well within 7 px wins
  if (S.on.wells) { let bd = 49; for (const w of W) { const dx = S.tx + w.x * S.k - mx, dy = S.ty + w.y * S.k - my, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = w; } } }
  if (S.hw !== best) { S.hw = best; dirty = true; }
  if (best) wellTip(best, ex, ey); else cellTip(i, j, ex, ey);
}
function wellTip(best, ex, ey) {
  const tip = $("tip"), d = depthAt(best, S.year), l = best.use[best.use.length - 1];
  tip.innerHTML = `<b>${best.name}</b> <i>· ${best.type}, ${best.block || "outside"}</i>
    <div class="row"><span class="k" style="background:${rgba(COL.navy)}"></span><span>Water ${d ? d[1].toFixed(1) + " m down (" + Math.floor(d[0]) + ")" : "no reading " + wellWinTxt(S.year)}</span></div>
    <div class="row"><span class="k" style="background:${rgba(COL.red)}"></span><span>Earliest ${best.first[1].toFixed(1)} m (${Math.floor(best.first[0])}); latest ${l[1].toFixed(1)} m (${Math.floor(l[0])})</span></div>
    ${spark(best)}<div class="src">${best.agency} monitoring well ${best.code}, via India Data Portal · <i>Type: well</i></div>`;
  place(tip, ex, ey);
}
function cellTip(i, j, ex, ey) {
  const tip = $("tip");
  const o = j * NX + i, bId = B0[o], P = P0[o] / 255, b = bId ? BL[bId - 1] : null, fy = fireYear(S.year);
  const L = level(), Pm = PYR[L], oL = Math.floor(j / L) * Pm.nx + Math.floor(i / L);
  const rows = [];
  if (S.t.rice > .5 || S.t.extract > .5) rows.push(`<div class="row"><span class="k" style="background:${rgba(COL.rice)}"></span><span>Paddy: <b>${pct(100 * P)}</b> of this 200 m cell; ${pct(100 * Pm.P[oL])} of the dot (${L * 200} m), 2021</span></div>`);
  if (b && S.t.extract > .5) { const s = stageOf(b, S.year), a = assessFor(b, S.year), n = Math.round(excessHam(b, S.year) / UNIT_HAM);
    rows.push(`<div class="row"><span class="k" style="background:${rgba(UNIT_COL)}"></span><span>${s == null ? "" : `Pumped beyond its safe limit: <b>${n} million m³</b> a year (${n} red dots, placed at random on its rice). `}${b.name} pumps <b>${pct(s)}</b> of its safe limit (${a ? (a - 1) + "–" + String(a).slice(2) : "n.a."}): <b>${pct(100 * od(s))}</b> of its pumping is beyond it</span></div>`); }
  if (S.t.fire > .5) rows.push(`<div class="row"><span class="k" style="background:${rgba(COL.ember)}"></span><span>${fy ? `Burnt, season ${fy}: <b>${(100 * FIRE0[fy][o] / 255).toFixed(0)}%</b> of this cell; block: ${fmt(b ? b.burnt_ha[fy] : null)} ha` : "No burn map before 2019"}</span></div>`);
  if (!rows.length && !b) { tip.style.display = "none"; return; }
  tip.innerHTML = `<b>${b ? b.name : "Outside the 11 blocks"}</b>${b ? ` <i>· ${b.district}</i>` : ""}${rows.join("")}
    <div class="src">${[S.t.rice > .5 && "Open-SARice-10 (2021)", S.t.extract > .5 && "CGWB/INGRES", S.t.fire > .5 && "Sentinel-2, our map (a floor)"].filter(Boolean).join(" · ") || "CGWB assessment units"} · <i>Type: grain, ${L * 200} m</i></div>`;
  place(tip, ex, ey);
}
function spark(w) {
  const s = w.use, x0 = s[0][0], x1 = s[s.length - 1][0], dmax = Math.max(...s.map(r => r[1]), 5), Wd = 220, Hd = 46;
  const X = t => 4 + (t - x0) / Math.max(1, x1 - x0) * (Wd - 8), Y = d => 4 + d / dmax * (Hd - 8);
  const pts = s.map(r => `${X(r[0]).toFixed(1)},${Y(r[1]).toFixed(1)}`).join(" ");
  return `<svg width="${Wd}" height="${Hd}" style="display:block;margin-top:5px"><line x1="0" y1="4" x2="${Wd}" y2="4" stroke="${rgba(COL.ink, .6)}"/>
    <polyline points="${pts}" fill="none" stroke="${rgba(COL.navy)}" stroke-width="1.4"/><line x1="${X(S.year)}" y1="0" x2="${X(S.year)}" y2="${Hd}" stroke="${rgba(COL.red, .6)}" stroke-dasharray="2 2"/>
    <text x="${Wd - 2}" y="${Hd - 2}" font-size="9" text-anchor="end" fill="${rgba(COL.ink, .5)}">${dmax.toFixed(0)} m · ${Math.floor(x0)}–${Math.floor(x1)}</text></svg>`;
}
function place(tip, ex, ey) { tip.style.display = "block"; const r = tip.getBoundingClientRect(); let x = ex + 16, y = ey + 14;
  if (x + r.width > innerWidth - 8) x = ex - r.width - 16; if (y + r.height > innerHeight - 8) y = ey - r.height - 14; tip.style.left = x + "px"; tip.style.top = y + "px"; }

// ---------- numbers for the captions, computed from the data shown ----------
const T = (() => {
  const paddyHa = BL.reduce((s, b) => s + b.paddy_ha, 0), cellsHa = BL.reduce((s, b) => s + b.cells * 4, 0);
  const burnt26 = BL.reduce((s, b) => s + b.burnt_ha[2026], 0), burnt22 = BL.reduce((s, b) => s + b.burnt_ha[2022], 0);
  // the fire step's frame: the window inside the belt with the most burnt ground in 2026, so individual fields resolve at 200 m dots
  const P8 = PYR[8], FW = 14, FH = 8; let bestS = -1, bi = 0, bj = 0;      // window 14 x 8 cells of 1.6 km = 22 x 13 km
  for (let j = 0; j + FH < P8.ny; j++) for (let i = 0; i + FW < P8.nx; i++) { let s = 0, inB = 0;
    for (let jj = j; jj < j + FH; jj++) for (let ii = i; ii < i + FW; ii++) { const o = jj * P8.nx + ii; s += P8.F[2026][o]; inB += P8.B[o] ? 1 : 0; }
    if (inB >= FW * FH * .85 && s > bestS) { bestS = s; bi = i; bj = j; } }
  const fireBox = [bi * 8, bj * 8, (bi + FW) * 8, (bj + FH) * 8];
  const fireBlock = BL[(() => { const c = new Array(12).fill(0); for (let jj = bj; jj < bj + FH; jj++) for (let ii = bi; ii < bi + FW; ii++) c[P8.B[jj * P8.nx + ii]]++; c[0] = -1; return c.indexOf(Math.max(...c)) - 1; })()];
  return { paddyHa, cellsHa, burnt26, burnt22, fireBox, fireBlock };
})();

// ---------- the steps (1 Dec, after the precedent study): one figure per step, the last one kept as a ghost, grouped by argument ----------
// Losing Ground: one layer over a persistent reference, satellite dimmed, the mark inside the caption; Drought Interfaces: a callout pinned to
// the mark the moment it appears; GFW / Racial Dot Map: a countable unit instead of a ratio. Notes: ../../notes/precedents_study_2026-12-01.md
const ALL = { lines: 1, rice: 1, extract: 1, wells: 1, section: 1, fire: 1 };
const capGlyph = (kind) => ({
  rice: `<svg width="12" height="12" style="vertical-align:-1px"><circle cx="6" cy="6" r="5" fill="${rgba(COL.rice)}"/></svg>`,
  unit: `<svg width="10" height="10" style="vertical-align:0"><circle cx="5" cy="5" r="3.4" fill="${rgba(UNIT_COL)}"/></svg>`,
  ring: `<svg width="14" height="14" style="vertical-align:-2px"><circle cx="7" cy="7" r="5.5" fill="none" stroke="${rgba(FALL)}" stroke-width="1.6"/></svg>`,
  fire: `<svg width="12" height="12" style="vertical-align:-1px"><circle cx="6" cy="6" r="5" fill="${rgba(COL.rice)}"/><path d="M6,1 A5,5 0 0,1 10.8,4.6 L6,6Z" fill="${rgba(COL.ember)}"/></svg>` })[kind];
const assessTxt = Y => { const a = D.years_assess.filter(y => y <= Y).pop(); return a ? `${a - 1}–${String(a).slice(2)}` : "none"; };
const unitTotal = Y => BL.reduce((s, b) => s + Math.round((excessHam(b, Y) || 0) / UNIT_HAM), 0);
const STEPS = [
  // HOOK COPY (10 Dec, agreed with Krishna in the hub: notes/hook_changes_2026-12-10.md): the belt and Punjab are steps, grouped "The grain",
  // in the step layout (tabs top left, card bottom left, no left dimming, the map centred as on the crop step). Their maps are drawn as before
  // (drawSA, drawIntro); scene says which (SCENE). Their words are those on screen on 9 Dec; Punjab's card loses the title page's own lines.
  { id: "belt", g: "The grain", k: "The belt", kick: "Punjab and Haryana", h: "The Green Revolution belt", scene: "belt",
    p: () => "India grew 108 million tonnes of grain in 1970–71 and 358 million in 2024–25. Punjab and Haryana supplied about three of every four tonnes of the wheat the government bought in 2024–25.",
    p2: "<b>Punjab 124 lakh tonnes, Haryana 71,</b> of 262 lakh tonnes bought across India.",
    src: "Source: Foodgrains: Ministry of Agriculture via RBI Handbook of Statistics, Table 16 (31 Jul 2026). Wheat: PIB, procurement RMS 2024–25 as of 24 May 2024, via the press (to verify): Punjab 124.26 + Haryana 71.49 of 262.48 lakh tonnes (75%).",
    on: { lines: 1 }, dim: 0, border: 1, year: 2026 },
  // 10 Dec (Krishna's brief): kick, h, p, src rewritten ("The land of five rivers"); numbers from FACT_SHEET (Punjab 50,362 km², ~1.5%; rice
  // to the central pool 2023–24, 124.14 lakh t, PIB; the "land of five rivers" row). Everything else on the step as before.
  { id: "punjab", g: "The grain", k: "Punjab", kick: "Punjab, India", h: "The land of five rivers", scene: "punjab",
    p: () => "Punjab is about 1.5% of India's land, yet it gave almost a quarter of the rice the government procured in 2023–24: 124 lakh tonnes. Its name means “five waters”, after the rivers of the undivided Punjab; three of them flow through the state today.",
    src: "Area: 50,362 km², about 1.5% of India (state profiles). Rice: central pool procurement, 2023–24, 124.14 lakh t (PIB).", on: { lines: 1 }, dim: 0, border: 1, year: 2026 },
  // Krishna, 4 Dec: Ground and Rice merged into one step (the talk's step 4, Sangrur–Barnala): the flight lands on the ground, then the rice
  // arrives on it (later: after LATER_MS the rice fades in, the satellite dims and the state borders fade, as the old Rice step had them).
  { id: "blocks", g: "The crop", k: "Sangrur–Barnala", h: "Four-fifths of it is paddy",
    p: () => `The groundwater blocks of Sangrur and Barnala: <b>${fmt(T.cellsHa)} ha</b> as Sentinel-2 sees them, with canals and drains in blue. Each ${capGlyph("rice")} dot is a square of this ground; its <b>size</b> is the share in paddy, kharif 2021. Across the 11 blocks: <b>${(100 * T.paddyHa / T.cellsHa).toFixed(0)}%</b>, ${fmt(T.paddyHa)} ha. The grey dots beyond are the same crop outside the belt.`,
    src: "Sentinel-2 cloudless 2023 (EOX). Blocks: CGWB assessment units. Canals, drains: OpenStreetMap. Rice: Open-SARice-10 (Sentinel-1 and -2, 10 m), 2021; checked: 80.9% on this grid vs 81.9% in DES statistics.",
    on: { lines: 1, rice: 1 }, fig: "rice", dim: 0, border: 1, later: { on: { rice: 1 }, dim: 1, border: 0, fig0: "lines" }, year: 2026, view: "belt", call: "rice" },
  { id: "pumped", g: "The water", k: "Pumped", h: "The water the rice takes",
    p: () => `Each ${capGlyph("unit")} red dot is <b>one million m³</b> pumped in a year beyond what the ground gives back: <b>${fmt(unitTotal(S.year))}</b> across the belt in ${assessTxt(S.year)}. ${beltStageTxt(S.year)} Barnala ${Math.round(excessHam(BL.find(b => b.name === "Barnala"), S.year) / UNIT_HAM)}, Mahal Kalan ${Math.round(excessHam(BL.find(b => b.name === "Mahal Kalan"), S.year) / UNIT_HAM)}. The dots sit on the rice that draws them, placed at random within each block.`,
    src: "CGWB Dynamic Ground Water Resource Assessment 2025–26 (INGRES): total extraction − annual extractable, per block. Placement within a block: random, on paddy (not well locations).",
    on: { lines: 1, rice: 1, extract: 1 }, fig: "extract", ghost: { rice: 1 }, dim: 1, year: 2026, view: "belt", call: "unit" },
  { id: "burnt", g: "The fire", k: "Burnt", h: "Every autumn, the same rice burns",
    p: () => `Each ${capGlyph("fire")} ember slice is the share of a dot's paddy that Sentinel-2 saw freshly burnt, season 2026 (to 27 Nov): <b>${fmt(T.burnt26)} ha</b> across the belt; ${fmt(T.burnt22)} ha in 2022. A floor, not a total. Shown: the 22 × 13 km with the most burning, mostly ${T.fireBlock.name}; each dot 200 m.`,
    src: "Sentinel-2 burn scars, our method (20 m), checked blind (93.5%). Scars fade in about three days; smoke and cloud hide some.",
    on: { lines: 1, rice: 1, fire: 1 }, fig: "fire", ghost: { rice: 1 }, dim: 1, year: 2026, view: "fire", call: "fire" },   // fire is the figure; rice the reference
  // HOOK COPY (9 Dec, Krishna): the talk ends on the wells; → on this step flips the map into the soil section (flip_canvas.js).
  // Round 2 (10 Dec, Krishna, hub; notes/hook_changes_2026-12-10.md): "On the ground": the red dots, the ember slices and the rings at once,
  // the rice as the ghost, the belt camera; no section panel and no lines; rings only for the 15 wells the section draws (FLIP_DATA), so
  // nothing vanishes in the flip, all one size (Krishna: the section shows the fall); no depth numbers on screen (no callout: its text carried
// one). fireAll: the ember slices at any zoom.
  { id: "wells", g: "The ground", k: "On the ground", h: "Pumped, burnt, drawn down",
    p: () => "All of it on one ground. Each red dot is one million m³ pumped in a year beyond what the ground gives back; each ember slice is paddy Sentinel-2 saw freshly burnt in the 2026 season, a floor, not a total; each ring marks one of the 15 monitoring wells drawn in the section that follows.",
    src: "Water: CGWB assessment 2025–26 (INGRES). Burn scars: Sentinel-2, our method (20 m), checked blind (93.5%). Wells: CGWB and state monitoring wells (India Data Portal), pre-monsoon; none after Jan 2024.",
    on: { lines: 1, rice: 1, extract: 1, fire: 1, wells: 1 }, fig: "wells", ghost: { rice: 1 }, dim: 1, year: 2026, view: "belt", fireAll: 1, flipWells: 1 },
  { id: "explore", g: "Explore", k: "Explore", h: "One ground, every layer",
    p: () => `Rice, the water it takes, the ground it drains and the fire it ends in. Hover any dot or well for its values and sources; zoom in to 200 m dots; the menu (bottom left) holds the year and the layers.`,
    src: "Sources as in each step. Different years, layered: rice 2021; water 2025–26 (CGWB); wells to Jan 2024, the latest; fire, the 2026 season.",
    on: ALL, ghost: { rice: 0.5 }, dim: 1, year: 2026, view: "belt", notab: 1 },   // HOOK COPY (10 Dec): no tab; the bar ends on The water (E still opens it)
];
// HOOK COPY (10 Dec): what the map draws on the title screen (India) and the two grain steps; every other step draws the exhibition's map
const SCENE = { title: { intro: 1, pre: 1, saI: 1, saB: 0, saX: 0 }, belt: { intro: 1, pre: 1, saI: 0, saB: 1, saX: 0 }, punjab: { intro: 1, pre: 0, saI: 0, saB: 0, saX: 1 }, map: { intro: 0, pre: 0, saI: 0, saB: 0, saX: 1 } };
// HOOK COPY (Round 2, 10 Dec): every screen but the title is numbered, out of the steps with a tab (6; Explore has none): "The crop · 3 / 6"
const TABSTEPS = STEPS.filter(q => !q.notab);
function renderNav() {
  const nav = $("stepnav"); if (!nav) return; nav.hidden = false;
  const bs = nav.querySelectorAll("button[data-i]"); if (bs.length) { bs.forEach(b => b.classList.toggle("on", +b.dataset.i === S.step)); return; }   // SMOOTHNESS (10 Dec): the highlight fades across (0.3 s); the tabs are built once
  // HOOK COPY (9 Dec): tabs grouped only where neighbouring steps share a group, so the tabs read in the talk's order (The water comes twice)
  const groups = []; STEPS.forEach((st, i) => { if (st.notab) return; let g = groups[groups.length - 1]; if (!g || g.g !== st.g) groups.push(g = { g: st.g, items: [] }); g.items.push([i, st.k]); });
  nav.innerHTML = groups.map(g => `<div class="grp"><div class="gk" data-g="${g.g}">${g.g}</div><div class="gi">${g.items.map(([i, k]) => `<button data-i="${i}" class="${i === S.step ? "on" : ""}">${k}</button>`).join("")}</div></div>`).join("") +
    `<div class="hint">← → steps</div>`;
  nav.querySelectorAll("button").forEach(b => b.onclick = () => goStep(+b.dataset.i));
}
function renderCap() {
  const cap = $("cap"); if (!cap) return; const last = S.step === STEPS.length - 1; cap.hidden = last; if (last) return;   // Explore: the key alone (Krishna, 2 Dec)
  const st = STEPS[S.step], kick = `${st.kick || st.g} · ${TABSTEPS.indexOf(st) + 1} / ${TABSTEPS.length}`;   // HOOK COPY (10 Dec): the grain steps carry their own kicker; Round 2: numbered
  cap.innerHTML = `<div class="kicker">${kick}</div><h2>${st.h}</h2><p>${st.p()}</p>${st.p2 ? `<p>${st.p2}</p>` : ""}${st.src ? `<div class="src">${st.src}</div>` : ""}
    <div class="nav"><button class="back">← Back</button><button class="next">Next →</button></div>`;
  cap.querySelector(".back").onclick = () => S.step === 0 ? showIntro() : goStep(S.step - 1); cap.querySelector(".next").onclick = () => S.step === LAST ? HOOK({ next: 1 }) : goStep(S.step + 1);   // HOOK COPY: back from the belt = the title screen
}
// a callout pinned to one mark, the moment its layer arrives (Drought Interfaces)
function callAnchor(kind) {
  if (kind === "rice") { const b = BL.find(x => x.name === "Sunam"); return { x: b.cx - 12, y: b.cy - 18, t: `Each dot = a ${level() * 200 >= 1000 ? level() * 200 / 1000 + " km" : level() * 200 + " m"} square of ground. Size = share in paddy.` }; }
  if (kind === "unit") { const d = unitDots(S.year).find(q => BL[q.b - 1].name === "Barnala"); return d && { x: d.x, y: d.y, t: "1 red dot = 1 million m³ pumped in a year beyond the safe limit." }; }
  if (kind === "well") { const r = sectionRows().sort((p, q) => (q.d - q.b) - (p.d - p.b))[0]; return r && { x: r.w.x, y: r.w.y, t: `Ring = how far the water fell since 2013 (here ${(r.d - r.b).toFixed(1)} m). Its line runs to the section →` }; }
  if (kind === "fire") {                        // the most-burnt 200 m dot in the middle half of the fire window
    const f = T.fireBox, P1 = PYR[1], fy = fireYear(S.year) || 2026, x0 = f[0] + (f[2] - f[0]) * .3, x1 = f[2] - (f[2] - f[0]) * .2, y0 = f[1] + (f[3] - f[1]) * .25, y1 = f[3] - (f[3] - f[1]) * .25;
    let best = null, bv = -1; for (let j = Math.floor(y0); j < y1; j++) for (let i = Math.floor(x0); i < x1; i++) { const o = j * P1.nx + i, v = P1.F[fy][o] / Math.max(.05, P1.P[o]); if (P1.B[o] && P1.P[o] > .6 && v > bv) { bv = v; best = [i + .5, j + .5]; } }
    return best && { x: best[0], y: best[1], t: `Ember slice = share of this dot's rice seen freshly burnt; here ${Math.round(Math.min(1, bv) * 100)}%.` }; }
  return null;
}
// Krishna, 2 Dec: every callout's line is level. The box sits at its mark's height (the line meets the middle of its first line of text);
// only its sideways offset is tuned (Layout → Move drags it sideways). A box left of its mark takes the line, and its white edge, on its right.
let callHTML = "";
function placeCall() {
  const el = $("call"); if (!el) return; const st = STEPS[S.step], A = st.call && !S.waiting ? callAnchor(st.call) : null; let h = "";
  if (A) { const x = S.tx + A.x * S.k, y = S.ty + A.y * S.k;
    if (x >= 0 && x <= MW && y >= 0 && y <= MH) {
      const o = (TU.pos && TU.pos["call:" + st.call]) || { x: 0 }, ok = o.u ? (TU._k || 1) : 1, K = (TU._k || 1) * (TU.call || 1), bw = (TU.callW || 230) * K;   // u: offsets in 1920-screen px (layers_tune.js)
      const bx = Math.min(edgeX() - 250, x + 46) + o.x * ok, by = y - (9 + 13.5 * 1.38 / 2 * K), left = bx + bw / 2 < x, ex = left ? bx + bw : bx, lc = TU.callLineC, lw = TU.callLineW;
      h = `<svg class="cl" width="${MW}" height="${MH}"><line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${y.toFixed(1)}" style="stroke:${lc};stroke-width:${lw}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7" style="stroke:${lc}"/></svg>` +
        `<div class="cb${left ? " left" : ""}" data-k="${st.call}" style="left:${bx.toFixed(1)}px;top:${by.toFixed(1)}px">${TXT("call:" + st.call, A.t)}</div>`; } }
  if (h && h !== callHTML) { el.innerHTML = h; callHTML = h; } el.hidden = false; el.classList.toggle("off", !h);   // SMOOTHNESS (10 Dec): fades out (0.25 s, the last place kept) and in (0.4 s)
}
// HOOK COPY (10 Dec, Krishna): the title screen is India, the only screen in the title-page layout (left dimming, the card on the left).
// showIntro: to it (a flight back from the belt; at load, at once). leaveTitle: → on it; the layout switches, once, to the steps', and the
// camera flies to the belt. Underneath, the steps' state is the belt's (lines on, nothing else), as under the old title page.
function showIntro(instant) {
  goStep(0, false, { cam: false }); clearTimeout(S.laterT);
  const el = $("intro"), v = PRE[0].view(), sc = SCENE.title, fly = TU.preFly || 2600;
  S.pre = 0; preCard(0); el.hidden = false; document.body.classList.add("intro"); document.body.classList.remove("grain");
  clearTimeout(showIntro.t);
  if (instant) { stopCam(); clearTimeout(S.satT); Object.assign(S.t, sc); Object.assign(S, v); el.classList.remove("flying"); dirty = true; return; }
  el.classList.add("flying"); showIntro.t = setTimeout(() => el.classList.remove("flying"), fly * (TU.preCardAt || 0.58));   // the card and the dimming come in as the camera lands
  for (const k in sc) if (!SATK[k]) tweenOnly(S.t, k, sc[k], fly * (TU.preFade || 0.6));
  satHandover(sc, fly * (TU.preFade || 0.6), fly);
  flyLong(v, fly);
}
function leaveTitle() {
  const el = $("intro"); clearTimeout(showIntro.t); el.classList.add("flying"); document.body.classList.add("swap", "swapnav"); document.body.classList.remove("intro");   // the card and the dimming fade (0.7 s); the tabs, caption and key come in as the camera lands (smoothness, 10 Dec)
  showIntro.t = setTimeout(() => { el.hidden = true; el.classList.remove("flying"); S.pre = PRE.length; preCard(PRE.length); }, 700);
  goStep(0, false, { from: "title" });
}
let idleT = null; const IDLE_MS = 90000;           // the exhibition: 90 s without a touch returns to the title page
// Presenter mode (Krishna, 4 Dec: one story, two modes): ?talk in the URL, or the P key. No idle reset; the keys are the same in both modes
// (→ / Page Down = next, ← / Page Up = back: what a clicker sends; on the title page → is Begin, and ← on the first step returns to it).
// HOOK COPY (9 Dec, Krishna): this folder is the talk's copy of the exhibition map (web/layers), shown by the hook after its slide 2.
// Changes from the exhibition map: always presenter mode (no idle reset, P does nothing); the title screen is India (PRE; 10 Dec), then the
// belt and Punjab as steps ("The grain"; no Punjab title page, no Begin / Skip, no Explore tab); the wells are the last step, and → there flips the map into the soil section (flip_canvas.js); each view keeps its own satellite layer
// (drawBase). All marked HOOK COPY. Inside a parent page, ← on India and → on the last step are posted to it instead.
const HOOK = msg => { if (window.parent !== window) return window.parent.postMessage(Object.assign({ hookMap: 1 }, msg), "*");
  if (msg.next) { if (HOOK.going) return; HOOK.going = true;
    if (window.flipToSectionCanvas && typeof FLIP_DATA !== "undefined") return window.flipToSectionCanvas().catch(() => { location.href = "../../section/smoke_page.html"; });   // the wells flip into the section
    document.body.style.transition = "opacity .5s"; document.body.style.opacity = 0; setTimeout(() => { location.href = "../../section/smoke_page.html"; }, 500); } };   // fallback if the flip cannot run: a plain fade to the section
const LAST = STEPS.findIndex(q => q.id === "wells");   // HOOK COPY (9 Dec): the talk's last step, the wells; → there goes to the soil section
// HOOK COPY (10 Dec, Krishna, hub): the title screen, India (screen 1). Round 2: the kicker INDIA (white), SHIFTING GROUND (the map's red),
// the subtitle (the poster's wording, white), then the poster's credit lines plus the review's (white) where the two numbers were (the
// numbers are spoken now); no source. Sizes: Tune → Text → Title screen. Camera: the whole country, 10% tighter than on 9 Dec.
// (9 Dec: the talk opened on India and the belt before the Punjab title page; the belt and Punjab are steps now, in STEPS.)
const PRE = SA ? [
  { kick: "India", h: "SHIFTING GROUND", sub: "FARMLANDS ON AN ENVIRONMENTAL OVERDRAFT", view: () => preView(0, SA.india_bbox, 1.04 / 1.1),
    cred: ["KRISHNA GOYAL", "M.S. Computational Design Practices, Columbia GSAPP", "Colloquium 2 · Laura Kurgan, Lorenzo Villaggi · Fall 2026", "Review 3: Propose · 10 December 2026"] },
] : [];
S.pre = PRE.length;                                   // 0 = the title screen; PRE.length = the steps
function preView(i, b, grow, free) {                 // Tune → Layout → Camera: zoom (× the fit) and shift (share of the screen) per view (0 India, 1 the belt)
  const v = fitView(b, grow / (TU["pre" + i + "Z"] || 1), free); return { ...v, tx: v.tx + (TU["pre" + i + "X"] || 0) * MW, ty: v.ty + (TU["pre" + i + "Y"] || 0) * MH };
}
function fitView(b, grow = 1, free = false) {         // as punjabView: the box in the space right of the title card; free (the steps): the same
  const w = (b[2] - b[0]) * grow, h = (b[3] - b[1]) * grow, left = Math.min(MW * 0.42, 720 * Math.min(1, MW / 1920, MH / 1080));   // zoom, centred on the screen
  const aw = Math.max(100, MW - left - 60), ah = Math.max(100, MH - 140), k = Math.min(aw / w, ah / h);                              // as the crop step's map is
  return { k, tx: (free ? MW / 2 : left + 30 + aw / 2) - (b[0] + b[2]) / 2 * k, ty: 70 + ah / 2 - (b[1] + b[3]) / 2 * k };
}
const grainView = st => st.scene === "belt" ? preView(1, SA.belt_bbox, 1.7, true) : fitView(PJ.punjab_bbox, 1, true);   // HOOK COPY (10 Dec)
function preCard(i) {
  const box = $("preBox"), ib = $("introBox"); ib.style.visibility = "hidden";   // #introBox holds no words now: it is the title card's tuned place (Layout)
  if (i >= PRE.length) { box.hidden = true; return; }
  const P = PRE[i];
  box.innerHTML = `<div class="kicker">${P.kick}</div><h1>${P.h}</h1><div class="sub">${P.sub}</div><div class="cred">${P.cred.map((t, j) => `<p${j ? "" : ' class="name"'}>${t}</p>`).join("")}</div>`;
  box.hidden = false; placePre();
}
function placePre() { if (window.__tune) window.__tune.apply(); }   // the card's size, place, colours and edited words: layers_tune.js (apply → placePreBox)
addEventListener("resize", () => setTimeout(placePre, 50));

addEventListener("message", e => { const m = e.data || {}; if (!m.hookCmd) return;
  if (m.hookCmd === "title") showIntro();
  if (m.hookCmd === "goto") { const i = STEPS.findIndex(q => q.id === m.id);   // straight to a step, as if arrived there (back from the section)
    clearTimeout(showIntro.t); S.pre = PRE.length; preCard(PRE.length); $("intro").hidden = true; $("intro").classList.remove("flying"); document.body.classList.remove("intro");
    goStep(i < 0 ? 0 : i, false, { instant: true }); }
  if (m.hookCmd === "key") dispatchEvent(new KeyboardEvent("keydown", { key: m.key })); });
let TALK = true;
function setTalk(v) { TALK = v; document.body.classList.toggle("talk", v); poke(); flash(v ? "Presenter mode: no idle reset" : "Exhibition mode: idle reset after 90 s"); }
function flash(t) { const el = $("modeflash"); if (!el) return; el.textContent = t; el.hidden = false; clearTimeout(flash.t); flash.t = setTimeout(() => { el.hidden = true; }, 1800); }
const SWAP_OUT = 260;                               // smoothness (10 Dec): the caption's fade-out (0.25 s in index.html) and a frame
const LATER_MS = 1600;                              // a step's second moment (the merged step: the rice arrives on the ground)
// PACE (10 Dec, Krishna: "the zoom and the transitions from step 3 onwards to the sixth are coming out a little quick"): a move between
// Sangrur–Barnala, Pumped, Burnt and On the ground (either way) runs PACE times slower: the zoom (1.4 s), the layers' fades (0.9 s; the red
// dots 1.4 s), the card's return and the second moment. ?pace=1 is as before; ?pace=1.2 … 2 to try others. Other moves are unchanged.
const PACE_IDS = new Set(["blocks", "pumped", "burnt", "wells"]);
const PACE = Q.has("pace") ? Math.max(0.5, Math.min(3, +Q.get("pace") || 1)) : 1.4;
function poke() { clearTimeout(idleT); if (TALK) return; if ($("tune").hidden) idleT = setTimeout(() => { $("drawer").hidden = true; $("tip").style.display = "none"; showIntro(); }, IDLE_MS); }
// o (HOOK COPY, 10 Dec): from: "title" (→ on India); cam: false (layers and year only; showIntro sets the camera); instant (no animation: ?goto, ?step)
function goStep(n, quiet, o = {}) {
  const prev = STEPS[S.step];
  S.step = Math.max(0, Math.min(STEPS.length - 1, n)); const st = STEPS[S.step];
  clearTimeout(S.laterT); S.waiting = false;
  S.pace = !o.instant && prev && prev !== st && PACE_IDS.has(prev.id) && PACE_IDS.has(st.id) ? PACE : 1;   // PACE: steps 3–6
  // SMOOTHNESS (10 Dec, Round 2 Part 2): one press, one change. The caption, key and callout fade out (0.25 s, body.swap), change out of sight,
  // and fade back in (0.4 s) when the camera has landed; the old card no longer changes words in front of the audience, and the new one
  // never arrives before the camera stops. Instant (?step, back from the section) and quiet changes are as before.
  const soft = !quiet && !o.instant; clearTimeout(S.swapT); clearTimeout(S.swapIn);
  if (soft) { document.body.classList.add("swap"); S.hold = true; } else { document.body.classList.remove("swap", "swapnav"); S.hold = false; }
  renderNav(); if (!soft) renderCap();
  document.body.classList.toggle("grain", !!st.scene);   // HOOK COPY: the grain steps: no zoom stack, the map not draggable (as under the old title page)
  if (quiet) return;
  S.xLate = null;                                       // zoom pass: a new step takes the photos over from where they are
  S.waiting = !!st.later;
  stopPlay();
  S.inStep = true; for (const l of LAYERS) { const v = !!st.on[l.id] && !(st.later && st.later.on[l.id]); if (S.on[l.id] !== v) setLayer(l.id, v); } S.inStep = false;
  // ZOOM PASS (10 Dec): tweenOnly, so the newest press wins. With tween() both fades ran and the older won each frame; when one long frame
  // ended both (2x screen, ~400 ms), the older one was applied last: Punjab →→ landed on Pumped with Sangrur–Barnala's dimming and outlines.
  const g = st.ghost || {}; tweenOnly(S.t, "gRice", g.rice || 0, 900 * S.pace); tweenOnly(S.t, "gUnits", g.units || 0, 900 * S.pace); tweenOnly(S.t, "dim", st.dim || 0, 900 * S.pace); tweenOnly(S.t, "border", st.border || 0, 900 * S.pace);
  setYear(st.year);
  FIT = fitSite(); const to = st.scene ? grainView(st) : st.view === "belt" ? FIT : st.view === "fire" ? fitBox(T.fireBox, .02) : null;
  let wait = 0, land = 0;                                // the flight's length: a step's second moment (later) counts from the landing; land: when the card comes back
  if (o.cam !== false) { const sc = SCENE[st.scene || "map"];
    if (o.instant) { stopCam(); clearTimeout(S.satT); Object.assign(S.t, sc); if (to) Object.assign(S, to); }
    else if (o.from === "title" || prev.scene || st.scene) {   // HOOK COPY (10 Dec): to, from or between the grain steps, one long flight, as the title page's
      const long = prev.id === "punjab" && st.id === "blocks" && o.from !== "title", fly = long ? 5000 : TU.preFly || 2600;   // Punjab → the 11 blocks: the old 5 s flight
      const late = !!to && sc.saX - S.t.saX > 0.5 && to.k / S.k > 1.5;   // zoom pass: the photos coming in on a zoom-in swap late (photoLate)
      for (const k in sc) if (!SATK[k] && !(late && k === "saX")) tweenOnly(S.t, k, sc[k], long && k === "intro" ? 4200 : fly * (TU.preFade || 0.6));
      satHandover(sc, fly * (TU.preFade || 0.6), fly);
      if (to) flyLong(to, fly); if (late) photoLate(); wait = fly; land = fly; }
    else { for (const k in sc) tweenOnly(S.t, k, sc[k], 900 * S.pace);
      // SMOOTHNESS (10 Dec, Round 2 Part 2): a big zoom (Pumped ↔ Burnt ↔ On the ground: ×8.6) flies in even steps of zoom (flyLong, as the
      // grain steps do), same 1.4 s, same start and end. flyTo eased the scale itself, so a zoom-out did most of its zooming in the last
      // frames (up to ×1.66 between two frames). Small moves keep flyTo.
      if (to) { const still = Math.abs(to.k / S.k - 1) < 1e-4 && Math.abs(to.tx - S.tx) < 0.5 && Math.abs(to.ty - S.ty) < 0.5;   // same view (Sangrur–Barnala ↔ Pumped): the card does not wait on a flight
        if (Math.abs(Math.log(to.k / S.k)) > Math.log(1.5)) flyLong(to, 1400 * S.pace); else flyTo(to, 1400 * S.pace); land = still ? 0 : 1400 * S.pace; } } }
  // HOOK COPY (9 Dec): the wells caption counts the wells in view, and the talk now reaches it from Burnt's close-up, so it is written for
  // where the camera is going, not where it is mid-flight (it read "The 2 wells" until the camera landed)
  const capAt = () => { if (!to) return renderCap(); const o = { k: S.k, tx: S.tx, ty: S.ty }; Object.assign(S, { k: to.k, tx: to.tx, ty: to.ty });
    try { renderCap(); } finally { Object.assign(S, o); } };
  S.swapT = setTimeout(() => { S.hold = false; capAt(); renderKey(); }, soft ? SWAP_OUT : 60);
  if (soft) S.swapIn = setTimeout(() => document.body.classList.remove("swap", "swapnav"), Math.max(SWAP_OUT + 20, land));
  if (st.later) { const i = S.step, L = st.later, P = S.pace; S.laterT = setTimeout(() => { if (S.step !== i) return; S.waiting = false;
    S.inStep = true; for (const id in L.on) setLayer(id, true); S.inStep = false;
    if (L.dim != null) tweenOnly(S.t, "dim", L.dim, 900 * P); if (L.border != null) tweenOnly(S.t, "border", L.border, 900 * P); renderKey(); dirty = true; }, LATER_MS * P + wait); }
  if (o.instant) { for (const q of anim) q.obj[q.key] = q.to; anim.length = 0; dirty = true; }
}
function startPlay() { stopPlay(); let Y = S.year >= 2026 ? 2017 : S.year; setYear(Y);
  S.playing = setInterval(() => { Y++; if (Y > 2026) return stopPlay(); setYear(Y); }, 1100); $("play").textContent = "■ Stop"; }
function stopPlay() { if (S.playing) clearInterval(S.playing); S.playing = null; $("play").textContent = "▶ Play 2017–2026"; }

// ---------- interaction ----------
// zoom out stops at the home view (FIT), in 16x
function zoomAt(f, mx, my) { const k = Math.max(FIT.k, Math.min(FIT.k * 16, S.k * f)); const r = k / S.k;
  S.tx = mx - (mx - S.tx) * r; S.ty = my - (my - S.ty) * r; S.k = k; dirty = true; }
function bind() {
  const mw = $("mapwrap"); let drag = null; const still = () => document.body.classList.contains("grain");   // HOOK COPY: the grain steps' maps hold still
  mw.addEventListener("wheel", e => { e.preventDefault(); if (still()) return; const r = mw.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  mw.addEventListener("mousedown", e => { if (still()) return; drag ={ x: e.clientX, y: e.clientY, tx: S.tx, ty: S.ty }; mw.classList.add("drag"); });
  addEventListener("mouseup", () => { drag = null; mw.classList.remove("drag"); });
  addEventListener("mousemove", e => {
    const r = mw.getBoundingClientRect();
    if (drag) { S.tx = drag.tx + e.clientX - drag.x; S.ty = drag.ty + e.clientY - drag.y; dirty = true; $("tip").style.display = "none"; return; }
    if (e.target.closest && e.target.closest("#secwrap")) return;
    if (!still() && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom && !e.target.closest("#zoom,#drawer,#key,#cap,#stepnav,#intro,#tune")) hover(e.clientX - r.left, e.clientY - r.top, e.clientX, e.clientY);
    else $("tip").style.display = "none";
  });
  $("secwrap").addEventListener("mousedown", e => { drag = { x: e.clientX, y: e.clientY, tx: S.tx, ty: S.ty }; });
  $("secwrap").addEventListener("mousemove", e => {             // the section: the nearest well row lights its leader and its well
    if (drag) return; const r = $("secwrap").getBoundingClientRect(), m = S.sec === "bottom" ? e.clientX - r.left : e.clientY - r.top; let best = null, bd = 5;
    for (const q of (S.rows || [])) { const d = Math.abs(q.ra - m); if (d < bd) { bd = d; best = q.w; } }
    if (S.hw !== best) { S.hw = best; dirty = true; } if (best) wellTip(best, e.clientX, e.clientY); else $("tip").style.display = "none"; });
  $("secwrap").addEventListener("mouseleave", () => { S.hw = null; dirty = true; $("tip").style.display = "none"; });
  $("secwrap").addEventListener("wheel", e => { e.preventDefault(); const r = $("secwrap").getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * 0.0015), S.sec === "bottom" ? e.clientX - r.left : MW / 2, S.sec === "bottom" ? MH / 2 : e.clientY - r.top); }, { passive: false });
  $("zin").onclick = () => zoomAt(1.6, edgeX() / 2, edgeY() / 2); $("zout").onclick = () => zoomAt(1 / 1.6, edgeX() / 2, edgeY() / 2); $("zfit").onclick = () => { FIT = fitSite(); flyTo(FIT, 900); };
  $("yearsl").oninput = e => { stopPlay(); setYear(+e.target.value); };
  $("play").onclick = () => S.playing ? stopPlay() : startPlay();
  const menu = (v = $("drawer").hidden) => { const d = $("drawer"), r = $("menu").getBoundingClientRect(); d.hidden = !v; $("menu").setAttribute("aria-expanded", v);
    if (v) Object.assign(d.style, { left: "auto", bottom: "auto", top: Math.max(8, r.top) + "px", right: (innerWidth - r.left + 6) + "px", maxHeight: `calc(100vh - ${Math.max(8, r.top) + 16}px)` }); };   // beside the button, under home (2 Dec)
  $("menu").onclick = () => menu(); S.menu = menu;
  document.querySelectorAll("#secsel button").forEach(b => b.onclick = () => setSec(b.dataset.s));
  addEventListener("keydown", e => {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable || !$("tune").hidden && (e.key === "ArrowLeft" || e.key === "ArrowRight") && document.body.classList.contains("tune-edit")) return;
    if (e.key === "m" || e.key === "M") return S.menu(); if (e.key === "s" || e.key === "S") return setSec(S.sec === "bottom" ? "right" : "bottom"); if (e.key === "Escape") return S.menu(false);
    if (e.key === "p" || e.key === "P") return;   // HOOK COPY: always presenter mode
    const onIntro = document.body.classList.contains("intro"), fwd = e.key === "ArrowRight" || e.key === "PageDown", bwd = e.key === "ArrowLeft" || e.key === "PageUp";
    if ((fwd || bwd) && onIntro) { e.preventDefault(); return fwd ? leaveTitle() : HOOK({ back: 1 }); }   // HOOK COPY (10 Dec): India → the belt (a step)
    if (fwd && S.step === LAST) { e.preventDefault(); return HOOK({ next: 1 }); }   // HOOK COPY: after the wells, the soil section
    if (fwd) goStep(S.step + 1); else if (bwd) { if (S.step === 0) showIntro(); else goStep(S.step - 1); }
    else if (e.key === "e" || e.key === "E") goStep(STEPS.length - 1); else if (e.key === "+" || e.key === "=") zoomAt(1.6, MW / 2, MH / 2);
    else if (e.key === "-") zoomAt(1 / 1.6, MW / 2, MH / 2); else if (e.key === "0") { FIT = fitSite(); flyTo(FIT, 900); } else if (e.key === "y" || e.key === "Y") S.playing ? stopPlay() : startPlay();
  });
  addEventListener("resize", () => { resize(); dirty = true; });
  for (const ev of ["mousemove", "mousedown", "wheel", "keydown", "touchstart"]) addEventListener(ev, poke, { passive: true }); document.body.classList.toggle("talk", TALK); poke();
}

// ---------- start ----------
$("credit").innerHTML = "Satellite: Sentinel-2 cloudless 2023 by EOX IT Services GmbH (s2maps.eu; contains modified Copernicus Sentinel data 2023), CC BY-NC-SA 4.0. Rivers, canals, drains, borders: © OpenStreetMap contributors, ODbL. Draft interface: Claude's pass, to Krishna's brief. Frame: drawing kit, 1 mm = 200 m, UTM 43N.";
buildLines(); document.body.classList.toggle("sec-bottom", S.sec === "bottom"); document.body.classList.add("panel-off"); document.body.classList.toggle("sat-dark", S.base === "dark");
resize(); Object.assign(S, FIT); setSec(S.sec); ticks(); renderLegend(); setYear(2026); bind();
// ?step=N opens at a step, without the title screen (1-based, 1 = the belt; for print checks); &instant skips the animations
const st0 = Math.max(1, +(Q.get("step") || 1)) - 1;
if (Q.get("goto")) dispatchEvent(new MessageEvent("message", { data: { hookCmd: "goto", id: Q.get("goto") } }));   // ?goto=wells: back from the section
else if (PRE.length && !Q.get("step") && !Q.has("instant")) { showIntro(true); setTimeout(placePre, 300); setTimeout(placePre, 1500); }   // HOOK COPY: the talk opens on India (placed again once the tuning has loaded)
else goStep(st0, false, { instant: true });
if (Q.has("instant")) { stopPlay(); for (const a of anim) a.t0 = -1e9; if (Q.get("year")) setYear(+Q.get("year")); }
requestAnimationFrame(frame);
// ZOOM PASS (9 Dec): what a zoom draws is ready before the first press: the dot stamps and the fire slices' sample maps for every dot size the
// talk reaches (up to the Burnt close-up's largest dot, with 10% to spare), built 2.5 s after load in 8 ms slices between frames. Before, they
// were built on the first flights that needed them, inside those flights' frames.
function prebuild() {
  const d = S.dpr, kMax = Math.max(2 * TU.pitch, fitBox(T.fireBox, .02).k) * 1.1, hi = Math.ceil(TU.riceR * kMax * d * RQ), lo = Math.round(1.6 * d * RQ) - 1;
  let rq = 1, ph = 0; prebuild.t0 = performance.now();
  (function slice() { const t = performance.now();
    while (rq <= hi && performance.now() - t < 8) { stampOf(rq, ph); if (rq >= lo) anglesOf(rq, ph); if (++ph === 16) { ph = 0; rq++; } }
    if (rq <= hi) setTimeout(slice, 16); else prebuild.done = { ms: Math.round(performance.now() - prebuild.t0), sizes: hi }; })();
}
const startPrebuild = () => setTimeout(prebuild, 2500);
if (document.readyState === "complete") startPrebuild(); else addEventListener("load", startPrebuild);
addEventListener("resize", () => { clearTimeout(prebuild.r); prebuild.r = setTimeout(prebuild, 600); });   // full screen after load: the larger sizes too (built ones are skipped)
// canvas text (title-page names, the section panel) drawn before Inter has loaded falls back to another face and stays so: redraw once it is in
if (document.fonts) { document.fonts.ready.then(() => { dirty = true; }); document.fonts.addEventListener("loadingdone", () => { dirty = true; }); }
window.__layers = { S, BL, T, PYR, drawBase, wellsStep: LAST, sectorOf, anglesOf, prebuild, caches: CACHES,   // zoom pass: sectorOf etc. for checks   // wellsStep: the flip preloads the section there (flip_canvas.js)
  redraw: () => { dirty = true; },
  settle: () => { for (const q of anim) q.obj[q.key] = q.to; anim.length = 0; },
  PRE, rePre: () => { if (S.flight || anim.some(q => q.obj === S)) return;   // Tune (and a resize): re-frame the India view or the grain steps live
    const st = STEPS[S.step], v = document.body.classList.contains("intro") ? PRE[0] && PRE[0].view() : st.scene ? grainView(st) : null; if (v) { Object.assign(S, v); dirty = true; } },
  draw: () => { drawMap(); drawSection(); placeLines(); placeLabels(); placeCall(); }, goStep, unitDots, beltStage, setTalk, talk: () => TALK, STEPS, STEPS_U: STEPS, showIntro, leaveTitle, punjabView, stepFlight,
  labelBoxes, callText: k => { const A = callAnchor(k); return A ? A.t : ""; },     // for checking in the console and for layers_tune.js
  ringOf, flipRows };   // HOOK COPY (Round 2): the flip's rings (flip_canvas.js)
})();
