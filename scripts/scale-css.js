'use strict';

// Rebuild the compiled theme stylesheet as if the browser were at 80% zoom:
// every px length (declarations AND @media breakpoints) is multiplied by 0.8.
// Since browser zoom 80% makes the CSS viewport 1.25x wider physically, scaling
// breakpoints by 0.8 too makes them trigger at the same physical viewport.
// vw / vh / % / unitless values stay untouched.

function fmt(n) {
  return String(Math.round(n * 10000) / 10000);
}

function transformCss(css) {
  return css.replace(/(-?\d*\.?\d+)px\b/g, (m, num) => fmt(parseFloat(num) * 0.8) + 'px');
}

hexo.extend.filter.register('after_render:css', function (str, data) {
  const p = (data && data.path) || '';
  if (!/arknights\.styl$/.test(p)) return str;
  return transformCss(str);
});
