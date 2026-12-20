# Shifting Ground: Review 3 talk

Krishna Goyal, M.S. Computational Design Practices, Columbia GSAPP, Fall 2026.

In order: [map](web/hook_tour/map/index.html) (India, the Green Revolution belt, Punjab, Sangrur–Barnala, Pumped, Burnt, Underground; the wells flip into the section) → [soil section](web/section/smoke_page.html) → [collage timeline](web/collage/index.html) → [Feasibility Prover](web/prover/v3.html) (three pages; the talk ends on page 3) → the written pages, added 20 Dec: [brief and description](web/methods/project.html), [modes of computation](web/methods/index.html), [design methods](web/methods/design.html), [precedents](web/methods/precedents.html), [data](web/methods/data.html).
Keys: → and ← (or PageDown and PageUp, or a clicker) to move, forward and back through the whole talk. The tabs at the top left open any part directly.

Fallbacks, in the site but not linked from the talk:
- [web/prover/gap2.html](web/prover/gap2.html): the Prover's part 3 until 10 Dec (it links to [gap.html](web/prover/gap.html)).
- [web/prover/index.html](web/prover/index.html): the earlier Prover.

Live: https://kg3300.github.io/shifting-ground-talk/ (fallbacks: https://kg3300.github.io/shifting-ground-talk/web/prover/gap2.html and https://kg3300.github.io/shifting-ground-talk/web/prover/index.html).

## Offline
If the network fails, a copy of this site on the presenter's laptop runs without it. In a terminal, from the copy's folder:

    python -m http.server 8000 --bind 127.0.0.1

then open http://localhost:8000/ in the browser (the talk's first screen). `--bind 127.0.0.1` keeps it on this computer, so no firewall prompt.

Built from the coursework folder by `Review2_Prototype/kit/build_talk_site.py`; edit there, not here.

## Data and credits
- Satellite: Sentinel-2 cloudless, https://s2maps.eu by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2023), CC BY-NC-SA 4.0.
- Paddy share: Open-SARice-10 (Zenodo 18905953), CC BY 4.0.
- Groundwater: Central Ground Water Board, via INGRES and the India Data Portal.
- Burnt fields: Sentinel-2 burn scars, mapped by this project (20 m), checked blind (93.5%).
- Lines and places: Natural Earth; © OpenStreetMap contributors (ODbL 1.0); district outlines from geoBoundaries (ODbL 1.0).
- Type: Inter (The Inter Project Authors), SIL Open Font License 1.1, bundled from Fontsource (web/fonts/inter/LICENSE).
- Collage photographs: archive and press images, used for academic critique; sources listed in the collage notes. (To verify: rights.)
- Prover crop cut-outs (web/prover/rice.png, maize.png): sources to be added after the crit (Krishna, 10 Dec).
