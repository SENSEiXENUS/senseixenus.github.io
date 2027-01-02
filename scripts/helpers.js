'use strict';

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function postUrl(post) {
  let u = '/' + String(post.path || '');
  u = u.replace(/\/index\.html$/, '/').replace(/\/+/g, '/');
  if (u === '/index.html') u = '/';
  return u;
}

const PLATFORMS = [
  { key: 'THM', label: 'TryHackMe', anchor: 'tryhackme' },
  { key: 'HTB', label: 'Hack The Box', anchor: 'hack-the-box' },
  { key: 'PG', label: 'Proving Grounds', anchor: 'proving-grounds' },
  { key: 'vulnhub', label: 'VulnHub', anchor: 'vulnhub' },
  { key: 'OTHER', label: 'CTF Competitions', anchor: 'ctf-competitions' }
];

function platformOf(post) {
  const parts = postUrl(post).split('/');
  const cat = parts[3] || '';
  const known = PLATFORMS.some(p => p.key === cat);
  if (!known) return 'OTHER';
  return cat;
}

function platformInfo(key) {
  const found = PLATFORMS.find(p => p.key === key);
  if (found) return found;
  return PLATFORMS[0];
}

function ctfPosts(ctx) {
  return ctx.site.posts
    .filter(post => postUrl(post).indexOf('/posts/ctf/') === 0)
    .sort((a, b) => b.date - a.date);
}

function card(ctx, post, showPlatform) {
  const url = postUrl(post);
  const platform = platformInfo(platformOf(post));
  const cover = ctx.url_for(post.cover || '/images/covers/ctf.svg');
  const dateStr = ctx.date(post.date, 'YYYY-MM-DD');
  const tags = (post.tags || []).toArray().slice(0, 3)
    .map(t => '<span class="cw-tag">' + escapeHtml(t.name) + '</span>').join('');
  return '<a class="cw-card" href="' + escapeHtml(ctx.url_for(url)) + '">\n' +
    '  <div class="cw-cover"><img src="' + escapeHtml(cover) + '" alt="" loading="lazy"></div>\n' +
    '  <div class="cw-body">\n' +
    '    <div class="cw-meta">' +
    (showPlatform ? '<span class="cw-platform">' + escapeHtml(platform.label) + '</span>' : '') +
    '<time>' + escapeHtml(dateStr) + '</time></div>\n' +
    '    <h3 class="cw-title">' + escapeHtml(post.title || 'Untitled') + '</h3>\n' +
    '    <div class="cw-tags">' + tags + '</div>\n' +
    '  </div>\n' +
    '</a>\n';
}

hexo.extend.helper.register('ctf_recent', function (limit) {
  const posts = ctfPosts(this).slice(0, Number(limit) || 8);
  if (!posts.length) return '<p class="cw-empty">No CTF writeups yet.</p>';
  return '<div class="cw-grid">\n' + posts.map(p => card(this, p, true)).join('') + '</div>\n';
});

hexo.extend.helper.register('ctf_sections', function () {
  const posts = ctfPosts(this);
  if (!posts.length) return '<p class="cw-empty">No CTF writeups yet.</p>';
  let html = '';
  for (const platform of PLATFORMS) {
    const list = posts.filter(p => platformOf(p) === platform.key);
    if (!list.length) continue;
    html += '<section class="cw-section" id="' + escapeHtml(platform.anchor) + '">\n' +
      '  <div class="cw-section-head">\n' +
      '    <h2>' + escapeHtml(platform.label) + '</h2>\n' +
      '    <span class="cw-count">' + list.length + ' writeup' + (list.length === 1 ? '' : 's') + '</span>\n' +
      '  </div>\n' +
      '  <div class="cw-grid">\n' +
      list.map(p => card(this, p, false)).join('') +
      '  </div>\n' +
      '</section>\n';
  }
  return html;
});

hexo.extend.helper.register('ctf_nav', function () {
  return PLATFORMS.map(p => {
    const list = ctfPosts(this).filter(post => platformOf(post) === p.key);
    return { label: p.label, anchor: p.anchor, count: list.length };
  });
});


function notesPosts(ctx) {
  return ctx.site.posts
    .filter(function (post) {
      const u = postUrl(post);
      return u.indexOf('/posts/Notes/') === 0 || u.indexOf('/posts/Windows/') === 0 || u.indexOf('/posts/Rust/') === 0;
    })
    .sort(function (a, b) { return b.date - a.date; });
}

function researchPosts(ctx) {
  return ctx.site.posts
    .filter(function (post) {
      const u = postUrl(post);
      return u.indexOf('/posts/CVES/') === 0;
    })
    .sort(function (a, b) { return b.date - a.date; });
}

function groups(ctx) {
  return [
    {
      key: 'ctf',
      title: 'CTF Writeups',
      desc: 'Hack The Box, TryHackMe, Proving Grounds, VulnHub and CTF competition writeups.',
      href: '/posts/ctf/',
      count: ctfPosts(ctx).length,
      icon: '🎯',
      accent: 'cyan'
    },
    {
      key: 'notes',
      title: 'Notes',
      desc: 'Field notes on Android, cloud, Active Directory, web exploitation, assembly and tooling.',
      href: '/notes/',
      count: notesPosts(ctx).length,
      icon: '🗒️',
      accent: 'blue'
    },
    {
      key: 'research',
      title: 'Security Research',
      desc: 'CVE analysis, vulnerability research and responsible disclosures.',
      href: '/research/',
      count: researchPosts(ctx).length,
      icon: '🔬',
      accent: 'violet'
    }
  ];
}

hexo.extend.helper.register('home_groups', function () {
  const ctx = this;
  return groups(ctx).map(function (g) {
    return '<a class="group-card group-' + g.accent + '" href="' + escapeHtml(ctx.url_for(g.href)) + '">\n' +
      '  <div class="group-top">\n' +
      '    <span class="group-icon" aria-hidden="true">' + g.icon + '</span>\n' +
      '    <span class="group-count">' + g.count + '</span>\n' +
      '  </div>\n' +
      '  <h3 class="group-title">' + escapeHtml(g.title) + '</h3>\n' +
      '  <p class="group-desc">' + escapeHtml(g.desc) + '</p>\n' +
      '  <span class="group-more">Browse ' + escapeHtml(g.title) + ' &rarr;</span>\n' +
      '</a>\n';
  }).join('');
});

hexo.extend.helper.register('group_list', function (kind) {
  const ctx = this;
  let posts;
  let title = '';
  if (kind === 'notes') { posts = notesPosts(ctx); title = 'Notes'; }
  else if (kind === 'research') { posts = researchPosts(ctx); title = 'Security Research'; }
  else { posts = ctfPosts(ctx); title = 'CTF Writeups'; }
  if (!posts.length) return '<p class="cw-empty">Nothing here yet.</p>';
  return '<div class="cw-grid cw-grid-wide">\n' + posts.map(function (p) {
    return card(ctx, p, false);
  }).join('') + '</div>\n';
});

hexo.extend.helper.register('group_count', function (kind) {
  if (kind === 'notes') return notesPosts(this).length;
  if (kind === 'research') return researchPosts(this).length;
  return ctfPosts(this).length;
});
