import profileSnapshot from "./osopanda-profile.json";
import repositorySnapshot from "./osopanda-repositories.json";
import { classifyRepositoryCapability, evaluateRepositoryAdoption } from "../../sdk/repository.mjs";
import type { RepositoryAdoptionStatus } from "../../sdk/repository.mjs";

const duplicateSources: Record<string, string> = {
  "repo-docs-hub-9675bd6d": "repo-docs-hub",
};

export const ecosystemProfile = profileSnapshot;
export const ecosystemSemantics =
  "Inventario de metadatos públicos, no certificación ni ejecución. La adopción de código exige licencia, procedencia, revisión de seguridad, pruebas y aprobación humana.";

export const ecosystemRepositories = repositorySnapshot.map((repository) => {
  const duplicateOf = duplicateSources[repository.name];
  return {
    ...repository,
    capability: classifyRepositoryCapability(repository),
    adoption: evaluateRepositoryAdoption({
      ...repository,
      ...(duplicateOf ? { duplicateOf } : {}),
    }),
  };
});

export type EcosystemRepository = (typeof ecosystemRepositories)[number];

export const ecosystemSummary = (() => {
  const statuses: Record<RepositoryAdoptionStatus, number> = {
    candidate: 0,
    review: 0,
    reference: 0,
    duplicate: 0,
    empty: 0,
    excluded: 0,
  };
  const capabilities: Record<string, number> = {};
  for (const repository of ecosystemRepositories) {
    statuses[repository.adoption.status] += 1;
    capabilities[repository.capability] = (capabilities[repository.capability] ?? 0) + 1;
  }
  return {
    total: ecosystemRepositories.length,
    originals: ecosystemRepositories.filter((repository) => !repository.fork).length,
    forks: ecosystemRepositories.filter((repository) => repository.fork).length,
    statuses,
    capabilities,
  };
})();

export const canonicalSources = [
  {
    repository: "desarrollo-tamv-online-network",
    commit: profileSnapshot.sources["desarrollo-tamv-online-network"],
    outcome: "Registro ETIA, procedencia y gates adaptados al catálogo; la aplicación Next.js no sustituye TanStack.",
  },
  {
    repository: "ISABELLA-VERSION-TERMINUS-V6",
    commit: profileSnapshot.sources["ISABELLA-VERSION-TERMINUS-V6"],
    outcome: "Controles de gobernanza comparados con el núcleo existente; ejecución externa no heredada.",
  },
  {
    repository: "OsoPanda1",
    commit: profileSnapshot.sources.OsoPanda1,
    outcome: "Propósito institucional y metadatos públicos incorporados al explorador.",
  },
] as const;

export function filterEcosystemRepositories({
  query = "",
  status = "all",
  capability = "all",
}: {
  query?: string;
  status?: "all" | RepositoryAdoptionStatus;
  capability?: string;
} = {}) {
  const normalized = query.trim().toLocaleLowerCase("es");
  return ecosystemRepositories.filter((repository) => {
    const matchesQuery =
      !normalized ||
      `${repository.name} ${repository.description ?? ""} ${repository.language ?? ""}`
        .toLocaleLowerCase("es")
        .includes(normalized);
    return (
      matchesQuery &&
      (status === "all" || repository.adoption.status === status) &&
      (capability === "all" || repository.capability === capability)
    );
  });
}
