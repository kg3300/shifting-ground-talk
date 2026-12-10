// HOOK COPY (9 Dec 2026, Krishna: the talk ends on the wells, then "the points on the map of the wells rotate to form a sectional view"):
// the Review 2 hook's flip (hook_tour/flip.js, Krishna 10 Nov), ported from the MapLibre globe to this canvas map. Same move, same timings,
// landing on the section page's ground line and well heads (10 Dec: section/landing_92-2.js, Krishna's Figma frame 92:2, read by both):
//   1. everything fades to white, 0-1.6 s;
//   2. inside the Sangrur-Barnala outline the map stays (a snapshot at the press: satellite, dots, rings, block lines), the outline
//      darkening from white to black as the background whitens;
//   3. outline and map turn in 3D about a horizontal axis until edge-on, 1.0-3.4 s, carried onto the section's ground line;
//      the 15 section wells ride the turning plane and slide to the spots where their lines drop in the section;
//   4. the section (smoke_page.html), already loaded underneath (see NO PAGE LOAD below), is uncovered on those same pixels and
//      builds itself from that line.
// CONTRACT WITH THE MAP (for anyone editing this map, 10 Dec): this file needs, from layers.js, window.__layers.S (step, k, tx, ty, dpr),
// window.__layers.wellsStep (index of the "wells" step), FLIP_DATA (data/flip_data.js), the #mapwrap, #base and #map elements and the
// #blocks paths; layers.js calls window.flipToSectionCanvas() on → at the wells step (HOOK, with smoke_page.html as the fallback). Its
// layers use z-index 150-152 and the section's frame 160: keep the map's own UI below 150. From the section it needs only
// section/geometry.js, section/landing_92-2.js and section/smoke_page.html's two messages (sectionReady, sectionGo).
// Round 2 (10 Dec, Krishna: "the 15 rings must ride the flip onto the section's 15 wells"): the map's rings are taken off the snapshot
// (__layers.S.noRings, __layers.draw) and drawn here as ellipses that travel with their well dots and close onto the wells' heads,
// fading as they land (__layers.ringOf(code): radius, colour, width as the map draws them). Optional: without ringOf, as before.
// What differs from flip.js: positions come from this map's own frame (data/flip_data.js: outline and wells in mm), the snapshot is
// composed from this map's canvases and clipped by CSS (no PNG encoding, so the move starts at once on the press), and the section's
// well file is not fetched (it is in flip_data.js). The section's geometry module is loaded ahead, while the map is shown.
// Not a copy of the exhibition map's behaviour: the exhibition map has no flip.
(function () {
"use strict";
const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
const FLIP_TIMES = { fade: 1.6, flipStart: 1.0, flip: 2.4, hold: 0.25 };   // seconds, as flip.js (Krishna, 10 Nov)

// the map as it is now, inside its box: the base and data canvases, and the block lines (drawn from the SVG's paths)
function snapshot(box, S) {
  const d = S.dpr || devicePixelRatio || 1, cv = document.createElement("canvas"); cv.width = Math.round(box.width * d); cv.height = Math.round(box.height * d);
  const c = cv.getContext("2d"); c.fillStyle = "#000"; c.fillRect(0, 0, cv.width, cv.height);
  for (const id of ["base", "map"]) { const el = document.getElementById(id); if (el && el.width) { const r = el.getBoundingClientRect();
    c.drawImage(el, (r.left - box.left) * d, (r.top - box.top) * d, r.width * d, r.height * d); } }
  const T = window.LAYERS_TUNE || {};
  c.save(); c.setTransform(d * S.k, 0, 0, d * S.k, d * S.tx, d * S.ty);
  c.strokeStyle = T.lcBlock || "#fff"; c.globalAlpha = T.laBlock ?? 0.5; c.lineWidth = (T.lwBlock ?? 0.8) / S.k; c.lineJoin = "round";
  for (const p of document.querySelectorAll("#blocks path")) { const dd = p.getAttribute("d"); if (dd) c.stroke(new Path2D(dd)); }
  c.restore();
  return cv;
}
const GEO_URL = "../../section/geometry.js";
let GEO = null; const geo = () => GEO || (GEO = import(GEO_URL).catch(e => { GEO = null; throw e; }));
// where the flip lands: the ground line and well heads exactly as Krishna drew them in Figma frame 92:2, the page the flip opens
// (section/landing_92-2.js; the section page reads the same file, so the hand-off is pixel for pixel: same place, same size)
const LAND_URL = "../../section/landing_92-2.js";
let LANDP = null; const landing = () => LANDP || (LANDP = new Promise((res, rej) => { if (window.LANDING_92_2) return res(window.LANDING_92_2);
  const sc = Object.assign(document.createElement("script"), { src: LAND_URL }); sc.onload = () => res(window.LANDING_92_2);
  sc.onerror = e => { LANDP = null; rej(e); }; document.head.append(sc); }));
setTimeout(() => { geo().catch(() => {}); landing().catch(() => {}); }, 4000);   // loaded ahead, so the press does not wait on the network

// NO PAGE LOAD AT THE SWITCH (10 Dec, Krishna: "going white screen and back to the section"). A page load always risks a blank frame
// between the two pages. Instead the section page is loaded underneath the map in a hidden frame as soon as the map reaches its wells
// step (since 10 Dec Round 2: at page load, below): it draws its first state (white, 92:2's line and heads, exactly the flip's last frame), decodes its images and waits. When the
// flip ends the frame is uncovered and told "go"; the keys then go to it, and it leaves the whole tab when → or ← is pressed.
const SECTION_URL = "../../section/smoke_page.html?from=hook&embed";
let SEC = null;
function sectionFrame() {
  if (SEC) return SEC;
  const f = document.createElement("iframe");
  f.setAttribute("style", "position:fixed;left:0;top:0;width:100vw;height:100vh;border:0;margin:0;z-index:160;opacity:0;pointer-events:none;background:#fff");
  f.setAttribute("aria-hidden", "true"); f.tabIndex = -1;
  let ok; const ready = new Promise(res => { ok = res; });
  addEventListener("message", e => { if (e.source === f.contentWindow && e.data && e.data.sectionReady) ok(true); });
  f.src = SECTION_URL; document.body.append(f);
  return SEC = { f, ready };
}
const atWells = () => { const L = window.__layers; return L && L.wellsStep >= 0 && L.S.step === L.wellsStep; };
// (not when this map sits inside the old hook page, hook_tour/index.html: there the parent page does the switch)
// SMOOTHNESS (10 Dec, Round 2 Part 2; Krishna: "everything preloaded at page load"): the frame is now loaded 1.5 s after the map's page
// has loaded, not when the wells step is reached (it waited on the network mid-talk, 45 s in). It draws its first state and waits for "go",
// so it costs nothing while hidden. The wells-step watch stays as a fallback.
const early = () => setTimeout(sectionFrame, 1500);
if (window.parent === window) { if (document.readyState === "complete") early(); else addEventListener("load", early); }
const watch = window.parent === window ? setInterval(() => { if (atWells()) { sectionFrame(); clearInterval(watch); } }, 400) : 0;

window.flipToSectionCanvas = async function ({ url = "../../section/smoke_page.html?from=hook", fromWidth = 3, freezeAt = null } = {}) {
  const [{ frameToScreen, wellXs, WELL_ICON }, LD] = await Promise.all([geo(), landing()]);
  const T = FLIP_TIMES, L = window.__layers, S = L.S, F_ = FLIP_DATA;
  const box = document.getElementById("mapwrap").getBoundingClientRect();
  const P = ([x, y]) => ({ x: box.left + S.tx + x * S.k, y: box.top + S.ty + y * S.k });            // map mm -> screen px
  const pts = F_.rings.map(r => r.map(P));
  const ringOf = L.ringOf ? F_.wells.map(w => L.ringOf(w.code)) : [];
  if (L.ringOf && L.draw) { S.noRings = true; L.draw(); }                       // the snapshot without the rings: they ride as vectors (below)
  const snap = snapshot(box, S);
  if (S.noRings) { S.noRings = false; L.redraw(); }
  const XS = wellXs(F_.wells, F_.W, F_.E);                                     // the wells' order west to east, as the section spaces them
  const rank = XS.map((x, i) => i).sort((a, b) => XS[a] - XS[b]), head = []; rank.forEach((wi, k) => { head[wi] = LD.heads[k]; });
  const wpts = F_.wells.map((w, i) => ({ ...P([w.x, w.y]), H: head[i] }));       // each well lands on its own head in 92:2
  const all = pts.flat(), minX = Math.min(...all.map(p => p.x)), maxX = Math.max(...all.map(p => p.x));
  const cx = (minX + maxX) / 2, cy = (Math.min(...all.map(p => p.y)) + Math.max(...all.map(p => p.y))) / 2;
  const F = frameToScreen(), X0s = F.x(LD.line.x0), X1s = F.x(LD.line.x1), ty = F.y(LD.line.y), hy = F.y(LD.cy) - ty;
  const sx = (X1s - X0s) / (maxX - minX), txc = (X0s + X1s) / 2;
  const toW = LD.line.w * F.s, D = Math.max(innerWidth, innerHeight) * 1.1;
  const ringPath = ring => ring.map((p, i) => (i ? "L" : "M") + p.x.toFixed(1) + " " + p.y.toFixed(1)).join(" ") + " Z";
  const NS = "http://www.w3.org/2000/svg";

  const veil = Object.assign(document.createElement("div"), { style: "position:fixed;inset:0;background:#fff;opacity:0;z-index:150;pointer-events:none" });
  const red = document.createElement("div");          // the map inside the outline: the snapshot canvas, clipped to the outline's rings
  red.setAttribute("style", `position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:151;pointer-events:none;transform-origin:${cx}px ${cy}px;` +
    `clip-path:path("${pts.map(ringPath).join(" ")}")`);
  Object.assign(snap.style, { position: "absolute", left: box.left + "px", top: box.top + "px", width: box.width + "px", height: box.height + "px" });
  red.append(snap);
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("style", "position:fixed;inset:0;width:100vw;height:100vh;z-index:152;pointer-events:none");
  const path = document.createElementNS(NS, "path");
  path.setAttribute("fill", "none"); path.setAttribute("stroke-linejoin", "round"); path.setAttribute("stroke-linecap", "round");
  svg.append(path);
  const el = (tag, at) => { const c = document.createElementNS(NS, tag); for (const k in at) c.setAttribute(k, at[k]); svg.append(c); return c; };
  const rings = ringOf.map(R => R && { R, under: el("ellipse", { fill: "none", stroke: "rgba(0,0,0,.55)" }), line: el("ellipse", { fill: "none", stroke: `rgb(${R.col.join(",")})` }),
                                        pin: el("circle", { r: 1.8, fill: "#fff" }) });   // the map's ring: dark under-stroke, the colour, the white centre
  const dots = wpts.map(() => { const c = document.createElementNS(NS, "ellipse"); svg.append(c); return c; });
  document.body.append(veil, red, svg);

  const draw = t => {
    const a = ease(t / T.fade), u = ease((t - T.flipStart) / T.flip), th = u * Math.PI / 2;
    const De = D / Math.max(1e-4, Math.sin(Math.PI * u));
    const TX = u * (txc - cx), TY = u * (ty - cy), Sx = lerp(1, sx, u);
    red.style.transform = `translate(${TX}px, ${TY}px) scaleX(${Sx}) perspective(${De}px) rotateX(${th}rad)`;
    const onPlane = p => { const dx = p.x - cx, dy = p.y - cy, k = De / (De - dy * Math.sin(th));
                           return [cx + TX + Sx * dx * k, cy + TY + dy * Math.cos(th) * k]; };
    path.setAttribute("d", pts.map(ring => ring.map((p, i) => { const [x, y] = onPlane(p); return (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1); })
      .join(" ") + " Z").join(" "));
    const c = Math.round(255 * (1 - a)), wa = ease(t / 0.6);
    wpts.forEach((p, i) => {
      const [x, y] = onPlane(p), xEnd = txc + sx * (p.x - cx), shift = (F.x(p.H[0]) - xEnd) * u;
      dots[i].setAttribute("cx", (x + shift).toFixed(2)); dots[i].setAttribute("cy", (y + hy * u).toFixed(2));
      const g = rings[i]; if (g) {                    // the ring closes onto the well's head as the plane turns, and fades as it lands
        const rx = lerp(g.R.r, p.H[1] * F.s, u), ry = lerp(g.R.r, LD.ry * F.s, u), op = 1 - ease((u - 0.6) / 0.4), X = (x + shift).toFixed(2), Y = (y + hy * u).toFixed(2);
        for (const [e, w] of [[g.under, g.R.w + 1.8], [g.line, g.R.w]]) { e.setAttribute("cx", X); e.setAttribute("cy", Y); e.setAttribute("rx", rx.toFixed(2)); e.setAttribute("ry", ry.toFixed(2));
          e.setAttribute("stroke-width", lerp(w, LD.stroke * F.s, u).toFixed(2)); e.setAttribute("opacity", op.toFixed(3)); }
        g.pin.setAttribute("cx", X); g.pin.setAttribute("cy", Y); g.pin.setAttribute("opacity", (1 - wa).toFixed(3)); }
      dots[i].setAttribute("rx", lerp(WELL_ICON.r * 1.3, p.H[1] * F.s, u).toFixed(2)); dots[i].setAttribute("ry", lerp(WELL_ICON.r * 1.3, LD.ry * F.s, u).toFixed(2));
      dots[i].setAttribute("fill", "#fff"); dots[i].setAttribute("stroke", "#000");
      dots[i].setAttribute("stroke-width", lerp(WELL_ICON.stroke * 1.3, LD.stroke * F.s, u).toFixed(2)); dots[i].setAttribute("opacity", wa);
    });
    path.setAttribute("stroke", `rgb(${c},${c},${c})`);
    path.setAttribute("stroke-width", lerp(fromWidth, toW, u).toFixed(2));
    veil.style.opacity = a;
  };
  const sec = freezeAt == null ? sectionFrame() : null;        // (already loading if the map sat on the wells step)
  if (freezeAt != null) { draw(freezeAt); return { remove: () => { veil.remove(); red.remove(); svg.remove(); }, d: path.getAttribute("d"),
                                                   wells: dots.map(d => [+d.getAttribute("cx"), +d.getAttribute("cy")]) }; }
  const end = T.flipStart + T.flip + T.hold, t0 = performance.now();
  await new Promise(done => { const frame = now => { const t = (now - t0) / 1000; draw(Math.min(t, end)); if (t < end) requestAnimationFrame(frame); else done(); }; requestAnimationFrame(frame); });
  // uncover the section (its first state is this last frame) and start it; if it is not ready within 3 s, load it as a page instead
  const ready = await Promise.race([sec.ready, new Promise(res => setTimeout(() => res(false), 3000))]);
  if (!ready) { location.href = url; return; }
  sec.f.style.opacity = 1; sec.f.style.pointerEvents = "auto"; sec.f.removeAttribute("aria-hidden"); sec.f.tabIndex = 0;
  requestAnimationFrame(() => { veil.remove(); red.remove(); svg.remove(); });
  sec.f.focus(); sec.f.contentWindow.focus();
  sec.f.contentWindow.postMessage({ sectionGo: 1 }, location.origin);
  // from here the map is hidden: a key that still reaches it (focus lost to the address bar, alt-tab) goes to the section, not the map
  addEventListener("keydown", e => { e.stopImmediatePropagation(); e.preventDefault();
    sec.f.contentWindow.focus(); sec.f.contentWindow.dispatchEvent(new KeyboardEvent("keydown", { key: e.key })); }, true);
  document.title = sec.f.contentDocument ? sec.f.contentDocument.title : document.title;
};
})();
