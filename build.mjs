import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { marked } from "marked";

const site = "https://alextes.me";
const name = "Alexander Tesfamichael";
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
  ["braid", "https://github.com/alextes/braid", "An issue tracker that lives in your repo, made for working with several agents at once."],
  ["ava", "https://github.com/alextes/ava", "A personal AI assistant that lives on your machine and talks to you over Telegram."],
  ["sim", "https://github.com/alextes/sim", "A simulated 4X universe, in Rust."],
  ["interference", "https://github.com/alextes/interference", "Mandala-like drawings from overlapping waves. The one above is made the same way."],
];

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

const page = ({ title, description, path, body, script = "" }) => `<!doctype html>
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
<link rel="preload" href="/fonts/familjen.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/site.css">
</head>
<body>
${body}
<footer class="pad">${[...links, ...(posts.length ? [["RSS", "/feed.xml"]] : [])].map(([t, h]) => `<a href="${h}">${t}</a>`).join("")}</footer>
${script}</body>
</html>
`;
const list = (items) => `<ul class="list">${items.map(([t, h, d, w]) => `<li><a href="${h}">${esc(t)}</a><p>${w ? `<span class="when">${w}.</span> ` : ""}${esc(d)}</p></li>`).join("")}</ul>`;
const top = `<nav class="top pad"><a href="/">${name}</a></nav>`;

const out = {
  "index.html": page({
    title: name, path: "/",
    description: `The personal site of ${name}: writing, and small tools.`,
    script: `<script src="/waves.js"></script>\n`,
    body: `<header class="hero pad"><canvas aria-hidden="true"></canvas><button type="button" hidden aria-label="Change the number of waves"></button><h1>${name}</h1></header>
<main class="home pad">
<section class="about"><p>I usually go by Alex. I make small tools, mostly in Rust, and increasingly together with AI.</p><p>The easiest way to reach me is <a href="https://t.me/smilingalex">Telegram</a>.</p></section>
${posts.length ? `<section><h2>Writing</h2>${list(posts.map((p) => [p.title, `/${p.slug}/`, p.summary, day(p.date)]))}</section>\n` : ""}<section${posts.length ? ' class="wide"' : ""}><h2>Things I've made</h2>${list(projects)}</section>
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
for (const f of ["site.css", "waves.js", "_headers"]) await cp(`src/${f}`, `dist/${f}`);
await cp("src/fonts", "dist/fonts", { recursive: true });
await cp("favicon.ico", "dist/favicon.ico");
console.log(`built ${Object.keys(out).length} files, ${posts.length} post(s)${drafts ? ", drafts included" : ""}`);
