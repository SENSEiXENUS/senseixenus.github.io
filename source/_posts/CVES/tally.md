---
title: "Path Traversal in Tally's Static Generation Leading to Arbitrary File Read"
date: 2026-10-17T08:50:51Z
updated: 2026-10-17T08:50:51Z
categories:
  - "CVEs"
tags:
  - "CVE"
  - "Vulnerability Research"
  - "Tally"
  - "Path Traversal"
  - "Arbitrary File Read"
cover: /images/covers/vendor-tally.png
permalink: posts/CVES/tally.html
layout: post
---

<div class="vendor-banner">
  <img src="/images/vendors/tally.png" alt="Tally (jerrybarry) logo" />
  <div>
    <div class="vendor-name">Vendor: <a href="https://github.com/jerrybarry">Tally (jerrybarry)</a></div>
    <div class="vendor-product">Product: <a href="https://github.com/jerrybarry/tally">Tally</a></div>
  </div>
</div>

- Advisory: [GHSA-x3jp-2cwp-7q9m](https://github.com/jerrybarry/tally/security/advisories/GHSA-x3jp-2cwp-7q9m)
- Product: [jerrybarry/tally](https://github.com/jerrybarry/tally)
- Severity: **Low**
- Published: 2026-10-17
- Affected package: `Tally` (electron) `<2.0.1`
- Patched version: not published

---

### Summary

Tally's static generator doesn't filter files for dangerous characters like "." and "/" allowing an attacker to move up a directory and read files in other directories leading to unauthenticated file read.

### Details

- Affected code in `/src/backend/server.js`-:

```js
// Line 116 -127
// Static File Serving
  let filePath = path.join(RENDERER_DIR, urlPath === "/" ? "index.html" : urlPath);
  if (!fs.existsSync(filePath)) {
    filePath = path.join(ROOT_DIR, urlPath);
  }

  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": contentType });
    return res.end(fs.readFileSync(filePath));
  }
```

- In the code snippet above, the code picks the url's path and directly merges it with the renderer's current working directory with `path.join` without filtering the characters for `.` and `\` allowing an attacker to move up directories and target sensitive files.


### Proof of concept

- Exploiting it-:

<img width="901" height="644" alt="2026-10-16_21-25" src="https://github.com/user-attachments/assets/269a1e9b-a40f-4dc5-bfff-6aa5f42b7bf6" />

### Impact

- This vulnerability allows an attacker to read sensitive files on the host's server possibly leading to other vulnerabilities
