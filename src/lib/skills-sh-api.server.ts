/**
 * Server-only client for the skills.sh v1 API.
 *
 * Never import this module from browser code: VERCEL_OIDC_TOKEN is a bearer
 * credential. Pass a request-scoped token provider in production when using
 * @vercel/oidc; the environment-variable adapter is intended for simple
 * deployments and local development with a fresh `vercel env pull`.
 */
export type SkillsShSkill = {
  id: string;
  slug: string;
  name: string;
  source: string;
  installs: number;
  sourceType: "github" | "well-known" | string;
  installUrl: string | null;
  url: string;
  isDuplicate?: boolean;
};

export type SkillsShAudit = {
  provider: string;
  slug: string;
  status: "pass" | "warn" | "fail" | string;
  summary: string;
  auditedAt: string;
  riskLevel?: "NONE" | "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" | string;
  categories?: string[];
};

export type SkillsShRateLimit = {
  limit: number | null;
  remaining: number | null;
  resetSeconds: number | null;
  retryAfterSeconds: number | null;
};

export type SkillsShResult<T> = {
  data: T;
  rateLimit: SkillsShRateLimit;
};

export class SkillsShApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
    public readonly retryAfterSeconds: number | null = null,
  ) {
    super(message);
    this.name = "SkillsShApiError";
  }
}

export class SkillsShConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SkillsShConfigurationError";
  }
}

type SkillsShClientOptions = {
  getToken: () => Promise<string | undefined>;
  fetchImpl?: typeof fetch;
  baseUrl?: string;
  timeoutMs?: number;
};

const DEFAULT_BASE_URL = "https://skills.sh/api/v1";
const DEFAULT_TIMEOUT_MS = 10_000;

function parseIntegerHeader(value: string | null): number | null {
  if (value === null || !/^\\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

function rateLimitFrom(response: Response): SkillsShRateLimit {
  return {
    limit: parseIntegerHeader(response.headers.get("X-RateLimit-Limit")),
    remaining: parseIntegerHeader(response.headers.get("X-RateLimit-Remaining")),
    resetSeconds: parseIntegerHeader(response.headers.get("X-RateLimit-Reset")),
    retryAfterSeconds: parseIntegerHeader(response.headers.get("Retry-After")),
  };
}

function validateSkillId(id: string): string[] {
  if (typeof id !== "string" || id.length > 300 || id.startsWith("/") || id.includes("\\\\") || id.includes("?") || id.includes("#")) {
    throw new TypeError("Invalid skills.sh skill id.");
  }
  const segments = id.split("/");
  if (segments.length < 2 || segments.some((part) => !part || part === "." || part === ".." || !/^[a-zA-Z0-9._-]+$/.test(part))) {
    throw new TypeError("Invalid skills.sh skill id.");
  }
  return segments;
}

export function createSkillsShClient(options: SkillsShClientOptions) {
  const fetchImpl = options.fetchImpl ?? fetch;
  const baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\\/$/, "");
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  if (!baseUrl.startsWith("https://")) {
    throw new SkillsShConfigurationError("skills.sh API base URL must use HTTPS.");
  }
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 60_000) {
    throw new SkillsShConfigurationError("skills.sh API timeout must be between 1 and 60000 ms.");
  }

  async function request<T>(path: string, query?: Record<string, string | number | undefined>): Promise<SkillsShResult<T>> {
    const token = await options.getToken();
    if (typeof token !== "string" || token.trim().length === 0) {
      throw new SkillsShConfigurationError("Missing Vercel OIDC token for skills.sh API access.");
    }

    const url = new URL(`${baseUrl}/${path.replace(/^\\//, "")}`);
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value !== undefined) url.searchParams.set(key, String(value));
    }

    let response: Response;
    try {
      response = await fetchImpl(url, {
        method: "GET",
        headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      if (error instanceof Error && error.name === "TimeoutError") {
        throw new SkillsShApiError("skills.sh API request timed out.", 503, "upstream_timeout");
      }
      throw new SkillsShApiError("Unable to reach skills.sh API.", 503, "upstream_unavailable");
    }

    const rateLimit = rateLimitFrom(response);
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      throw new SkillsShApiError("skills.sh API returned invalid JSON.", 503, "invalid_upstream_response", rateLimit.retryAfterSeconds);
    }

    if (!response.ok) {
      const payload = body && typeof body === "object" ? body as Record<string, unknown> : {};
      const code = typeof payload.error === "string" ? payload.error : "upstream_error";
      const message = typeof payload.message === "string" ? payload.message : "skills.sh API request failed.";
      throw new SkillsShApiError(message, response.status, code, rateLimit.retryAfterSeconds);
    }

    return { data: body as T, rateLimit };
  }

  return {
    list(params: { view?: "all-time" | "trending" | "hot"; page?: number; perPage?: number; source?: string } = {}) {
      if (params.page !== undefined && (!Number.isSafeInteger(params.page) || params.page < 0)) throw new TypeError("page must be a non-negative integer.");
      if (params.perPage !== undefined && (!Number.isSafeInteger(params.perPage) || params.perPage < 1 || params.perPage > 500)) throw new TypeError("perPage must be between 1 and 500.");
      if (params.source && params.view && params.view !== "all-time") throw new TypeError("source filtering is only supported with the all-time view.");
      return request<{ data: SkillsShSkill[]; pagination: { page: number; perPage: number; total: number; hasMore: boolean } }>(
        "skills",
        { view: params.view, page: params.page, per_page: params.perPage, source: params.source },
      );
    },

    search(params: { q: string; limit?: number; owner?: string }) {
      if (typeof params.q !== "string" || params.q.trim().length < 2) throw new TypeError("Search query must contain at least 2 characters.");
      if (params.limit !== undefined && (!Number.isSafeInteger(params.limit) || params.limit < 1 || params.limit > 200)) throw new TypeError("limit must be between 1 and 200.");
      return request<{ data: SkillsShSkill[]; query: string; searchType: "fuzzy" | "semantic" | string; count: number; durationMs: number }>(
        "skills/search",
        { q: params.q.trim(), limit: params.limit, owner: params.owner },
      );
    },

    curated() {
      return request<{ data: Array<{ owner: string; totalInstalls: number; featuredRepo: string; featuredSkill: string; skills: SkillsShSkill[] }>; totalOwners: number; totalSkills: number; generatedAt: string }>("skills/curated");
    },

    detail(id: string) {
      const segments = validateSkillId(id);
      return request<{ id: string; source: string; slug: string; installs: number; hash: string | null; files: Array<{ path: string; contents: string }> | null }>(
        `skills/${segments.map(encodeURIComponent).join("/")}`,
      );
    },

    audit(id: string) {
      const segments = validateSkillId(id);
      return request<{ id: string; source: string; slug: string; audits: SkillsShAudit[] }>(
        `skills/audit/${segments.map(encodeURIComponent).join("/")}`,
      );
    },
  };
}

/** Environment-backed client; reads the token on each request, never at module load. */
export function createSkillsShClientFromEnv() {
  if (typeof window !== "undefined") {
    throw new SkillsShConfigurationError("The skills.sh client is server-only.");
  }
  return createSkillsShClient({ getToken: async () => process.env.VERCEL_OIDC_TOKEN });
}
