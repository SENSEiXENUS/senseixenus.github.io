'use strict';

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function pageUrl(page) {
  let u = '/' + String(page.path || '');
  u = u.replace(/\/index\.html$/, '/').replace(/\/+/g, '/');
  if (u === '/index.html') u = '/';
  return u;
}

function card(page) {
  const parts = pageUrl(page).split('/');
  const cat = parts[3] || '';
  let slug = (parts[parts.length - 1] || '')
    .replace('.html', '')
    .replace(/-/g, ' ')
    .replace(/_/g, ' ');
  if (slug === 'writeup' || slug === 'index') {
    const parent = parts.slice(0, -1);
    slug = (parent[parent.length - 1] || '')
      .replace(/-/g, ' ')
      .replace(/_/g, ' ');
  }
  return '<a class="mw-card" href="' + escapeHtml(pageUrl(page)) + '" title="' + escapeHtml(slug) + '">\n' +
    '  <span class="mw-tag">' + escapeHtml(cat) + '</span>\n' +
    '  <span class="mw-title">' + escapeHtml(slug) + '</span>\n' +
    '  <span class="mw-arrow" aria-hidden="true">&rarr;</span>\n' +
    '</a>\n';
}

hexo.extend.helper.register('more_writeups', function (current) {
  const pages = this.site.pages.toArray();
  const currentUrl = pageUrl(current);
  const parts = currentUrl.split('/');
  const ctfCat = parts[3] || '';
  const broad = ['THM', 'HTB', 'PG', 'vulnhub'].indexOf(ctfCat) === -1;
  const labels = { THM: 'TryHackMe', HTB: 'Hack The Box', PG: 'Proving Grounds', vulnhub: 'VulnHub' };
  const anchors = { THM: 'tryhackme', HTB: 'hack-the-box', PG: 'proving-grounds', vulnhub: 'vulnhub' };
  const label = labels[ctfCat] || 'CTF Competitions';
  const anchor = anchors[ctfCat] || 'ctf-competitions';

  const ctf = pages
    .filter(function (p) { return pageUrl(p).indexOf('/posts/ctf/') !== -1; })
    .sort(function (a, b) {
      const ua = pageUrl(a), ub = pageUrl(b);
      return ua < ub ? -1 : (ua > ub ? 1 : 0);
    })
    .filter(function (p) {
      if (broad) return true;
      return (pageUrl(p).split('/')[3] || '') === ctfCat;
    });

  let out = '';
  let seen = false;
  let shown = 0;

  ctf.forEach(function (p) {
    const u = pageUrl(p);
    if (u === currentUrl) {
      seen = true;
    } else if (seen && shown < 6) {
      out += card(p);
      shown++;
    }
  });

  if (shown < 6) {
    ctf.forEach(function (p) {
      const u = pageUrl(p);
      if (u !== currentUrl && shown < 6) {
        out += card(p);
        shown++;
      }
    });
  }

  const empty = shown === 0
    ? '<p class="mw-empty">No related writeups yet &mdash; <a href="/#' + anchor + '">browse the full archive</a>.</p>'
    : '';

  return '<section class="more-writeups" aria-labelledby="more-writeups-title">\n' +
    '  <div class="mw-head">\n' +
    '    <h2 id="more-writeups-title">More Writeups</h2>\n' +
    '    <a class="mw-all" href="/#' + anchor + '">All ' + escapeHtml(label) + ' &rarr;</a>\n' +
    '  </div>\n' +
    '  <div class="mw-grid">\n' + out + '  </div>\n' +
    '  ' + empty + '\n' +
    '</section>';
});
