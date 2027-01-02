---
title: "Dokploy Authenticated Command Injection in Dockerfile Builder (CVE-2026-72885)"
date: 2026-07-21T23:26:18Z
updated: 2026-07-21T23:26:18Z
categories:
  - "CVEs"
tags:
  - "CVE"
  - "Vulnerability Research"
  - "Dokploy"
  - "Command Injection"
  - "CWE-78"
cover: /images/covers/vendor-dokploy.png
permalink: posts/CVES/dokploy.html
layout: post
---

<div class="vendor-banner">
  <img src="/images/vendors/dokploy.png" alt="Dokploy logo" />
  <div>
    <div class="vendor-name">Vendor: <a href="https://github.com/Dokploy">Dokploy</a></div>
    <div class="vendor-product">Product: <a href="https://github.com/Dokploy/dokploy">Dokploy</a></div>
  </div>
</div>

- Advisory: [GHSA-qjrc-g63x-qhp9](https://github.com/Dokploy/dokploy/security/advisories/GHSA-qjrc-g63x-qhp9)
- CVE: [CVE-2026-72885](https://nvd.nist.gov/vuln/detail/CVE-2026-72885)
- Product: [Dokploy/dokploy](https://github.com/Dokploy/dokploy)
- Severity: **Low**
- Published: 2026-07-21
- Affected package: `Dokploy` (npm) `0.27.1`
- Patched version: not published

---

### Summary
This Dokploy dockerfile builder is vulnerable to command injection due to unfiltered input `dockerContextPath` being passed into a shell statement leading to command injection.

### Details
- Affected Code in docker-file builder `packages/server/src/utils/builders/docker-file.ts`
- In line 87, the variable dockerContextPath gets passed into the command for building an image with a dockerfile.This command is later executed with the aid of  `execAsync()` allowing shell command execution.

```typescript
//line 87
command += `
echo "Building ${appName}" ;
cd ${dockerContextPath} || { 
  echo "❌ The path ${dockerContextPath} does not exist" ;
  exit 1;
}

${joinedSecrets} docker ${commandArgs.join(" ")} || { 
  echo "❌ Docker build failed" ;
  exit 1;
}
echo "✅ Docker build completed." ;
```
-  The variable `dockerContextPath` is unfiltered.Let’s trace the flow. It starts from here-: 

```typescript
//Line 32
const dockerContextPath =
			getDockerContextPath(application) || defaultContextPath;

```
- The method `getDockerContextPath` is a function in `packages/server/src/utils/filesystem/directory.ts`. It grabs the key `dockerContextPath` from  application and adds it to a path without filtering the characters.

```typescript
export const getDockerContextPath = (application: Application) => {
	const { APPLICATIONS_PATH } = paths(!!application.serverId);
	const { appName, dockerContextPath } = application;

	if (!dockerContextPath) {
		return null;
	}
	
return path.join(APPLICATIONS_PATH, appName, "code",dockerContextPath);
```

- `dockerContextPath` is unfiltered and accepts strings  with special characters as seen in the schema in apps/dokploy/components/dashboard/application/build/show.tsx.

```typescript
// Line 83
dockerContextPath: z.string().nullable().default("")
```

### PoC
- Upload a zip file archive with a valid dockerfile
- Set the dockerContextPath with a payload like this “default$(echo `id`)” to echo the output in the log.

   
<img width="624" height="300" alt="image" src="https://github.com/user-attachments/assets/6f25d263-a6a7-45b1-8d4c-cc9d625380e9" />

-  Deploy it and check “Deployment” tab to see the value of the payload

<img width="624" height="319" alt="image" src="https://github.com/user-attachments/assets/f3a6d74e-59d1-4090-a807-f593c8694653" />



### Impact
- It allows an authenticated attacker to gain remote code execution on a Dokploy server leading to unauthorized access to a server.
