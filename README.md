# alextes.me

My personal site: plain static files, built with one small script.

- `src/`: stylesheet, fonts and the wave drawing
- `posts/`: one Markdown file per post, the file name is the URL
- `pages/`: standalone HTML pages with their own styles and script, the file name is the URL
- `build.mjs`: page templates, links and the project list

A post starts with:

```
---
title: The title
date: 2026-12-22
summary: One line for the list and the feed.
draft: true
---
```

Drafts are left out of `npm run build` and `npm run deploy`. Remove `draft: true`
to publish. This repo is public, so a committed draft can be read on GitHub.

```sh
npm install
npm run preview   # drafts included, http://localhost:4173
npm run deploy    # needs `npx wrangler login` once
```

`www/` is a separate Worker that redirects www.alextes.me here. It only needs
deploying when it changes: `npx wrangler deploy -c www/wrangler.jsonc`.

The homepage drawing comes from [interference](https://github.com/alextes/interference):
plane waves from evenly spaced directions, added together.
