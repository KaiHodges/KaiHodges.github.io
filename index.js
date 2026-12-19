// Draws crawl.json in the header: a real crawl of the demo site in
// github.com/KaiHodges/dead-links-webscraper, made with the --json flag.
// The start page is in the middle and each ring is one click further away.
// Curved lines are links to pages that were already found.
const size = 600;
const center = size / 2;

const isDead = (status) => !(Number(status) < 400); // also true for error messages

function add(parent, name, attributes) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  parent.append(element);
  return element;
}

function draw(links, svg) {
  const start = links[0].from; // the list is sorted, so the start page is first
  const pages = new Map([[start, { depth: 0, children: [] }]]);
  const treeLinks = new Set();

  // Breadth first, so every page ends up under the page closest to the start.
  for (const [url, page] of pages) {
    for (const link of links) {
      if (link.from !== url || pages.has(link.to)) continue;
      pages.set(link.to, { depth: page.depth + 1, children: [], dead: isDead(link.status) });
      page.children.push(link.to);
      treeLinks.add(link);
    }
  }

  // Give each outermost page its own slot on the circle, with a gap after each
  // group, and centre every other page on its children.
  let slots = 0;
  const assignSlot = (url) => {
    const page = pages.get(url);
    if (!page.children.length) {
      page.slot = slots++;
      return;
    }
    page.children.forEach(assignSlot);
    const first = pages.get(page.children[0]).slot;
    const last = pages.get(page.children.at(-1)).slot;
    page.slot = (first + last) / 2;
    if (page.depth > 0) slots++;
  };
  assignSlot(start);

  const maxDepth = Math.max(...[...pages.values()].map((page) => page.depth));
  for (const page of pages.values()) {
    const stagger = page.children.length || page.slot % 2 ? 0 : 35;
    const radius = page.depth ? (page.depth / maxDepth) * 280 - stagger : 0;
    const angle = (page.slot / slots) * 2 * Math.PI;
    page.x = center + radius * Math.cos(angle);
    page.y = center + radius * Math.sin(angle);
  }

  for (const link of links) {
    const a = pages.get(link.from);
    const b = pages.get(link.to);
    // Bend the extra links towards the middle so they don't cover the others.
    const bend = treeLinks.has(link) ? 1 : 0.7;
    const x = center + ((a.x + b.x) / 2 - center) * bend;
    const y = center + ((a.y + b.y) / 2 - center) * bend;
    add(svg, "path", {
      d: `M${a.x} ${a.y}Q${x} ${y} ${b.x} ${b.y}`,
      class: b.dead ? "dead" : "",
    });
  }

  for (const [url, page] of pages) {
    const radius = page === pages.get(start) ? 26 : page.dead ? 10 : 7 + page.children.length;
    const circle = add(svg, "circle", {
      cx: page.x,
      cy: page.y,
      r: radius,
      class: page.dead ? "dead" : "",
    });
    const { pathname } = new URL(url);
    add(circle, "title", {}).textContent = page.dead ? `${pathname} (dead link)` : pathname;
  }
}

const svg = document.querySelector("#map");
fetch("crawl.json")
  .then((response) => {
    if (!response.ok) throw new Error(`crawl.json: ${response.status}`);
    return response.json();
  })
  .then((links) => draw(links, svg))
  .catch((error) => {
    console.error(error);
    svg.closest("figure").hidden = true;
  });
