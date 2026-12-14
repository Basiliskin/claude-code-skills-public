---
name: web-recon
description: >
  Analyze a target website by downloading and parsing its JavaScript files
  to extract embedded API endpoints, SSO configuration, hardcoded addresses,
  and authentication architecture. Maps connected systems and probes for
  forgotten debug endpoints that allow unauthenticated access.
  Use when the user provides a website URL and wants reconnaissance,
  security analysis, endpoint discovery, or authentication mapping.
allowed-tools: Bash(python3 *), Bash(curl *), Read, Grep, Glob
---

# Web Reconnaissance Skill

## Overview

This skill performs deep reconnaissance on a target website by:
1. Downloading the HTML page and all linked JavaScript files
2. Parsing scripts to extract URLs, API endpoints, SSO/OAuth/OIDC/SAML configs, hardcoded IP addresses, domains, secrets, and environment variables
3. Building a map of connected systems and national authentication architecture
4. Probing discovered and common debug/admin endpoints for unauthenticated access

**WARNING:** Only use this skill against systems you own or have explicit written authorization to test. Unauthorized scanning may violate laws and terms of service.

## Input Requirements

- A target website URL (e.g., `https://example.com`)
- Optional: output directory (defaults to `./recon_output/`)

## Workflow

### Step 1: Harvest JavaScript Intelligence

Run the JS harvester to download and parse all scripts:

```bash
python3 ${CLAUDE_SKILL_DIR}/scripts/js_harvester.py <TARGET_URL> [OUTPUT_DIR]
```

This produces:
- `findings.json` — structured intelligence (URLs, endpoints, SSO configs, addresses, secrets, env vars)
- `index.html` — saved copy of the target page
- `js_*.js` — downloaded JavaScript files

### Step 2: Map Connected Systems

Run the endpoint mapper to build the architecture report:

```bash
python3 ${CLAUDE_SKILL_DIR}/scripts/endpoint_mapper.py [OUTPUT_DIR]/findings.json [OUTPUT_DIR]/report.md
```

This produces:
- `report.md` — human-readable map of connected systems, auth architecture, endpoint categories, and secrets summary

### Step 3: Probe for Debug Endpoints

Run the debug probe to check for forgotten unauthenticated endpoints:

```bash
python3 ${CLAUDE_SKILL_DIR}/scripts/debug_probe.py [OUTPUT_DIR]/findings.json [OUTPUT_DIR]/probe_results.json
```

This produces:
- `probe_results.json` — full probe results with accessible endpoints flagged

### Step 4: Synthesize Findings

Read the generated `report.md` and `probe_results.json`, then present a structured summary to the user covering:

1. **Target Overview** — base domain, technologies inferred from scripts
2. **Authentication Architecture** — SSO/OAuth/OIDC/SAML endpoints, token endpoints, JWKS URIs, client IDs, redirect URIs
3. **Connected Systems Map** — tree of discovered domains and their relationships
4. **Endpoint Inventory** — categorized by auth, API, admin, debug, websocket
5. **Critical Findings** — accessible debug/admin endpoints, exposed secrets, hardcoded internal addresses
6. **Risk Assessment** — prioritized list of security issues found

## Output Format

Present findings in this structure:

```
## Reconnaissance Report: <target>

### Authentication Architecture
<SSO/OAuth/OIDC/SAML findings>

### Connected Systems (<count>)
<Tree diagram or bullet list>

### Endpoint Inventory
- Auth: <count>
- API: <count>
- Admin: <count>
- Debug: <count>
- WebSocket: <count>

### Critical Findings
<Accessible debug endpoints, exposed secrets, internal addresses>

### Risk Assessment
<Prioritized recommendations>
```

## Constraints

- Do NOT run this skill against production systems without authorization
- Do NOT exploit found vulnerabilities — only report them
- Respect rate limits; the probe uses 10 concurrent workers max
- Secrets found in JS are redacted in output; never expose full values
- If the target uses WAF/CDN, expect some probes to be blocked
