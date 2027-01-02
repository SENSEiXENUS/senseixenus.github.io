---
title: "Username Enumeration via LDAP Injection + Response Timing (CVE-2026-110256)"
date: 2026-08-27T09:20:40Z
updated: 2026-08-27T09:20:40Z
categories:
  - "CVEs"
tags:
  - "CVE"
  - "Vulnerability Research"
  - "Finsys"
  - "LDAP Injection"
  - "Username Enumeration"
  - "CWE-90"
cover: /images/covers/vendor-finsys.png
permalink: posts/CVES/dockhand_ldap.html
layout: post
---

<div class="vendor-banner">
  <img src="/images/vendors/finsys.svg" alt="Finsys logo" />
  <div>
    <div class="vendor-name">Vendor: <a href="https://github.com/Finsys">Finsys</a></div>
    <div class="vendor-product">Product: <a href="https://github.com/Finsys/dockhand">Dockhand</a></div>
  </div>
</div>

- Advisory: [GHSA-vmm5-cjvh-7vmv](https://github.com/Finsys/dockhand/security/advisories/GHSA-vmm5-cjvh-7vmv)
- CVE: [CVE-2026-110256](https://nvd.nist.gov/vuln/detail/CVE-2026-110256)
- Product: [Finsys/dockhand](https://github.com/Finsys/dockhand)
- Severity: **Low**
- Published: 2026-08-27
- Affected package: `pkg:docker/fnsys/dockhand` (other) `< 1.0.20`
- Patched version: `1.0.20`

---

### Summary
An attacker can enumerate usernames in the LDAP authentication mode through the aid of wildcards `*` supported in LDAP auth (LDAP injection) and response timing to predict characters.
### Details
- Afffected code in `dockhand-main/src/lib/server/auth.ts`, function `tryLdapAuth`-:

```ts
//Line 588
// Search for the user
		const filter = config.userFilter.replace('{{username}}', username);
		const { searchEntries } = await client.search(config.baseDn, {
			scope: 'sub',
			filter: filter,
			sizeLimit: 1,
			attributes: [
				'dn',
				config.usernameAttribute,
				config.emailAttribute,
				config.displayNameAttribute
			]
		});

		if (searchEntries.length === 0) {
			await client.unbind();
			return { success: false, error: 'User not found' };
```
- I followed the flow which is  as follows.

```ts
tryLdapAuth
  |
authenticateLdap
  |
dockhand-main/src/routes/api/auth/login/+server.ts (Username and Password doesn't filter for wildcards like '*')
```

### PoC

- Stage (1) {Ldap injection fuzzing with wildcards}
- An attacker can create a script to fuzz for the username with wildcards as supported by ldap. e.g

```md
Username: adminstrator
a*
ad*
adm*
```
- This method also bypasses the ratelimit mechanism because it focuses on `clientIp:username` and we will be fuzzing multiple chars for the username which will change overtime leading to its bypass.

- Stage [2] {Predicting based on response timing}
> An invalid username is expected to finish early setting a low response timing as seen in the code. The code snippet triggers before the password search which helps to predict a correct character.

```ts
//Line 602 (dockhand-main/src/lib/server/auth.ts)
		if (searchEntries.length === 0) {
			await client.unbind();
			return { success: false, error: 'User not found' };
		}
```

### Impact

It allows enumeration of LDAP usernames.


