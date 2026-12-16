import assert from "node:assert/strict";
import test from "node:test";
import * as sdk from "../index.mjs";

// Regression guard: the public entry point must expose every symbol that the
// governance implementation, its types and the application import. A previous
// rename in index.mjs broke the Vite/Rollup build with MISSING_EXPORT because
// this contract was not asserted directly.
test("the SDK index re-exports the documented permit governance API", () => {
  assert.equal(typeof sdk.evaluateExecutionPermit, "function");
  assert.equal(typeof sdk.createPermitGovernance, "function");
  assert.equal(sdk.PERMIT_POLICY_VERSION, "tamv.execution-permit.v1");
});

test("the SDK index re-exports the documented repository adoption API", () => {
  assert.equal(typeof sdk.evaluateRepositoryAdoption, "function");
  assert.equal(typeof sdk.classifyRepositoryCapability, "function");
  assert.equal(sdk.REPOSITORY_ADOPTION_POLICY, "tamv.repository-adoption.v1");
});
