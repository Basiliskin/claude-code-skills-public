#!/usr/bin/env python3
"""
Debug Probe - Checks discovered endpoints and common debug paths
for forgotten endpoints that allow unauthenticated access.

Usage:
    python3 debug_probe.py <findings.json> [output.json]
"""

import sys
import re
import json
import urllib.parse
import urllib.request
import ssl
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor, as_completed

# Disable SSL warnings for probing (many internal systems use self-signed certs)
ssl_context = ssl.create_default_context()
ssl_context.check_hostname = False
ssl_context.verify_mode = ssl.CERT_NONE

# Try to import requests
try:
    import requests
    from requests.packages.urllib3.exceptions import InsecureRequestWarning
    requests.packages.urllib3.disable_warnings(InsecureRequestWarning)
    HAS_REQUESTS = True
except ImportError:
    HAS_REQUESTS = False


# Extensive list of debug/admin endpoints to probe
DEBUG_PATHS = [
    # Standard debug
    '/debug', '/debug/', '/_debug', '/__debug__', '/debugger',
    '/debug/vars', '/debug/pprof', '/debug/requests', '/debug/events',
    '/debug/trace', '/debug/fgprof', '/debug/mutex',

    # Admin panels
    '/admin', '/admin/', '/administrator', '/administrator/',
    '/manage', '/manage/', '/management', '/management/',
    '/manager', '/manager/', '/manager/html',
    '/panel', '/panel/', '/control', '/control/',
    '/console', '/console/', '/shell', '/shell/',
    '/terminal', '/terminal/', '/repl', '/repl/',
    '/ipython', '/ipython/', '/jupyter', '/jupyter/',
    '/notebook', '/notebook/', '/lab', '/lab/',

    # API documentation
    '/swagger', '/swagger-ui', '/swagger-ui.html', '/swagger.json',
    '/swagger.yaml', '/swagger.yml', '/swagger/v1/swagger.json',
    '/swagger/v2/swagger.json', '/api-docs', '/api/docs',
    '/v2/api-docs', '/v3/api-docs', '/openapi.json',
    '/openapi.yaml', '/openapi.yml', '/api/openapi.json',
    '/api/swagger.json', '/api/swagger.yaml',
    '/graphql', '/graphiql', '/playground', '/explorer', '/altair',
    '/api/graphql', '/api/graphiql', '/api/playground',
    '/api/explorer', '/api/altair', '/query', '/api/query',

    # Health & metrics
    '/health', '/healthz', '/ready', '/live', '/status', '/ping',
    '/metrics', '/prometheus', '/actuator', '/actuator/health',
    '/actuator/info', '/actuator/metrics', '/actuator/env',
    '/actuator/configprops', '/actuator/loggers', '/actuator/beans',
    '/actuator/threaddump', '/actuator/heapdump', '/actuator/mappings',
    '/actuator/httptrace', '/actuator/auditevents', '/actuator/conditions',
    '/actuator/scheduledtasks', '/actuator/caches', '/actuator/integrationgraph',

    # Config & env
    '/env', '/config', '/configuration', '/settings', '/.env',
    '/.env.local', '/.env.production', '/.env.development',
    '/config.json', '/config.yaml', '/config.yml', '/config.js',
    '/config.xml', '/config.properties', '/application.properties',
    '/application.yml', '/application.yaml', '/bootstrap.yml',
    '/bootstrap.yaml', '/bootstrap.properties',
    '/api/config', '/api/configuration', '/api/settings',
    '/api/env', '/api/variables', '/api/secrets',
    '/api/system', '/api/info', '/api/version', '/api/status',

    # Server info
    '/server-status', '/server-info', '/status', '/stats',
    '/phpinfo', '/phpinfo.php', '/phpmyadmin', '/pma',
    '/myadmin', '/mysql', '/mysql-admin', '/dbadmin',
    '/adminer', '/adminer.php', '/sqladmin', '/sql-admin',

    # Version control
    '/.git/config', '/.git/HEAD', '/.git/index', '/.git/logs/HEAD',
    '/.git/refs/heads/master', '/.git/refs/heads/main',
    '/.svn/entries', '/.svn/wc.db', '/.svn/all-wcprops',
    '/.hg/', '/.hg/store', '/.hg/00changelog.i',
    '/.bzr/', '/.bzr/README', '/.bzr/branch-format',
    '/.DS_Store', '/Thumbs.db', '/desktop.ini',

    # Common files
    '/robots.txt', '/sitemap.xml', '/sitemap.xml.gz',
    '/crossdomain.xml', '/clientaccesspolicy.xml',
    '/.htaccess', '/.htpasswd', '/web.config', '/global.asax',
    '/nginx.conf', '/httpd.conf', '/apache2.conf',
    '/docker-compose.yml', '/docker-compose.yaml', '/Dockerfile',
    '/package.json', '/package-lock.json', '/yarn.lock',
    '/composer.json', '/composer.lock', '/requirements.txt',
    '/Gemfile', '/Gemfile.lock', '/pom.xml', '/build.gradle',
    '/webpack.config.js', '/tsconfig.json', '/.babelrc',
    '/.eslintrc', '/.prettierrc', '/jest.config.js',
    '/vite.config.js', '/next.config.js', '/nuxt.config.js',
    '/vue.config.js', '/angular.json', '/ionic.config.json',

    # CMS / Framework specific
    '/wp-admin', '/wp-login.php', '/wp-content', '/wp-includes',
    '/administrator/index.php', '/administrator/login.php',
    '/admin/login', '/admin/login.php', '/admin/index.php',
    '/user/login', '/user/register', '/user/password',
    '/node', '/node/', '/nodes', '/nodes/',
    '/api/node', '/api/nodes', '/api/cluster',
    '/api/v1/nodes', '/api/v1/pods', '/api/v1/services',
    '/api/v1/configmaps', '/api/v1/secrets',
    '/kube', '/kubernetes', '/k8s', '/k8s/',
    '/rancher', '/rancher/', '/portainer', '/portainer/',

    # Database / Cache
    '/redis', '/redis/', '/phpredisadmin', '/redis-admin',
    '/memcached', '/memcached/', '/mcadmin',
    '/elasticsearch', '/_cat/indices', '/_cluster/health',
    '/_cluster/state', '/_nodes', '/_search',
    '/solr', '/solr/admin', '/solr/#/', '/nifi', '/nifi/',
    '/airflow', '/airflow/', '/flower', '/flower/',
    '/rabbitmq', '/rabbitmq/', '/api/queues', '/api/exchanges',
    '/kibana', '/kibana/', '/grafana', '/grafana/',
    '/prometheus/graph', '/alertmanager', '/alertmanager/',
    '/jaeger', '/jaeger/', '/zipkin', '/zipkin/',
    '/consul', '/consul/', '/vault', '/vault/',
    '/nomad', '/nomad/', '/terraform', '/terraform/',

    # CI/CD
    '/jenkins', '/jenkins/', '/gitlab', '/gitlab/',
    '/github', '/github/', '/bitbucket', '/bitbucket/',
    '/travis', '/travis/', '/circleci', '/circleci/',
    '/drone', '/drone/', '/gocd', '/gocd/',
    '/teamcity', '/teamcity/', '/bamboo', '/bamboo/',

    # API debug
    '/api/debug', '/api/test', '/api/admin', '/api/internal',
    '/api/private', '/api/protected', '/api/public',
    '/api/guest', '/api/anonymous', '/api/system',
    '/api/health', '/api/ready', '/api/live',
    '/api/metrics', '/api/prometheus', '/api/status',
    '/api/info', '/api/version', '/api/config',
    '/api/env', '/api/variables', '/api/secrets',
    '/api/logs', '/api/events', '/api/audit', '/api/traces',
    '/api/users', '/api/accounts', '/api/profiles',
    '/api/permissions', '/api/roles', '/api/sessions',
    '/api/tokens', '/api/keys', '/api/credentials',
    '/api/debug/users', '/api/debug/accounts',
    '/api/debug/sessions', '/api/debug/tokens',
    '/api/debug/config', '/api/debug/env', '/api/debug/vars',
    '/api/debug/routes', '/api/debug/endpoints',
    '/api/debug/permissions', '/api/debug/roles',
    '/api/debug/sql', '/api/debug/query',
    '/api/debug/execute', '/api/debug/run',
    '/api/debug/test', '/api/debug/ping', '/api/debug/echo',
    '/api/debug/health', '/api/debug/status', '/api/debug/info',
    '/api/debug/version', '/api/debug/time', '/api/debug/date',
    '/api/debug/uptime', '/api/debug/memory', '/api/debug/cpu',
    '/api/debug/disk', '/api/debug/network',
    '/api/debug/processes', '/api/debug/threads',
    '/api/debug/connections', '/api/debug/sockets',
    '/api/debug/files', '/api/debug/directories',
    '/api/debug/paths', '/api/debug/urls',
    '/api/debug/domains', '/api/debug/ips',
    '/api/debug/hosts', '/api/debug/ports',
    '/api/debug/services', '/api/debug/backends',
    '/api/debug/databases', '/api/debug/tables',
    '/api/debug/collections', '/api/debug/documents',
    '/api/debug/records', '/api/debug/rows',
    '/api/debug/columns', '/api/debug/fields',
    '/api/debug/indexes', '/api/debug/keys',
    '/api/debug/constraints', '/api/debug/triggers',
    '/api/debug/procedures', '/api/debug/functions',
    '/api/debug/views', '/api/debug/materialized_views',
    '/api/debug/sequences', '/api/debug/schemas',
    '/api/debug/catalogs', '/api/debug/partitions',
    '/api/debug/segments', '/api/debug/shards',
    '/api/debug/replicas', '/api/debug/nodes',
    '/api/debug/clusters', '/api/debug/instances',
    '/api/debug/containers', '/api/debug/pods',
    '/api/debug/namespaces', '/api/debug/deployments',
    '/api/debug/services_k8s', '/api/debug/ingresses',
    '/api/debug/configmaps', '/api/debug/secrets_k8s',
    '/api/debug/persistentvolumes',
    '/api/debug/persistentvolumeclaims',
    '/api/debug/storageclasses',
    '/api/debug/volumeattachments',
    '/api/debug/cronjobs', '/api/debug/jobs',
    '/api/debug/daemonsets', '/api/debug/statefulsets',
    '/api/debug/replicasets',
    '/api/debug/horizontalpodautoscalers',
    '/api/debug/poddisruptionbudgets',
    '/api/debug/resourcequotas', '/api/debug/limitranges',
    '/api/debug/networkpolicies',
    '/api/debug/serviceaccounts',
    '/api/debug/roles_k8s', '/api/debug/rolebindings',
    '/api/debug/clusterroles', '/api/debug/clusterrolebindings',
    '/api/debug/customresourcedefinitions',

    # Well-known
    '/.well-known/openid-configuration',
    '/.well-known/oauth-authorization-server',
    '/.well-known/jwks.json',
    '/.well-known/security.txt',
    '/.well-known/change-password',
    '/.well-known/assetlinks.json',
    '/.well-known/apple-app-site-association',
    '/.well-known/microsoft-identity-association',
    '/.well-known/dnt-policy.txt',
    '/.well-known/ai-plugin.json',
    '/.well-known/gpc.json',
    '/.well-known/mta-sts.txt',
    '/.well-known/enterpriseregistration',
    '/.well-known/login-config',
    '/.well-known/openorg',
    '/.well-known/nodeinfo',
    '/.well-known/host-meta',
    '/.well-known/host-meta.json',
    '/.well-known/webfinger',
    '/.well-known/keybase.txt',
    '/.well-known/robots.txt',
    '/.well-known/tor-relay',
    '/.well-known/matrix/server',
    '/.well-known/matrix/client',
    '/.well-known/matrix/support',
]


def probe_endpoint(url, timeout=15):
    """Probe a single endpoint for accessibility."""
    result = {
        'url': url,
        'status': None,
        'accessible': False,
        'content_type': None,
        'length': 0,
        'title': None,
        'cors': False,
        'issues': [],
        'headers': {}
    }

    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
                      '(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Accept-Encoding': 'gzip, deflate, br',
        'Connection': 'keep-alive',
    }

    try:
        if HAS_REQUESTS:
            resp = requests.get(
                url, headers=headers, timeout=timeout,
                allow_redirects=False, verify=False
            )
            result['status'] = resp.status_code
            result['content_type'] = resp.headers.get('Content-Type', 'unknown')
            result['length'] = len(resp.content)
            result['headers'] = dict(resp.headers)

            # Check CORS
            if 'Access-Control-Allow-Origin' in resp.headers:
                result['cors'] = True
                acao = resp.headers['Access-Control-Allow-Origin']
                if acao == '*':
                    result['issues'].append('CORS: wildcard Access-Control-Allow-Origin')
                elif acao and acao != 'null':
                    result['issues'].append(f'CORS: allows {acao}')

            # Extract title
            if 'text/html' in result['content_type']:
                title_match = re.search(r'<title>([^<]+)</title>', resp.text, re.IGNORECASE)
                if title_match:
                    result['title'] = title_match.group(1).strip()

            # Determine accessibility
            if resp.status_code in [200, 201, 202, 203, 206]:
                result['accessible'] = True
                content = resp.text.lower()

                # Check for debug indicators
                if any(x in content for x in ['swagger', 'api docs', 'openapi', 'graphql playground']):
                    result['issues'].append('API documentation interface exposed')
                if any(x in content for x in ['debug', 'traceback', 'stack trace', 'exception', 'error report']):
                    result['issues'].append('Debug/error information exposed')
                if 'application/json' in result['content_type']:
                    try:
                        data = resp.json()
                        data_str = json.dumps(data).lower()
                        if any(k in data_str for k in ['password', 'secret', 'token', 'key', 'credential', 'auth', 'private']):
                            result['issues'].append('Potential sensitive data in JSON response')
                        if isinstance(data, dict):
                            if any(k in data for k in ['users', 'accounts', 'sessions', 'permissions', 'roles']):
                                result['issues'].append('Data enumeration endpoint exposed')
                    except Exception:
                        pass
                if 'text/html' in result['content_type']:
                    if any(x in content for x in ['admin', 'dashboard', 'control panel', 'management']):
                        result['issues'].append('Potential admin interface exposed')
                    if any(x in content for x in ['login', 'sign in', 'authentication']):
                        result['issues'].append('Login page exposed (may be intentional)')

            elif resp.status_code == 401:
                result['issues'].append('Requires authentication (401)')
            elif resp.status_code == 403:
                result['issues'].append('Forbidden (403)')
            elif resp.status_code == 404:
                result['issues'].append('Not found (404)')
            elif resp.status_code in [301, 302, 307, 308]:
                result['issues'].append(f'Redirects to {resp.headers.get("Location", "unknown")}')
            elif resp.status_code == 500:
                result['issues'].append('Server error (500) - may indicate debug mode')
            elif resp.status_code == 502:
                result['issues'].append('Bad gateway (502)')
            elif resp.status_code == 503:
                result['issues'].append('Service unavailable (503)')

        else:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=timeout, context=ssl_context) as resp:
                result['status'] = resp.status
                result['content_type'] = resp.headers.get('Content-Type', 'unknown')
                data = resp.read()
                result['length'] = len(data)
                result['headers'] = dict(resp.headers)
                if resp.status in [200, 201, 202, 203, 206]:
                    result['accessible'] = True

    except urllib.error.HTTPError as e:
        result['status'] = e.code
        if e.code == 401:
            result['issues'].append('Requires authentication (401)')
        elif e.code == 403:
            result['issues'].append('Forbidden (403)')
        elif e.code == 404:
            result['issues'].append('Not found (404)')
        elif e.code == 500:
            result['issues'].append('Server error (500)')
    except Exception as e:
        result['issues'].append(f'Error: {str(e)[:100]}')

    return result


def main():
    if len(sys.argv) < 2:
        print("Usage: python3 debug_probe.py <findings.json> [output.json]")
        sys.exit(1)

    findings_path = Path(sys.argv[1])
    output_path = Path(sys.argv[2]) if len(sys.argv) > 2 else findings_path.parent / 'probe_results.json'

    print(f"[*] Loading findings from: {findings_path}")
    with open(findings_path, 'r', encoding='utf-8') as f:
        findings = json.load(f)

    # Build list of endpoints to probe
    targets = set()

    # Add discovered debug/admin/api/auth endpoints
    for ep in findings.get('endpoints', []):
        if ep['category'] in ['debug', 'admin', 'api', 'auth', 'websocket']:
            targets.add(f"https://{ep['domain']}{ep['path']}")

    # Add debug paths to base domain and discovered domains
    domains = set(ep['domain'] for ep in findings.get('endpoints', []))
    domains.add(findings['base_domain'])

    # Also add domains from SSO configs
    for sso in findings.get('sso_configs', []):
        val = sso.get('value', '')
        if val.startswith('http'):
            try:
                d = urllib.parse.urlparse(val).netloc
                if d:
                    domains.add(d)
            except Exception:
                pass

    # Also add domains from addresses
    for addr in findings.get('addresses', []):
        if addr['type'] == 'domain':
            domains.add(addr['value'])

    for domain in domains:
        for path in DEBUG_PATHS:
            targets.add(f"https://{domain}{path}")

    targets = sorted(targets)
    print(f"[*] Total endpoints to probe: {len(targets)}")
    print(f"[*] Domains: {', '.join(sorted(domains))}")

    # Probe with threading
    results = []
    accessible = []
    auth_required = []

    print("[*] Probing endpoints (this may take a few minutes)...")
    with ThreadPoolExecutor(max_workers=10) as executor:
        future_to_url = {executor.submit(probe_endpoint, url): url for url in targets}
        for future in as_completed(future_to_url):
            result = future.result()
            results.append(result)

            if result['accessible']:
                accessible.append(result)
                issues_str = ', '.join(result['issues']) if result['issues'] else 'OK'
                print(f"  [+] {result['url']} -> {result['status']} ({result['length']} bytes) [{issues_str}]")
            elif result['status'] == 401:
                auth_required.append(result)
                print(f"  [A] {result['url']} -> 401 (auth required)")
            else:
                print(f"  [-] {result['url']} -> {result['status']}")

    # Save results
    output_data = {
        'target': findings['target'],
        'total_probed': len(results),
        'accessible_count': len(accessible),
        'auth_required_count': len(auth_required),
        'accessible_endpoints': accessible,
        'auth_required_endpoints': auth_required,
        'all_results': results
    }

    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(output_data, f, indent=2, ensure_ascii=False)

    print(f"\n[*] Results saved to: {output_path}")
    print(f"[*] Summary:")
    print(f"    Total probed:     {len(results)}")
    print(f"    Accessible:       {len(accessible)}")
    print(f"    Auth required:    {len(auth_required)}")
    print(f"    Other responses:  {len(results) - len(accessible) - len(auth_required)}")

    if accessible:
        print("\n[!] CRITICAL: The following endpoints are accessible WITHOUT authentication:")
        for r in accessible:
            print(f"    {r['url']}")
            print(f"      Status: {r['status']} | Size: {r['length']} bytes | Type: {r['content_type']}")
            for issue in r['issues']:
                print(f"      [!] {issue}")
            if r['title']:
                print(f"      Title: {r['title']}")

    if auth_required:
        print(f"\n[*] Endpoints requiring authentication (may be bypassable):")
        for r in auth_required[:20]:  # Limit output
            print(f"    {r['url']}")


if __name__ == '__main__':
    main()
