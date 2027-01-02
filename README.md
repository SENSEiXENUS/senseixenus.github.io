# SENSEIXENUS blog (Hexo)

Source branch: `hexo` · deployed output branch: `main` (GitHub Pages legacy source, with `.nojekyll`).

## Write / import a Markdown post

Hexo converts Markdown → HTML automatically at build time. There is no separate
converter; you just put the `.md` file in `source/_posts/` (or import it with the helper).

### Option A — import an existing `.md`

```bash
npm run new -- /path/to/MyWriteup.md
# keep/choose the URL path, e.g.:
npm run new -- /path/to/file.md --route posts/ctf/HTB/MyBox.md --title "Lab: MyBox"
```

- Preserves `posts/...` route if the input path contains `posts/`
- Otherwise imports under `posts/Notes/<filename>.md`
- Adds front matter (`title`, `date`, `categories`, `tags`, `cover`, `permalink`, `layout`)
- Keeps the old URL shape: `source/_posts/ctf/HTB/MyBox.md` → `/posts/ctf/HTB/MyBox.html`

Options: `--route`, `--title`, `--date`, `--categories "Notes,Android"`, `--tags "a,b"`, `--permalink`.

### Option B — write a new post manually

Create `source/_posts/<area>/<Name>.md`:

```yaml
---
title: "My Post"
date: 2026-01-02T00:00:00Z
updated: 2026-01-02T00:00:00Z
categories:
  - "Notes"
tags:
  - "Android"
cover: /images/covers/notes.svg
permalink: posts/Notes/My_Post.html
layout: post
---

Markdown body…
```

## Build & preview

```bash
npm install          # first time only
npm run build        # clean + generate → public/ (HTML, CSS, JS, sitemap, search.json)
npm run server       # local preview at http://localhost:4000
npm run clean        # remove public/ and db.json
```

## Deploy

```bash
GH_TOKEN=github_pat_xxx npm run deploy
```

`tools/deploy.sh` builds the site, copies `public/` (+ `.nojekyll`) to `main`,
pushes it, and pushes the Hexo source to `hexo`.

Pages live at https://senseixenus.github.io/.
Old Jekyll site backup: branch `jekyll-backup`.
