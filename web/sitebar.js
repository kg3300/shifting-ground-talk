// The site's tabs, top left on every part of the talk and every written page (Krishna, 20 Dec 2026): one click to any section.
// Loaded only by the talk site: kit/build_talk_site.py adds this script to the pages; the working pages and the exhibition map do not have it.
// Look: the map's own step tabs (outlined; the current one filled), dark on the map, light on the white pages. Keys are unchanged.
(() => {
  const ME = document.currentScript, ROOT = new URL(".", ME.src).href, HERE = ME.dataset.part;
  const TABS = [["map", "Map", "hook_tour/map/index.html"], ["section", "Section", "section/smoke_page.html"], ["collage", "Timeline", "collage/index.html"],
                ["prover", "Prover", "prover/v3.html"], ["brief", "Brief", "methods/project.html"], ["modes", "Modes of computation", "methods/index.html"], ["design", "Design methods", "methods/design.html"],
                ["precedents", "Precedents", "methods/precedents.html"], ["data", "Data", "methods/data.html"]];
  const WRITTEN = ["brief", "modes", "design", "precedents", "data"], embedded = top !== self;      // embedded: the section, inside the map's page after the flip
  const css = `
  :root { --sb: max(.8px, min(calc(100vw / 1920), calc(100vh / 1080))); }
  #sitebar { position: fixed; z-index: 40; top: calc(8 * var(--sb)); left: var(--sbx, 16px); max-width: calc(100vw - var(--sbx, 16px) - 8px); display: flex; gap: calc(5 * var(--sb)); overflow-x: auto; scrollbar-width: none; transition: opacity .6s; }
  #sitebar::-webkit-scrollbar { display: none; }
  #sitebar a { flex: none; height: calc(30 * var(--sb)); padding: 0 calc(12 * var(--sb)); display: flex; align-items: center; font: 600 max(10.5px, calc(13.5 * var(--sb)))/1 Inter, "Helvetica Neue", Arial, sans-serif;
    letter-spacing: .03em; text-transform: uppercase; text-decoration: none; white-space: nowrap; color: #444; background: #fff; border: 1px solid #bdbdbd; box-sizing: border-box; cursor: pointer; }
  #sitebar a:hover, #sitebar a:focus-visible { color: #000; border-color: #000; outline: none; }
  #sitebar a[aria-current] { background: #000; color: #fff; border-color: #000; }
  #sitebar a.gap { margin-left: calc(14 * var(--sb)); }
  #sitebar.dark a { color: rgba(255,255,255,.8); background: rgba(0,0,0,.82); border-color: rgba(255,255,255,.35); }
  #sitebar.dark a:hover, #sitebar.dark a:focus-visible { color: #fff; border-color: #fff; }
  #sitebar.dark a[aria-current] { background: #fff; color: #000; border-color: #fff; }
  @media print { #sitebar { display: none; } }
  ` + ({                                                     // room for the tabs: each page's own top-left text moves down just enough
    map: `#stepnav { margin-top: calc(28 * var(--sb)); }`,
    section: `:root { --sbx: 24px; }`,
    collage: `:root { --sbx: calc(30 * var(--u)); } #card { margin-top: calc(20 * var(--u)); }`,
    prover: `:root { --sbx: calc(var(--ox) + 80 * var(--u)); }`,
  }[HERE] || `:root { --sbx: clamp(22px, 4.17vw, 80px); } body::before { content: ""; position: fixed; z-index: 39; left: 0; right: 0; top: 0; height: calc(46 * var(--sb)); background: #fff; }`);
  const st = document.createElement("style"); st.textContent = css; document.head.append(st);

  const bar = document.createElement("nav"); bar.id = "sitebar"; bar.setAttribute("aria-label", "Sections"); if (HERE === "map") bar.className = "dark";
  for (const [id, name, path] of TABS) {
    const a = document.createElement("a"); a.textContent = name; a.href = ROOT + path; a.target = "_top"; if (id === HERE) a.setAttribute("aria-current", "page"); if (id === "brief") a.className = "gap";
    // between the Prover and the written pages the address carries the Prover's sliders, so they are found as they were left
    a.addEventListener("click", () => { if ((HERE === "prover" || WRITTEN.includes(HERE)) && (id === "prover" || WRITTEN.includes(id)) && id !== HERE) a.href = ROOT + path + location.search; });
    bar.append(a); }
  // a click on a tab is only that: on the section and the timeline a click anywhere else moves the talk forward
  for (const ev of ["click", "contextmenu", "pointerdown", "mousedown", "mousemove"]) bar.addEventListener(ev, e => e.stopPropagation());
  if (embedded) { bar.style.opacity = 0; bar.style.visibility = "hidden"; addEventListener("message", e => { if (e.source === parent && e.data && e.data.sectionGo) setTimeout(() => { bar.style.visibility = ""; bar.style.opacity = 1; }, 1500); }); }
  document.body.append(bar); bar.querySelector("[aria-current]")?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
})();
