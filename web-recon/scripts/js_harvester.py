#!/usr/bin/env python3
"""
JS Harvester - Downloads a website's HTML and JavaScript files,
then extracts endpoints, SSO configs, hardcoded addresses, and secrets.

Usage:
    python3 js_harvester.py <target_url> [output_dir]
"""

import sys
import re
import json
import urllib.parse
import urllib.request
from pathlib import Path
from html.parser import HTMLParser

# Try to import requests, fall back to urllib
try:
    import requests
    HAS_REQUESTS = True
except ImportError:
    HAS_REQUESTS = False


class ScriptExtractor(HTMLParser):
    def __init__(self):
        super().__init__()
        self.script_srcs = []
        self.inline_scripts = []
        self._in_script = False
        self._current_data = []

    def handle_starttag(self, tag, attrs):
        if tag == 'script':
            self._in_script = True
            self._current_data = []
            attrs_dict = dict(attrs)
            if 'src' in attrs_dict:
                self.script_srcs.append(attrs_dict['src'])

    def handle_endtag(self, tag):
        if tag == 'script' and self._in_script:
            self._in_script = False
            inline = ''.join(self._current_data)
            if len(inline.strip()) > 50:
                self.inline_scripts.append(inline)

    def handle_data(self, data):
        if self._in_script:
            self._current_data.append(data)


def fetch_url(url, timeout=30):
    """Fetch URL content."""
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
                      '(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Accept-Encoding': 'gzip, deflate, br',
        'Connection': 'keep-alive',
    }
    if HAS_REQUESTS:
        resp = requests.get(url, headers=headers, timeout=timeout, allow_redirects=True)
        return resp.text, resp.status_code, dict(resp.headers)
    else:
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.read().decode('utf-8', errors='ignore'), resp.status, dict(resp.headers)


def resolve_url(base, url):
    """Resolve relative URL against base."""
    return urllib.parse.urljoin(base, url)


def extract_urls_from_js(js_content, base_domain):
    """Extract all URLs from JS content."""
    urls = set()

    # Full URLs
    url_pattern = re.compile(r'''https?://[^\s"'<>{}|\^`\[\]]+''')
    for match in url_pattern.finditer(js_content):
        url = match.group(0).rstrip('''"',;''')
        urls.add(url)

    # Relative paths with API/auth keywords
    api_keywords = ['/api', '/v1', '/v2', '/v3', '/graphql', '/auth', '/login',
                    '/oauth', '/saml', '/sso', '/admin', '/debug', '/swagger',
                    '/api-docs', '/ws', '/socket', '/webhook', '/callback',
                    '/token', '/jwks', '/.well-known', '/userinfo', '/introspect']
    api_pattern = re.compile(r'''["'`](/(?:[^/\s"'`]+/)*[^/\s"'`]+)["'`]''')
    for match in api_pattern.finditer(js_content):
        path = match.group(1)
        if any(kw in path.lower() for kw in api_keywords):
            full = urllib.parse.urljoin(f'https://{base_domain}', path)
            urls.add(full)

    # Template literals with URLs
    template_pattern = re.compile(r'`(https?://[^`]+)`')
    for match in template_pattern.finditer(js_content):
        urls.add(match.group(1))

    # URL concatenation patterns
    concat_pattern = re.compile(r'''["'`](/[a-zA-Z0-9_\-/.]+\.[a-zA-Z0-9]+)["'`]''')
    for match in concat_pattern.finditer(js_content):
        full = urllib.parse.urljoin(f'https://{base_domain}', match.group(1))
        urls.add(full)

    return list(urls)


def extract_sso_configs(js_content):
    """Extract SSO/OAuth/OIDC/SAML configuration hints."""
    configs = []

    oauth_patterns = [
        (r'''authorization_endpoint["']?\s*[:=]\s*["'`]([^"'`]+)''', 'authorization_endpoint'),
        (r'''token_endpoint["']?\s*[:=]\s*["'`]([^"'`]+)''', 'token_endpoint'),
        (r'''userinfo_endpoint["']?\s*[:=]\s*["'`]([^"'`]+)''', 'userinfo_endpoint'),
        (r'''issuer["']?\s*[:=]\s*["'`]([^"'`]+)''', 'issuer'),
        (r'''jwks_uri["']?\s*[:=]\s*["'`]([^"'`]+)''', 'jwks_uri'),
        (r'''end_session_endpoint["']?\s*[:=]\s*["'`]([^"'`]+)''', 'end_session_endpoint'),
        (r'''introspection_endpoint["']?\s*[:=]\s*["'`]([^"'`]+)''', 'introspection_endpoint'),
        (r'''revocation_endpoint["']?\s*[:=]\s*["'`]([^"'`]+)''', 'revocation_endpoint'),
        (r'''registration_endpoint["']?\s*[:=]\s*["'`]([^"'`]+)''', 'registration_endpoint'),
        (r'''client_id["']?\s*[:=]\s*["'`]([^"'`]+)''', 'client_id'),
        (r'''client_secret["']?\s*[:=]\s*["'`]([^"'`]+)''', 'client_secret'),
        (r'''redirect_uri["']?\s*[:=]\s*["'`]([^"'`]+)''', 'redirect_uri'),
        (r'''scope["']?\s*[:=]\s*["'`]([^"'`]+)''', 'scope'),
        (r'''response_type["']?\s*[:=]\s*["'`]([^"'`]+)''', 'response_type'),
        (r'''grant_type["']?\s*[:=]\s*["'`]([^"'`]+)''', 'grant_type'),
        (r'''audience["']?\s*[:=]\s*["'`]([^"'`]+)''', 'audience'),
        (r'''realm["']?\s*[:=]\s*["'`]([^"'`]+)''', 'realm'),
        (r'''well_known["']?\s*[:=]\s*["'`]([^"'`]+)''', 'well_known'),
    ]

    for pattern, key in oauth_patterns:
        for match in re.finditer(pattern, js_content, re.IGNORECASE):
            configs.append({
                'type': 'oauth_oidc',
                'key': key,
                'value': match.group(1).strip(),
                'context': js_content[max(0, match.start()-50):match.end()+50]
            })

    saml_patterns = [
        (r'''SAMLRequest["']?\s*[:=]\s*["'`]([^"'`]+)''', 'SAMLRequest'),
        (r'''SAMLResponse["']?\s*[:=]\s*["'`]([^"'`]+)''', 'SAMLResponse'),
        (r'''AssertionConsumerServiceURL["']?\s*[:=]\s*["'`]([^"'`]+)''', 'AssertionConsumerServiceURL'),
        (r'''IDPEntityID["']?\s*[:=]\s*["'`]([^"'`]+)''', 'IDPEntityID'),
        (r'''SPEntityID["']?\s*[:=]\s*["'`]([^"'`]+)''', 'SPEntityID'),
        (r'''SingleSignOnService["']?\s*[:=]\s*["'`]([^"'`]+)''', 'SingleSignOnService'),
        (r'''SingleLogoutService["']?\s*[:=]\s*["'`]([^"'`]+)''', 'SingleLogoutService'),
    ]

    for pattern, key in saml_patterns:
        for match in re.finditer(pattern, js_content, re.IGNORECASE):
            configs.append({
                'type': 'saml',
                'key': key,
                'value': match.group(1).strip(),
                'context': js_content[max(0, match.start()-50):match.end()+50]
            })

    auth_patterns = [
        (r'''auth_url["']?\s*[:=]\s*["'`]([^"'`]+)''', 'auth_url'),
        (r'''login_url["']?\s*[:=]\s*["'`]([^"'`]+)''', 'login_url'),
        (r'''logout_url["']?\s*[:=]\s*["'`]([^"'`]+)''', 'logout_url'),
        (r'''register_url["']?\s*[:=]\s*["'`]([^"'`]+)''', 'register_url'),
        (r'''callback_url["']?\s*[:=]\s*["'`]([^"'`]+)''', 'callback_url'),
        (r'''base_url["']?\s*[:=]\s*["'`]([^"'`]+)''', 'base_url'),
        (r'''api_base["']?\s*[:=]\s*["'`]([^"'`]+)''', 'api_base'),
        (r'''service_url["']?\s*[:=]\s*["'`]([^"'`]+)''', 'service_url'),
        (r'''idp_url["']?\s*[:=]\s*["'`]([^"'`]+)''', 'idp_url'),
        (r'''sp_url["']?\s*[:=]\s*["'`]([^"'`]+)''', 'sp_url'),
    ]

    for pattern, key in auth_patterns:
        for match in re.finditer(pattern, js_content, re.IGNORECASE):
            configs.append({
                'type': 'auth',
                'key': key,
                'value': match.group(1).strip(),
                'context': js_content[max(0, match.start()-50):match.end()+50]
            })

    return configs


def extract_hardcoded_addresses(js_content):
    """Extract IP addresses and hardcoded domains."""
    addresses = []

    # IPv4 addresses (exclude common false positives)
    ip_pattern = re.compile(
        r'\b(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}'
        r'(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\b'
    )
    for match in ip_pattern.finditer(js_content):
        ip = match.group(0)
        if ip.startswith(('0.', '127.', '255.255.', '192.0.2.', '198.51.100.', '203.0.113.')):
            continue
        addresses.append({
            'type': 'ipv4',
            'value': ip,
            'context': js_content[max(0, match.start()-30):match.end()+30]
        })

    # Internal/non-public domains
    domain_pattern = re.compile(
        r'''["'`]([a-zA-Z0-9_\-]+\.(?:local|internal|intranet|lan|corp|test|localdomain|edu|ac\.[a-z]{2}))["'`]'''
    )
    for match in domain_pattern.finditer(js_content):
        addresses.append({
            'type': 'domain',
            'value': match.group(1),
            'context': js_content[max(0, match.start()-30):match.end()+30]
        })

    # Email addresses (potential contact/notification endpoints)
    email_pattern = re.compile(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b')
    for match in email_pattern.finditer(js_content):
        addresses.append({
            'type': 'email',
            'value': match.group(0),
            'context': js_content[max(0, match.start()-30):match.end()+30]
        })

    return addresses


def extract_secrets(js_content):
    """Extract potential secrets, tokens, and keys."""
    secrets = []

    secret_patterns = [
        (r'''api[_-]?key["']?\s*[:=]\s*["'`]([a-zA-Z0-9_\-/+=]{16,})["'`]''', 'api_key'),
        (r'''secret[_-]?key["']?\s*[:=]\s*["'`]([a-zA-Z0-9_\-/+=]{16,})["'`]''', 'secret_key'),
        (r'''access[_-]?token["']?\s*[:=]\s*["'`]([a-zA-Z0-9_\-\.]{20,})["'`]''', 'access_token'),
        (r'''refresh[_-]?token["']?\s*[:=]\s*["'`]([a-zA-Z0-9_\-\.]{20,})["'`]''', 'refresh_token'),
        (r'''id[_-]?token["']?\s*[:=]\s*["'`]([a-zA-Z0-9_\-\.]{20,})["'`]''', 'id_token'),
        (r'''bearer\s+([a-zA-Z0-9_\-\.]{20,})''', 'bearer_token'),
        (r'''password["']?\s*[:=]\s*["'`]([^"'`]{4,})["'`]''', 'password'),
        (r'''aws_access_key_id["']?\s*[:=]\s*["'`]([A-Z0-9]{20})["'`]''', 'aws_key'),
        (r'''aws_secret_access_key["']?\s*[:=]\s*["'`]([a-zA-Z0-9/\+]{40})["'`]''', 'aws_secret'),
        (r'''private[_-]?key["']?\s*[:=]\s*["'`]([a-zA-Z0-9_\-/+=]{20,})["'`]''', 'private_key'),
        (r'''public[_-]?key["']?\s*[:=]\s*["'`]([a-zA-Z0-9_\-/+=]{20,})["'`]''', 'public_key'),
        (r'''firebase[_-]?api[_-]?key["']?\s*[:=]\s*["'`]([a-zA-Z0-9_\-:]{20,})["'`]''', 'firebase_key'),
        (r'''stripe[_-]?(?:secret|publishable)[_-]?key["']?\s*[:=]\s*["'`]([a-zA-Z0-9_\-]{20,})["'`]''', 'stripe_key'),
        (r'''sendgrid[_-]?api[_-]?key["']?\s*[:=]\s*["'`]([a-zA-Z0-9_\-\.]{20,})["'`]''', 'sendgrid_key'),
        (r'''twilio[_-]?(?:auth[_-]?token|account_sid)["']?\s*[:=]\s*["'`]([a-zA-Z0-9_\-]{20,})["'`]''', 'twilio_key'),
    ]

    for pattern, key in secret_patterns:
        for match in re.finditer(pattern, js_content, re.IGNORECASE):
            val = match.group(1)
            secrets.append({
                'type': key,
                'value': val[:20] + '...' if len(val) > 20 else val,
                'context': js_content[max(0, match.start()-30):match.end()+30]
            })

    return secrets


def extract_environment_configs(js_content):
    """Extract environment variable references and window configs."""
    configs = []

    env_patterns = [
        (r'process\.env\.([A-Z_][A-Z0-9_]*)', 'env_var'),
        (r'import\.meta\.env\.([A-Z_][A-Z0-9_]*)', 'env_var'),
        (r'window\.([a-zA-Z_][a-zA-Z0-9_]*Config)', 'window_config'),
        (r'window\.__([A-Z_][A-Z0-9_]*)__', 'window_global'),
        (r'''const\s+([A-Z_][A-Z0-9_]*)\s*=\s*["'`]([^"'`]+)''', 'const_config'),
        (r'''var\s+([A-Z_][A-Z0-9_]*)\s*=\s*["'`]([^"'`]+)''', 'var_config'),
        (r'''let\s+([A-Z_][A-Z0-9_]*)\s*=\s*["'`]([^"'`]+)''', 'let_config'),
    ]

    for pattern, cfg_type in env_patterns:
        for match in re.finditer(pattern, js_content):
            val = match.group(2) if len(match.groups()) > 1 else None
            configs.append({
                'type': cfg_type,
                'key': match.group(1),
                'value': val,
                'context': js_content[max(0, match.start()-20):match.end()+20]
            })

    # JSON config objects assigned to window
    json_config_pattern = re.compile(r'window\.([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*(\{[^}]+\})')
    for match in json_config_pattern.finditer(js_content):
        configs.append({
            'type': 'window_json_config',
            'key': match.group(1),
            'value': match.group(2),
            'context': js_content[max(0, match.start()-20):match.end()+20]
        })

    return configs


def categorize_endpoint(path):
    """Categorize endpoint by type."""
    path_lower = path.lower()
    if any(x in path_lower for x in ['/auth', '/login', '/oauth', '/sso', '/saml',
                                      '/token', '/jwks', '/.well-known', '/userinfo',
                                      '/introspect', '/revoke', '/session', '/logout']):
        return 'auth'
    elif any(x in path_lower for x in ['/api', '/v1/', '/v2/', '/v3/', '/graphql', '/rest', '/rpc']):
        return 'api'
    elif any(x in path_lower for x in ['/admin', '/manage', '/dashboard', '/panel', '/control']):
        return 'admin'
    elif any(x in path_lower for x in ['/debug', '/test', '/dev', '/swagger', '/api-docs',
                                        '/health', '/metrics', '/actuator', '/env', '/config']):
        return 'debug'
    elif any(x in path_lower for x in ['/ws', '/socket', '/websocket', '/stream', '/events']):
        return 'websocket'
    else:
        return 'other'


def main():
    if len(sys.argv) < 2:
        print("Usage: python3 js_harvester.py <target_url> [output_dir]")
        sys.exit(1)

    target_url = sys.argv[1]
    output_dir = Path(sys.argv[2]) if len(sys.argv) > 2 else Path('recon_output')
    output_dir.mkdir(exist_ok=True)

    parsed = urllib.parse.urlparse(target_url)
    base_domain = parsed.netloc

    print(f"[*] Target: {target_url}")
    print(f"[*] Output directory: {output_dir}")

    # Step 1: Fetch main page
    print("[*] Fetching main page...")
    try:
        html, status, headers = fetch_url(target_url)
        print(f"    Status: {status}")
        print(f"    Content-Type: {headers.get('Content-Type', 'unknown')}")
    except Exception as e:
        print(f"[!] Failed to fetch {target_url}: {e}")
        sys.exit(1)

    (output_dir / 'index.html').write_text(html, encoding='utf-8')

    # Step 2: Extract scripts
    print("[*] Extracting script references...")
    extractor = ScriptExtractor()
    extractor.feed(html)

    all_js_content = []

    # Process inline scripts
    for i, inline in enumerate(extractor.inline_scripts):
        all_js_content.append({
            'source': f'inline_{i}',
            'content': inline,
            'url': target_url
        })

    # Process external scripts
    for src in extractor.script_srcs:
        full_url = resolve_url(target_url, src)
        print(f"    Downloading: {full_url}")
        try:
            js_text, status, _ = fetch_url(full_url)
            all_js_content.append({
                'source': full_url,
                'content': js_text,
                'url': full_url
            })
            safe_name = urllib.parse.quote(full_url, safe='').replace('%', '_')[:100]
            (output_dir / f'js_{safe_name}.js').write_text(js_text, encoding='utf-8')
        except Exception as e:
            print(f"    [!] Failed: {e}")

    # Step 3: Also look for JS files referenced in HTML via other patterns
    chunk_pattern = re.compile(r'''src=["'`]([^"'`]*\.js[^"'`]*)["'`]''')
    for match in chunk_pattern.finditer(html):
        src = match.group(1)
        if src not in extractor.script_srcs:
            full_url = resolve_url(target_url, src)
            print(f"    Downloading (chunk): {full_url}")
            try:
                js_text, status, _ = fetch_url(full_url)
                all_js_content.append({
                    'source': full_url,
                    'content': js_text,
                    'url': full_url
                })
            except Exception as e:
                print(f"    [!] Failed: {e}")

    # Also extract from JSON embedded in HTML (common in SSR frameworks)
    json_pattern = re.compile(r'''<script[^>]*type=["'`]application/json["'`][^>]*>(.*?)</script>''', re.DOTALL)
    for match in json_pattern.finditer(html):
        json_text = match.group(1)
        all_js_content.append({
            'source': 'inline_json',
            'content': json_text,
            'url': target_url
        })

    print(f"[*] Total JS sources collected: {len(all_js_content)}")

    # Step 4: Extract intelligence
    print("[*] Extracting intelligence from scripts...")
    all_findings = {
        'target': target_url,
        'base_domain': base_domain,
        'urls': [],
        'sso_configs': [],
        'addresses': [],
        'secrets': [],
        'env_configs': [],
        'endpoints': [],
        'sources': []
    }

    seen_urls = set()

    for js in all_js_content:
        content = js['content']
        source = js['source']
        all_findings['sources'].append(source)

        urls = extract_urls_from_js(content, base_domain)
        for url in urls:
            if url not in seen_urls:
                seen_urls.add(url)
                all_findings['urls'].append({'url': url, 'source': source})

        sso = extract_sso_configs(content)
        for item in sso:
            item['source'] = source
            all_findings['sso_configs'].append(item)

        addrs = extract_hardcoded_addresses(content)
        for item in addrs:
            item['source'] = source
            all_findings['addresses'].append(item)

        secs = extract_secrets(content)
        for item in secs:
            item['source'] = source
            all_findings['secrets'].append(item)

        envs = extract_environment_configs(content)
        for item in envs:
            item['source'] = source
            all_findings['env_configs'].append(item)

    # Deduplicate and categorize endpoints
    endpoint_paths = set()
    for u in all_findings['urls']:
        parsed_u = urllib.parse.urlparse(u['url'])
        path = parsed_u.path
        if path and path != '/':
            endpoint_paths.add((parsed_u.netloc, path, u['source']))

    for netloc, path, source in endpoint_paths:
        all_findings['endpoints'].append({
            'domain': netloc,
            'path': path,
            'source': source,
            'category': categorize_endpoint(path)
        })

    # Save findings
    findings_file = output_dir / 'findings.json'
    findings_file.write_text(json.dumps(all_findings, indent=2, ensure_ascii=False), encoding='utf-8')

    # Print summary
    print("\n" + "="*60)
    print("HARVEST SUMMARY")
    print("="*60)
    print(f"Target:              {target_url}")
    print(f"Base domain:         {base_domain}")
    print(f"JS sources parsed:   {len(all_js_content)}")
    print(f"URLs found:          {len(all_findings['urls'])}")
    print(f"SSO configs:         {len(all_findings['sso_configs'])}")
    print(f"Hardcoded addresses: {len(all_findings['addresses'])}")
    print(f"Potential secrets:   {len(all_findings['secrets'])}")
    print(f"Environment configs: {len(all_findings['env_configs'])}")
    print(f"Unique endpoints:    {len(all_findings['endpoints'])}")
    print("="*60)
    print(f"[*] Findings saved to: {findings_file}")


if __name__ == '__main__':
    main()
