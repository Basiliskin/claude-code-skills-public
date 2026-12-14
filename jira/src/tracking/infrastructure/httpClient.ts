import { authError, networkError, notFoundError, rejectedError, type AppError } from '../../shared/errors.js';
import { redact } from '../../shared/redact.js';

export interface Credentials {
  site: string;
  email: string;
  token: string;
}

export interface HttpRequest {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  path: string;
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  form?: FormData;
  headers?: Record<string, string>;
  /** Reads are retried on 429/5xx; writes never are. */
  idempotent?: boolean;
}

export interface HttpClientOptions {
  fetchImpl?: typeof fetch;
  maxRetries?: number;
  sleep?: (ms: number) => Promise<void>;
}

const extractJiraMessage = (body: unknown): string | undefined => {
  if (typeof body !== 'object' || body === null) return undefined;
  const b = body as { errorMessages?: unknown; errors?: unknown; message?: unknown };
  const parts: string[] = [];
  if (Array.isArray(b.errorMessages)) parts.push(...b.errorMessages.map(String));
  if (typeof b.errors === 'object' && b.errors !== null) parts.push(...Object.entries(b.errors).map(([k, v]) => `${k}: ${String(v)}`));
  if (typeof b.message === 'string') parts.push(b.message);
  return parts.length > 0 ? parts.join('; ') : undefined;
};

/** Thin authenticated fetch wrapper for Jira Cloud REST v3 with redaction and bounded retries. */
export class JiraHttpClient {
  private readonly fetchImpl: typeof fetch;
  private readonly maxRetries: number;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly auth: string;

  constructor(
    readonly creds: Credentials,
    opts: HttpClientOptions = {},
  ) {
    this.fetchImpl = opts.fetchImpl ?? fetch;
    this.maxRetries = opts.maxRetries ?? 3;
    this.sleep = opts.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
    this.auth = 'Basic ' + Buffer.from(`${creds.email}:${creds.token}`).toString('base64');
  }

  private url(req: HttpRequest): string {
    const u = new URL(req.path, this.creds.site + '/');
    for (const [k, v] of Object.entries(req.query ?? {})) if (v !== undefined) u.searchParams.set(k, String(v));
    return u.toString();
  }

  private clean(text: string): string {
    return redact(text, [this.creds.token, this.auth]);
  }

  async send(req: HttpRequest): Promise<Response> {
    const headers: Record<string, string> = { Authorization: this.auth, Accept: 'application/json', ...req.headers };
    let body: BodyInit | null = null;
    if (req.form) body = req.form;
    else if (req.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(req.body);
    }
    let attempt = 0;
    for (;;) {
      let res: Response;
      try {
        res = await this.fetchImpl(this.url(req), { method: req.method, headers, body });
      } catch (e) {
        throw networkError(this.clean(`request failed: ${e instanceof Error ? e.message : String(e)}`), `check the site URL ${this.creds.site} and your network`);
      }
      const retryable = res.status === 429 || res.status >= 500;
      if (retryable && req.idempotent && attempt < this.maxRetries) {
        attempt++;
        const after = Number(res.headers.get('retry-after') ?? '0');
        await this.sleep(after > 0 ? after * 1000 : 500 * 2 ** attempt);
        continue;
      }
      if (!res.ok) throw await this.toError(res, req);
      return res;
    }
  }

  async json<T>(req: HttpRequest): Promise<T> {
    const res = await this.send(req);
    if (res.status === 204) return undefined as T;
    const text = await res.text();
    return (text ? JSON.parse(text) : undefined) as T;
  }

  private async toError(res: Response, req: HttpRequest): Promise<AppError> {
    let parsed: unknown;
    const text = await res.text();
    try {
      parsed = text ? JSON.parse(text) : undefined;
    } catch {
      parsed = text;
    }
    const detail = this.clean(extractJiraMessage(parsed) ?? (typeof parsed === 'string' ? parsed : ''));
    const where = `${req.method} ${req.path}`;
    if (res.status === 401) return authError(`authentication failed (${where})`, 'check email and API token: jira doctor');
    if (res.status === 403) return authError(`forbidden (${where}): ${detail}`, 'the account lacks permission for this action');
    if (res.status === 404) return notFoundError(`not found (${where}): ${detail}`.trim());
    return rejectedError(`Jira rejected ${where} with ${res.status}: ${detail}`.trim(), parsed);
  }
}
