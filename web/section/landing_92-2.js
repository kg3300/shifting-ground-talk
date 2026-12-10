// WHERE THE MAP'S FLIP LANDS (10 Dec 2026): the ground line and the 15 well heads exactly as Krishna drew them in Figma frame 92:2
// ("EXACT BOARD + PADDY", file KJYIdATJ25L9HI84gAYZGR), read from the nodes on 10 Dec. Frame px (1920 x 1080).
// Both the flip (hook_tour/map/flip_canvas.js) and the section page (smoke_page.html) read this one file, so the line and the heads the
// flip leaves on screen are the same pixels as the frame that fades in under them: nothing moves or changes size at the hand-off.
//   line : node 92:160, x 124-1683, y 332.1, stroke 3 (centre)
//   heads: nodes 92:199-92:213, centre y 331.6; each is drawn w x 11 with a 2 px OUTSIDE stroke, so as a centre-stroked ellipse:
//          rx = w / 2 + 1, ry = 11 / 2 + 1 = 6.5, stroke 2. Listed west to east as [centre x, rx].
// If Krishna moves the line or a head in 92:2, re-read the nodes and update these numbers (and re-export base@2x.png).
window.LANDING_92_2 = {
  line: { x0: 124, x1: 1683, y: 332.1, w: 3 },
  cy: 331.6, ry: 6.5, stroke: 2,
  heads: [[341, 7], [541.5, 6.5], [613.5, 6.5], [684.5, 6.5], [783.5, 6.5], [854.5, 6.5], [925.5, 7.5], [996.5, 6.5],
          [1067, 7], [1137.5, 6.5], [1209, 7], [1280, 7], [1351, 7], [1423, 7], [1494, 6]],
  svg(rest = "") {          // the line and heads as SVG, in frame px
    const L = this.line;
    return `<line id="gl" x1="${L.x0}" x2="${L.x1}" y1="${L.y}" y2="${L.y}" stroke="#000" stroke-width="${L.w}"/>` +
      `<g id="heads"${rest}>` + this.heads.map(([x, rx]) =>
        `<ellipse cx="${x}" cy="${this.cy}" rx="${rx}" ry="${this.ry}" fill="#fff" stroke="#000" stroke-width="${this.stroke}"/>`).join("") + `</g>`;
  }
};
