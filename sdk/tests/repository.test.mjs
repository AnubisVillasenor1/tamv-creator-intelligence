import assert from "node:assert/strict";
import test from "node:test";
import { evaluateRepositoryAdoption, classifyRepositoryCapability } from "../index.mjs";

const base = { name: "governance-example", language: "TypeScript", license: "Apache-2.0", fork: false, size: 100 };

test("an original licensed repository is a candidate, never an execution grant", () => {
  const result = evaluateRepositoryAdoption(base);
  assert.equal(result.status, "candidate");
  assert.equal(result.adoptable, true);
  assert.equal(result.executionGranted, false);
  assert.ok(result.requiredControls.includes("human-approval"));
});

test("forks are excluded even when the upstream license is permissive", () => {
  const result = evaluateRepositoryAdoption({ ...base, fork: true, license: "MIT" });
  assert.equal(result.status, "excluded");
  assert.equal(result.adoptable, false);
  assert.ok(result.reasons.includes("fork-not-adopted"));
});

test("high-risk remote access and automation repositories are excluded", () => {
  for (const name of ["DogeRat", "telegram-reverse-shell-lib", "SkyNet-Userbot", "Telegram-Adder-Scraper-Members"]) {
    const result = evaluateRepositoryAdoption({ ...base, name, license: null });
    assert.equal(result.status, "excluded");
    assert.equal(result.risk, "high");
  }
});

test("missing or custom licenses require explicit review", () => {
  assert.equal(evaluateRepositoryAdoption({ ...base, license: null }).status, "review");
  assert.equal(evaluateRepositoryAdoption({ ...base, license: "NOASSERTION" }).status, "review");
});

test("empty repositories and declared duplicates cannot be adopted", () => {
  assert.equal(evaluateRepositoryAdoption({ ...base, size: 0 }).status, "empty");
  const duplicate = evaluateRepositoryAdoption({ ...base, duplicateOf: "canonical-repository" });
  assert.equal(duplicate.status, "duplicate");
  assert.ok(duplicate.requiredControls.includes("compare-with-canonical-source"));
});

test("capability classification remains sector and provider neutral", () => {
  assert.equal(classifyRepositoryCapability({ name: "isabella-governance" }), "governance-ai");
  assert.equal(classifyRepositoryCapability({ name: "utamv-campus" }), "education");
  assert.equal(classifyRepositoryCapability({ name: "visita-real-del-monte" }), "territory-community");
});
