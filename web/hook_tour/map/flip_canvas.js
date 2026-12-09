// HOOK COPY (9 Dec 2026, Krishna: the talk ends on the wells, then "the points on the map of the wells rotate to form a sectional view"):
// the Review 2 hook's flip (hook_tour/flip.js, Krishna 10 Nov), ported from the MapLibre globe to this canvas map. Same move, same timings,
// same landing maths (section/geometry.js), so the outline lands on the section's ground line and each well on its own line:
//   1. everything fades to white, 0-1.6 s;
//   2. inside the Sangrur-Barnala outline the map stays (a snapshot at the press: satellite, dots, rings, block lines), the outline
//      darkening from white to black as the background whitens;
//   3. outline and map turn in 3D about a horizontal axis until edge-on, 1.0-3.4 s, carried onto the section's ground line;
//      the 15 section wells ride the turning plane and slide to the spots where their lines drop in the section;
//   4. the section opens with ?from=hook and builds itself from that line.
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
setTimeout(() => geo().catch(() => {}), 4000);          // loaded ahead (cached), so the press does not wait on the network

window.flipToSectionCanvas = async function ({ url = "../../section/index.html?from=hook", fromWidth = 3, freezeAt = null } = {}) {
  const { SECTION, frameToScreen, wellXs, WELL_ICON } = await geo();
  const T = FLIP_TIMES, L = window.__layers, S = L.S, F_ = FLIP_DATA;
  const box = document.getElementById("mapwrap").getBoundingClientRect();
  const P = ([x, y]) => ({ x: box.left + S.tx + x * S.k, y: box.top + S.ty + y * S.k });            // map mm -> screen px
  const pts = F_.rings.map(r => r.map(P));
  const snap = snapshot(box, S);
  const XS = wellXs(F_.wells, F_.W, F_.E);                                                            // as the section page spaces them
  const wpts = F_.wells.map((w, i) => ({ ...P([w.x, w.y]), X: XS[i] }));
  const all = pts.flat(), minX = Math.min(...all.map(p => p.x)), maxX = Math.max(...all.map(p => p.x));
  const cx = (minX + maxX) / 2, cy = (Math.min(...all.map(p => p.y)) + Math.max(...all.map(p => p.y))) / 2;
  const F = frameToScreen(), X0s = F.x(SECTION.X0), X1s = F.x(SECTION.X1), ty = F.y(SECTION.G);
  const sx = (X1s - X0s) / (maxX - minX), txc = (X0s + X1s) / 2;
  const toW = SECTION.GROUND_W * F.s, D = Math.max(innerWidth, innerHeight) * 1.1;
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
  const dots = wpts.map(() => { const c = document.createElementNS(NS, "circle"); svg.append(c); return c; });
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
      const [x, y] = onPlane(p), xEnd = txc + sx * (p.x - cx), shift = (F.x(p.X) - xEnd) * u;
      dots[i].setAttribute("cx", (x + shift).toFixed(1)); dots[i].setAttribute("cy", y.toFixed(1));
      dots[i].setAttribute("r", (lerp(WELL_ICON.r * 1.3, WELL_ICON.r * F.s, u)).toFixed(2));
      dots[i].setAttribute("fill", "#fff"); dots[i].setAttribute("stroke", "#000");
      dots[i].setAttribute("stroke-width", (WELL_ICON.stroke * lerp(1.3, F.s, u)).toFixed(2)); dots[i].setAttribute("opacity", wa);
    });
    path.setAttribute("stroke", `rgb(${c},${c},${c})`);
    path.setAttribute("stroke-width", lerp(fromWidth, toW, u).toFixed(2));
    veil.style.opacity = a;
  };
  if (freezeAt != null) { draw(freezeAt); return { remove: () => { veil.remove(); red.remove(); svg.remove(); }, d: path.getAttribute("d"),
                                                   wells: dots.map(d => [+d.getAttribute("cx"), +d.getAttribute("cy")]) }; }
  const end = T.flipStart + T.flip + T.hold, t0 = performance.now();
  await new Promise(done => { const frame = now => { const t = (now - t0) / 1000; draw(Math.min(t, end)); if (t < end) requestAnimationFrame(frame); else done(); }; requestAnimationFrame(frame); });
  location.href = url;
};
})();
