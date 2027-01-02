#!/usr/bin/env node
// Import a plain Markdown file into the Hexo source tree with the right
// front matter, categories, tags, cover and permalink so old URL paths keep working.
//
// Writeup-only by default: only paths under posts/ctf/ are accepted so private
// notes can never be published accidentally. Use --allow-notes only if you
// explicitly intend to publish a non-writeup page.
//
// Usage:
//   node tools/import-md.mjs <file.md> --route posts/ctf/HTB/MyBox.md [--title "Lab: MyBox"]
//                             [--date 2026-01-02] [--tags "a,b"] [--allow-notes]
//

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const POSTS_DIR = path.join(ROOT, 'source', '_posts');

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const val = argv[i + 1];
      args[key] = val && !val.startsWith('--') ? (i++, val) : true;
    } else {
      args._.push(a);
    }
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));
if (!args._[0]) {
  console.error('Usage: node tools/import-md.mjs <file.md> [--route posts/.../File.md] [--title "..."]');
  process.exit(1);
}

const input = path.resolve(args._[0]);
if (!fs.existsSync(input)) {
  console.error(`File not found: ${input}`);
  process.exit(1);
}

let raw = fs.readFileSync(input, 'utf-8').replace(/\r\n/g, '\n');

// Split off any existing front matter (Jekyll/Hexo style).
let oldFm = {};
let body = raw;
const fmMatch = raw.match(/^---\n([\s\S]*?)\n---\n?/);
if (fmMatch) {
  for (const line of fmMatch[1].split('\n')) {
    const m = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (m) oldFm[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  body = raw.slice(fmMatch[0].length);
}
body = body.replace(/^\n+/, '');

function cleanTitle(s) {
  return s
    .replace(/^#+\s*/, '')
    .replace(/[*_`~]+/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^[-:\s]+|[-:\s]+$/g, '');
}

let title = args.title || oldFm.title || '';
if (!title) {
  for (const line of body.split('\n')) {
    const m = line.match(/^#{1,6}\s+\S/);
    if (m) {
      const t = cleanTitle(line);
      if (t && !/^[- ]*$/.test(t)) { title = t; break; }
    }
  }
}
if (!title) {
  title = path.basename(input, path.extname(input)).replace(/[-_]+/g, ' ');
}

// Route inside source/_posts, e.g. posts/ctf/HTB/Foo.md
let route = args.route || oldFm.route || '';
if (!route) {
  const norm = input.replace(/\\/g, '/');
  const idx = norm.lastIndexOf('/posts/');
  if (idx !== -1) route = norm.slice(idx + 1);
  else if (input.startsWith(path.join(ROOT, 'source', 'posts'))) {
    route = 'posts/' + path.relative(path.join(ROOT, 'source', 'posts'), input).replace(/\\/g, '/');
  } else {
    route = '';
  }
}
if (!route) {
  console.error('Refusing to import: specify the writeup route explicitly.');
  console.error('Example: npm run new -- file.md --route posts/ctf/HTB/MyBox.md --title "Lab: MyBox"');
  process.exit(1);
}
if (!route.startsWith('posts/')) route = 'posts/' + route;
if (!route.endsWith('.md')) route += '.md';
route = route.replace(/[/\\]+/g, '/').replace(/^posts\/+/, 'posts/');

// Guard: publish writeups only. Never silently add notes/CVEs/etc.
if (!route.startsWith('posts/ctf/') && !args['allow-notes']) {
  console.error('Refusing to import: only CTF writeups (posts/ctf/...) are allowed by default.');
  console.error('Pass --route posts/ctf/<Platform>/<Name>.md, or --allow-notes if you really mean to publish a note.');
  process.exit(1);
}

const relFromPosts = route.replace(/^posts\//, '');
const parts = relFromPosts.split('/');
const top = parts[0];
const subdirs = parts.slice(1, -1);
const leaf = path.basename(parts[parts.length - 1], '.md');

// Date: CLI > front matter > git last commit (if available) > file mtime
function gitDate() {
  try {
    const out = execFileSync('git', ['-C', ROOT, 'log', '-1', '--format=%cI', '--', path.relative(ROOT, input)], { encoding: 'utf-8' }).trim();
    return out || null;
  } catch { return null; }
}
const dateStr = args.date || oldFm.date || gitDate() || fs.statSync(input).mtime.toISOString();

// Categories / tags / cover derived from the path (same rules as the migration).
let categories = [];
let tags = [];
let cover = 'default';
if (top === 'ctf') {
  categories = ['CTF', ...(subdirs.length ? [subdirs[0]] : [])];
  const low = (subdirs[0] || '').toLowerCase();
  cover = ['htb', 'thm', 'pg', 'vulnhub'].includes(low) ? low : 'ctf';
  tags = [...subdirs];
  if (!['writeup', 'index'].includes(leaf.toLowerCase())) tags.push(leaf);
  tags.push('Writeup');
} else if (top === 'Notes') {
  categories = ['Notes', ...(subdirs.length ? [subdirs[0]] : [])];
  cover = 'notes';
  tags = [...subdirs];
  if (!['note', 'notes', 'index'].includes(leaf.toLowerCase())) tags.push(leaf);
} else if (top === 'CVES') {
  categories = ['CVEs']; cover = 'cves';
  tags = ['CVE', 'Vulnerability Research', ...subdirs];
} else if (top === 'Windows') {
  categories = ['Windows']; cover = 'windows';
  tags = ['Windows', ...subdirs];
  if (!['index', 'note'].includes(leaf.toLowerCase())) tags.push(leaf);
} else if (top === 'Rust') {
  categories = ['Rust']; cover = 'rust';
  tags = ['Rust', ...subdirs];
} else {
  categories = [top]; tags = [...subdirs];
  if (!['index', 'readme'].includes(leaf.toLowerCase())) tags.push(leaf);
}
if (args.categories) categories = args.categories.split(',').map(s => s.trim()).filter(Boolean);
if (args.tags) tags = args.tags.split(',').map(s => s.trim()).filter(Boolean);
tags = [...new Set(tags.filter(Boolean))];

const permalink = args.permalink || oldFm.permalink || `${route.replace(/\.md$/, '.html')}`;

function q(s) { return '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"'; }
const fm = ['---', `title: ${q(title)}`, `date: ${dateStr}`, `updated: ${dateStr}`];
if (categories.length) {
  fm.push('categories:');
  for (const c of categories) fm.push(`  - ${q(c)}`);
}
if (tags.length) {
  fm.push('tags:');
  for (const t of tags) fm.push(`  - ${q(t)}`);
}
fm.push(`cover: /images/covers/${cover}${['htb','thm','pg','vulnhub'].includes(cover) ? '.png' : '.svg'}`);
fm.push(`permalink: ${permalink}`);
fm.push('layout: post');
fm.push('---', '', body.replace(/\n+$/, '') + '\n');

const dest = path.join(POSTS_DIR, relFromPosts);
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.writeFileSync(dest, fm.join('\n'), 'utf-8');

console.log(`Imported: ${path.relative(ROOT, dest)}`);
console.log(`Title:    ${title}`);
console.log(`Date:     ${dateStr}`);
console.log(`URL path: /${permalink}`);
console.log('\nNow run: npm run build   (HTML is written to public/)');
