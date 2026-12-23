import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { marked } from "marked";

const site = "https://alextes.me";
const name = "Alex";
const fullName = "Alexander Tesfamichael";
const drafts = process.argv.includes("--drafts");
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const day = (d) => new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

const links = [
  ["GitHub", "https://github.com/alextes"],
  ["X", "https://x.com/alextes"],
  ["LinkedIn", "https://www.linkedin.com/in/alextes/"],
  ["Telegram", "https://t.me/smilingalex"],
];
const projects = [
  ["growing up", "/growing-up/", "the physics of family life, in orbits"],
  ["braid", "https://github.com/alextes/braid", "issue tracker for agents, inside your repo"],
  ["ava", "https://github.com/alextes/ava", "personal AI assistant, over Telegram"],
  ["sim", "https://github.com/alextes/sim", "simulated 4X universe"],
  ["interference", "https://github.com/alextes/interference", "overlapping waves, like the ones here"],
];

// Castor Ridens, a webring of friends. The id must match the one in the ring's member list.
const ring = "https://www.edwinwenink.xyz/castor-ridens/";
const ringId = "alex";
const webring = `<span class="ring"><a href="${ring}${ringId}/previous" title="Previous in Castor Ridens" aria-label="Previous site in the Castor Ridens webring">←</a><a href="${ring}" title="Castor Ridens webring"><img src="${ring}logo.svg" alt="Castor Ridens" width="32" height="20"></a><a href="${ring}${ringId}/next" title="Next in Castor Ridens" aria-label="Next site in the Castor Ridens webring">→</a></span>`;

const posts = [];
for (const file of (await readdir("posts")).filter((f) => f.endsWith(".md"))) {
  const m = (await readFile(`posts/${file}`, "utf8")).match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`posts/${file}: no front matter`);
  const meta = Object.fromEntries(m[1].split("\n").map((l) => [l.slice(0, l.indexOf(":")).trim(), l.slice(l.indexOf(":") + 1).trim()]));
  for (const k of ["title", "date", "summary"]) if (!meta[k]) throw new Error(`posts/${file}: missing ${k}`);
  if (meta.draft === "true" && !drafts) continue;
  posts.push({ ...meta, slug: file.slice(0, -3), html: marked.parse(m[2]) });
}
posts.sort((a, b) => b.date.localeCompare(a.date));

const page = ({ title, description, path, body, script = "", extra = "" }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${site}${path}">
<link rel="canonical" href="${site}${path}">
<link rel="icon" href="/favicon.ico">
<link rel="alternate" type="application/rss+xml" title="${name}" href="/feed.xml">
<link rel="preload" href="/fonts/archivo-black.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/site.css">
</head>
<body>
${body}
<footer class="pad">${[...links, ...(posts.length ? [["RSS", "/feed.xml"]] : [])].map(([t, h]) => `<a href="${h}">${t}</a>`).join("")}${webring}<span class="full">${fullName}</span>${extra}</footer>
${script}</body>
</html>
`;
const list = (items) => `<ul class="list${items[0][3] ? " posts" : ""}">${items.map(([t, h, d, w]) => `<li><a href="${h}">${esc(t)}</a><p>${w ? `<span class="when">${w}.</span> ` : ""}${esc(d)}</p></li>`).join("")}</ul>`;
const top = `<nav class="top pad"><a href="/">${name}</a></nav>`;

const out = {
  "index.html": page({
    title: name, path: "/",
    description: `The personal site of ${fullName}: writing and projects.`,
    script: `<script src="/waves.js"></script>\n`,
    extra: `<button type="button" hidden aria-label="Change the number of waves"></button>`,
    body: `<canvas aria-hidden="true"></canvas>
<main class="home pad">
<h1>${name}</h1>
${posts.length ? `<section><h2>writing</h2>${list(posts.map((p) => [p.title, `/${p.slug}/`, p.summary, day(p.date)]))}</section>\n` : ""}<section><h2>projects</h2>${list(projects)}</section>
</main>`,
  }),
  "404.html": page({ title: "Page not found", path: "/404", description: "Page not found.", body: `${top}<main><article class="pad"><h1>Nothing here</h1><p>This page doesn't exist, or it moved. <a href="/">Back to the homepage</a>.</p></article></main>` }),
  "feed.xml": `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0"><channel><title>${name}</title><link>${site}/</link><description>Writing by ${name}</description>${posts.map((p) => `
<item><title>${esc(p.title)}</title><link>${site}/${p.slug}/</link><guid>${site}/${p.slug}/</guid><pubDate>${new Date(p.date + "T12:00:00Z").toUTCString()}</pubDate><description>${esc(p.html)}</description></item>`).join("")}
</channel></rss>
`,
};
for (const p of posts) out[`${p.slug}/index.html`] = page({
  title: p.title, description: p.summary, path: `/${p.slug}/`,
  body: `${top}<main><article class="pad"><h1>${esc(p.title)}</h1><p class="when">${day(p.date)}${p.draft === "true" ? ", draft" : ""}</p>${p.html}</article></main>`,
});

await rm("dist", { recursive: true, force: true });
await mkdir("dist/fonts", { recursive: true });
for (const [path, text] of Object.entries(out)) {
  await mkdir(dirname(`dist/${path}`), { recursive: true });
  await writeFile(`dist/${path}`, text);
}
// Standalone pages: complete HTML files, the file name is the URL.
const pages = (await readdir("pages")).filter((f) => f.endsWith(".html"));
for (const f of pages) {
  const dir = `dist/${f.slice(0, -5)}`;
  await mkdir(dir, { recursive: true });
  await cp(`pages/${f}`, `${dir}/index.html`);
}
for (const f of ["site.css", "waves.js", "_headers"]) await cp(`src/${f}`, `dist/${f}`);
await cp("src/fonts", "dist/fonts", { recursive: true });
await cp("favicon.ico", "dist/favicon.ico");
console.log(`built ${Object.keys(out).length + pages.length} files, ${posts.length} post(s)${drafts ? ", drafts included" : ""}`);
