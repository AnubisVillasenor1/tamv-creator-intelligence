import { readFile, writeFile } from "node:fs/promises";

if (!process.argv.includes("--write")) {
  console.log("Dry run. Add --write to update the public OsoPanda1 snapshot from GitHub.");
}

const headers = { Accept: "application/vnd.github+json", "User-Agent": "TAMV-Catalog-Sync" };
async function getJson(url) {
  const response = await fetch(url, { headers, redirect: "error", signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`GitHub metadata request failed (${response.status})`);
  return response.json();
}
const profile = await getJson("https://api.github.com/users/OsoPanda1");
const repositories = [];
for (let page = 1; page <= 10; page += 1) {
  const batch = await getJson(`https://api.github.com/users/OsoPanda1/repos?per_page=100&page=${page}&sort=updated&type=owner`);
  repositories.push(...batch);
  if (batch.length < 100) break;
}
if (repositories.length !== profile.public_repos) throw new Error("Incomplete public repository snapshot");
const fields = ["name", "full_name", "html_url", "description", "language", "fork", "archived", "disabled", "visibility", "default_branch", "size", "stargazers_count", "watchers_count", "open_issues_count", "created_at", "updated_at", "pushed_at", "homepage", "topics"];
const normalized = repositories.map((repository) => ({
  ...Object.fromEntries(fields.map((field) => [field, repository[field]])),
  license: repository.license?.spdx_id ?? null,
})).sort((a, b) => b.pushed_at.localeCompare(a.pushed_at) || a.name.localeCompare(b.name));
const profilePath = new URL("../src/lib/osopanda-profile.json", import.meta.url);
const previousProfile = JSON.parse(await readFile(profilePath, "utf8"));
const nextProfile = {
  login: profile.login,
  name: profile.name ?? null,
  bio: profile.bio ?? null,
  blog: profile.blog ?? null,
  location: profile.location ?? null,
  public_repos: profile.public_repos,
  html_url: profile.html_url,
  snapshotAt: new Date().toISOString(),
  sources: previousProfile.sources,
};
if (process.argv.includes("--write")) {
  await writeFile(new URL("../src/lib/osopanda-repositories.json", import.meta.url), JSON.stringify(normalized, null, 2) + "\n");
  await writeFile(profilePath, JSON.stringify(nextProfile, null, 2) + "\n");
}
console.log(`Public snapshot ${process.argv.includes("--write") ? "updated" : "checked"}: ${normalized.length} repositories. Canonical source commits remain pinned.`);
