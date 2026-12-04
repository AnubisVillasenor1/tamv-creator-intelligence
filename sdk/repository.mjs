export const REPOSITORY_ADOPTION_POLICY = "tamv.repository-adoption.v1";

const REVIEWED_LICENSES = new Set([
  "MIT",
  "Apache-2.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "CC0-1.0",
  "GPL-2.0",
  "GPL-3.0",
  "AGPL-3.0",
  "Unlicense",
]);
const COPYLEFT_LICENSES = new Set(["GPL-2.0", "GPL-3.0", "AGPL-3.0"]);
const HIGH_RISK_REPOSITORY = /(?:dogerat|reverse-shell|scraper|adder|cloner|cracker|userbot|gban|banall|skynet-system|elterror)/i;
const CONTROLS = Object.freeze([
  "ownership-and-license",
  "source-and-dependency-review",
  "secret-scan",
  "privacy-and-consent",
  "provider-neutral-adapter",
  "sandboxed-tests",
  "human-approval",
  "traceable-release",
]);

/**
 * Classifies adoption readiness; it never grants permission or executes code.
 * Metadata alone cannot establish ownership, safety, truth or compatibility.
 */
export function evaluateRepositoryAdoption(input) {
  if (!input || typeof input.name !== "string" || !input.name.trim())
    throw new TypeError("A repository name is required");
  const name = input.name.trim();
  const reasons = [];
  const requiredControls = [...CONTROLS];
  let status = "review";
  let risk = "review";

  if (input.fork === true) {
    status = "excluded";
    risk = "third-party";
    reasons.push("fork-not-adopted");
    requiredControls.push("upstream-license-and-provenance");
  } else if (HIGH_RISK_REPOSITORY.test(name)) {
    status = "excluded";
    risk = "high";
    reasons.push("high-risk-automation-not-adopted");
    requiredControls.push("new-independent-security-review");
  } else if (input.archived === true || input.disabled === true) {
    status = "reference";
    risk = "inactive";
    reasons.push("inactive-repository");
  } else if (!Number.isFinite(input.size) || input.size <= 0) {
    status = "empty";
    risk = "none";
    reasons.push("empty-repository");
  } else if (typeof input.duplicateOf === "string" && input.duplicateOf.trim()) {
    status = "duplicate";
    risk = "review";
    reasons.push("duplicate-or-version");
    requiredControls.push("compare-with-canonical-source");
  } else if (input.language == null) {
    status = "reference";
    risk = "unknown";
    reasons.push("documentation-or-metadata-only");
  } else if (typeof input.license === "string" && REVIEWED_LICENSES.has(input.license)) {
    status = "candidate";
    risk = COPYLEFT_LICENSES.has(input.license) ? "copyleft-review" : "standard";
    reasons.push("candidate-for-governed-adaptation");
    if (COPYLEFT_LICENSES.has(input.license)) requiredControls.push("copyleft-compatibility");
  } else {
    status = "review";
    risk = "license-review";
    reasons.push(input.license === "NOASSERTION" ? "custom-license-review" : "license-not-declared");
    requiredControls.push("explicit-owner-authorization");
  }

  return Object.freeze({
    policyVersion: REPOSITORY_ADOPTION_POLICY,
    status,
    adoptable: status === "candidate",
    risk,
    reasons: Object.freeze(reasons),
    requiredControls: Object.freeze(requiredControls),
    executionGranted: false,
  });
}

export function classifyRepositoryCapability(input) {
  const value = `${input?.name ?? ""} ${input?.description ?? ""}`.toLowerCase();
  if (HIGH_RISK_REPOSITORY.test(value)) return "excluded-automation";
  if (/(?:isabella|gobernanza|governance|bookpi|trust|litle|hypercore|genesis|nexus|orchestrator)/.test(value)) return "governance-ai";
  if (/(?:investiga|research|open.science|citemesh|hcu|atlas|enciclopedia)/.test(value)) return "research-knowledge";
  if (/(?:rdm|real.del.monte|territor|turis|smart.city|nodo.cero)/.test(value)) return "territory-community";
  if (/(?:curso|campus|utamv|masterclass|academic|formacion|metodo)/.test(value)) return "education";
  if (/(?:music|m.sica|audio|song|dream|metaverso|xr|juegos|symbol)/.test(value)) return "creative-xr";
  if (/(?:web|institucional|documentacion|docs|compendio|trascendence)/.test(value)) return "institutional-docs";
  if (/(?:telegram|bot|instagram|facebook|ton\b)/.test(value)) return "external-automation";
  if (/(?:sdk|api|hub|weaver|core|infra|docker|server)/.test(value)) return "infrastructure";
  return "other";
}
