// Draws the site map in the header: a home page in the middle, the pages it
// links to around it, and the pages those link to on the outside.
// Each number is how many outer pages one inner page links to.
const branches = [4, 2, 5, 3, 1, 4, 3, 5, 2];
const dead = new Set([2, 9, 17, 24]); // outer pages whose link is broken

const center = 300;
const total = branches.reduce((a, b) => a + b, 0) + branches.length;
const point = (slot, radius) => {
  const angle = (slot / total) * 2 * Math.PI;
  return [center + radius * Math.cos(angle), center + radius * Math.sin(angle)];
};

const lines = [];
const dots = [];
const link = ([x1, y1], [x2, y2], cls = "") =>
  lines.push(`<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`);
const page = ([x, y], r, cls = "") =>
  dots.push(`<circle class="${cls}" cx="${x}" cy="${y}" r="${r}"/>`);

let slot = 0;
let outer = 0;
branches.forEach((count, i) => {
  const inner = point(slot + (count - 1) / 2, i % 2 ? 125 : 155);
  link([center, center], inner);
  page(inner, 9 + count);
  for (let n = 0; n < count; n++, slot++, outer++) {
    const cls = dead.has(outer) ? "dead" : "";
    const position = point(slot, outer % 2 ? 235 : 280);
    link(inner, position, cls);
    page(position, cls ? 10 : 7, cls);
  }
  slot++; // gap between branches
});
page([center, center], 26);

document.querySelector("#map").innerHTML = lines.join("") + dots.join("");
