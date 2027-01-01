'use strict';

// Some notes ship raw tool output (e.g. GraphQL introspection JSON with literal
// newlines) that is not strict JSON. Copy .json assets verbatim instead of
// parsing/stringifying them.
hexo.extend.renderer.register('json', 'json', function (data) {
  return data.text;
}, true);
