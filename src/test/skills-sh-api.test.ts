import { afterEach, describe, expect, it, vi } from "vitest";
import { createSkillsShClient, SkillsShApiError, SkillsShConfigurationError } from "@/lib/skills-sh-api.server";

const response = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

afterEach(() => vi.restoreAllMocks());

describe("skills.sh API client", () => {
  it("requests the leaderboard with a bearer token and returns rate-limit metadata", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(response(
      { data: [], pagination: { page: 0, perPage: 10, total: 0, hasMore: false } },
      200,
      { "X-RateLimit-Limit": "600", "X-RateLimit-Remaining": "599", "X-RateLimit-Reset": "17" },
    ));
    const client = createSkillsShClient({ getToken: async () => "test-token", fetchImpl });

    const result = await client.list({ view: "trending", perPage: 10 });

    expect(fetchImpl).toHaveBeenCalledOnce();
    const [url, init] = fetchImpl.mock.calls[0];
    expect(String(url)).toContain("/api/v1/skills?view=trending&per_page=10");
    expect(new Headers(init?.headers).get("authorization")).toBe("Bearer test-token");
    expect(result.rateLimit).toEqual({ limit: 600, remaining: 599, resetSeconds: 17, retryAfterSeconds: null });
  });

  it("does not send requests without a token", async () => {
    const fetchImpl = vi.fn<typeof fetch>();
    const client = createSkillsShClient({ getToken: async () => undefined, fetchImpl });
    await expect(client.curated()).rejects.toBeInstanceOf(SkillsShConfigurationError);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("validates search and pagination before network access", async () => {
    const fetchImpl = vi.fn<typeof fetch>();
    const client = createSkillsShClient({ getToken: async () => "test-token", fetchImpl });
    expect(() => client.search({ q: " " })).toThrow(/at least 2 characters/);
    expect(() => client.list({ page: -1 })).toThrow(/non-negative integer/);
    expect(() => client.list({ perPage: 501 })).toThrow(/between 1 and 500/);
    expect(() => client.list({ source: "owner/repo", view: "hot" })).toThrow(/all-time view/);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("encodes skill IDs by segment and supports nested GitHub sources", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(response({ id: "vercel-labs/skills/find-skills", audits: [] }));
    const client = createSkillsShClient({ getToken: async () => "test-token", fetchImpl });
    await client.audit("vercel-labs/skills/find-skills");
    expect(String(fetchImpl.mock.calls[0][0])).toContain("/api/v1/skills/audit/vercel-labs/skills/find-skills");
    expect(() => client.detail("../secret")).toThrow(/Invalid skills.sh skill id/);
  });

  it("normalizes rate limiting and upstream API errors without exposing the token", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(response(
      { error: "rate_limited", message: "Too many requests." },
      429,
      { "Retry-After": "30" },
    ));
    const client = createSkillsShClient({ getToken: async () => "never-log-this", fetchImpl });
    try {
      await client.search({ q: "react" });
      throw new Error("Expected request to fail");
    } catch (error) {
      expect(error).toBeInstanceOf(SkillsShApiError);
      expect(error).toMatchObject({ status: 429, code: "rate_limited", retryAfterSeconds: 30 });
      expect((error as Error).message).not.toContain("never-log-this");
    }
  });

  it("rejects insecure API origins and invalid timeouts", () => {
    expect(() => createSkillsShClient({ getToken: async () => "x", baseUrl: "http://skills.sh/api/v1" })).toThrow(/HTTPS/);
    expect(() => createSkillsShClient({ getToken: async () => "x", timeoutMs: 0 })).toThrow(/timeout/);
  });
});
