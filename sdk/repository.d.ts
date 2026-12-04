export declare const REPOSITORY_ADOPTION_POLICY: "tamv.repository-adoption.v1";
export type RepositoryAdoptionStatus = "candidate" | "review" | "reference" | "duplicate" | "empty" | "excluded";
export type RepositoryCapability = "governance-ai" | "research-knowledge" | "territory-community" | "education" | "creative-xr" | "institutional-docs" | "external-automation" | "excluded-automation" | "infrastructure" | "other";
export interface RepositoryAdoptionInput {
  name: string;
  description?: string | null;
  language?: string | null;
  license?: string | null;
  fork?: boolean;
  archived?: boolean;
  disabled?: boolean;
  size?: number;
  duplicateOf?: string;
}
export interface RepositoryAdoptionDecision {
  readonly policyVersion: typeof REPOSITORY_ADOPTION_POLICY;
  readonly status: RepositoryAdoptionStatus;
  readonly adoptable: boolean;
  readonly risk: string;
  readonly reasons: readonly string[];
  readonly requiredControls: readonly string[];
  readonly executionGranted: false;
}
export declare function evaluateRepositoryAdoption(input: RepositoryAdoptionInput): RepositoryAdoptionDecision;
export declare function classifyRepositoryCapability(input: Pick<RepositoryAdoptionInput, "name" | "description">): RepositoryCapability;
