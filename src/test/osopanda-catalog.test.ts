import { describe, expect, it } from "vitest";
import {
  ecosystemProfile,
  ecosystemRepositories,
  ecosystemSummary,
  filterEcosystemRepositories,
} from "@/lib/osopanda-catalog";

function repository(name: string) {
  const match = ecosystemRepositories.find((item) => item.name === name);
  if (!match) throw new Error(`Missing audited repository ${name}`);
  return match;
}

describe("OsoPanda public ecosystem catalog", () => {
  it("preserves the complete public snapshot without treating forks as original work", () => {
    expect(ecosystemRepositories).toHaveLength(145);
    expect(ecosystemProfile.public_repos).toBe(145);
    expect(ecosystemSummary.originals).toBe(105);
    expect(ecosystemSummary.forks).toBe(40);
    expect(ecosystemSummary.statuses.excluded).toBeGreaterThanOrEqual(40);
  });

  it("fails closed for forks, high-risk automation and missing licenses", () => {
    expect(repository("DogeRat").adoption.status).toBe("excluded");
    expect(repository("telegram-reverse-shell-lib").adoption.status).toBe("excluded");
    expect(repository("curso-musica-tamvonline").adoption.status).toBe("review");
    expect(repository("desarrollo-tamv-online-network").adoption.status).toBe("candidate");
    expect(repository("desarrollo-tamv-online-network").adoption.executionGranted).toBe(false);
  });

  it("filters by capability and adoption status without network access", () => {
    const matches = filterEcosystemRepositories({ query: "isabella", status: "review" });
    expect(matches.length).toBeGreaterThan(0);
    expect(matches.every((item) => item.adoption.status === "review")).toBe(true);
    expect(filterEcosystemRepositories({ capability: "education" }).length).toBeGreaterThan(0);
    expect(filterEcosystemRepositories({ query: "no-existe-este-repositorio" })).toHaveLength(0);
  });
});
