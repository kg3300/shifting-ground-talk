// The written pages' keys (the tabs are ../sitebar.js, added by the talk site). The Prover's state travels in the address, so going back finds its sliders as they were left.
const PAGES = ["project.html", "index.html", "design.html", "precedents.html", "data.html"], Q = location.search || "?p=3&m=100&w=100";
const at = Math.max(0, PAGES.indexOf(location.pathname.split("/").pop() || "index.html")), PROVER = "../prover/v3.html" + Q;
addEventListener("keydown", e => {
  if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); location.href = at ? PAGES[at - 1] + Q : PROVER; }
  if ((e.key === "ArrowRight" || e.key === "PageDown") && at < PAGES.length - 1) { e.preventDefault(); location.href = PAGES[at + 1] + Q; }
});
