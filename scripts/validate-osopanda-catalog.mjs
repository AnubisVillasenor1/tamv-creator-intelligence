import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { evaluateRepositoryAdoption } from "../sdk/repository.mjs";

const repositories = JSON.parse(await readFile(new URL("../src/lib/osopanda-repositories.json", import.meta.url), "utf8"));
const profile = JSON.parse(await readFile(new URL("../src/lib/osopanda-profile.json", import.meta.url), "utf8"));

assert.equal(repositories.length, 145, "The audited snapshot must contain all 145 public repositories");
assert.equal(profile.public_repos, repositories.length, "Profile and repository counts must match");
assert.equal(new Set(repositories.map((repository) => repository.full_name)).size, repositories.length, "Repository names must be unique");
assert.equal(repositories.filter((repository) => repository.fork).length, 40, "The snapshot must preserve all 40 forks as excluded metadata");

for (const repository of repositories) {
  assert.equal(repository.full_name, `OsoPanda1/${repository.name}`);
  assert.match(repository.html_url, /^https:\/\/github\.com\/OsoPanda1\//);
  assert.ok(Number.isFinite(repository.size) && repository.size >= 0);
  const decision = evaluateRepositoryAdoption(repository);
  assert.equal(decision.executionGranted, false);
  if (repository.fork) assert.equal(decision.status, "excluded");
}
for (const committractive of Object.values(profile.sources))
  assert.match(committractive, /^[a-f0-9]{40}$/, "Canonical sources must be pinned to full commits");

console.log(`TAMV ecosystem catalog valid: ${repositories.length} repositories, ${repositories.filter((repository) => !repository.fork).length} originals, 40 forks.`);
