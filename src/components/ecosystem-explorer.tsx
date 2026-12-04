import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Braces,
  ExternalLink,
  FileCheck2,
  GitFork,
  Github,
  Network,
  Search,
  ShieldCheck,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  canonicalSources,
  ecosystemProfile,
  ecosystemSemantics,
  ecosystemSummary,
  filterEcosystemRepositories,
} from "@/lib/osopanda-catalog";
import type { RepositoryAdoptionStatus } from "../../sdk/repository.mjs";

const statusLabels: Record<"all" | RepositoryAdoptionStatus, string> = {
  all: "Todos los estados",
  candidate: "Candidatos",
  review: "Revisión de licencia",
  reference: "Referencias",
  duplicate: "Duplicados o variantes",
  empty: "Vacíos",
  excluded: "Excluidos",
};
const capabilityLabels: Record<string, string> = {
  all: "Todas las capacidades",
  "governance-ai": "IA y gobernanza",
  "research-knowledge": "Investigación y conocimiento",
  "territory-community": "Territorio y comunidad",
  education: "Educación",
  "creative-xr": "Creatividad y XR",
  "institutional-docs": "Institucional y documentación",
  infrastructure: "Infraestructura",
  "external-automation": "Automatización externa",
  "excluded-automation": "Automatización excluida",
  other: "Otros",
};
const sdkExample = `import { evaluateRepositoryAdoption } from '@tamv/governance-sdk';

const decision = evaluateRepositoryAdoption(repository);
// candidate ≠ autorización: executionGranted siempre es false.
if (decision.adoptable) await requestHumanReview(decision);`;

export function EcosystemExplorer() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | RepositoryAdoptionStatus>("all");
  const [capability, setCapability] = useState("all");
  const [visible, setVisible] = useState(24);
  const filtered = useMemo(
    () => filterEcosystemRepositories({ query, status, capability }),
    [query, status, capability],
  );
  const resetVisible = () => setVisible(24);

  return (
    <div className="space-y-8 pb-16">
      <section className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 md:p-10">
        <div className="pointer-events-none absolute inset-y-0 right-0 w-1/2 bg-[radial-gradient(circle_at_center,var(--accent),transparent_68%)] opacity-60" />
        <div className="relative max-w-3xl space-y-5">
          <span className="eyebrow">GITHUB ECOSYSTEM / OSOPANDA1</span>
          <h1 className="text-4xl font-semibold leading-tight md:text-6xl">
            Un perfil. Un ecosistema <span className="text-primary">gobernado.</span>
          </h1>
          <p className="max-w-2xl text-sm leading-7 text-muted-foreground md:text-base">
            Explora los 145 repositorios públicos de TAMV ONLINE ENTERPRISE con criterios comunes de
            procedencia, licencia, riesgo y adopción. Cada proyecto conserva su sector y proveedor.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <a href="#repositorios">Explorar repositorios <ArrowRight /></a>
            </Button>
            <Button variant="outline" asChild>
              <Link to="/sdk">Integrar el SDK <Braces /></Link>
            </Button>
          </div>
        </div>
      </section>

      <section aria-label="Resumen del ecosistema" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Repositorios públicos", value: ecosystemSummary.total, icon: Github },
          { label: "Proyectos originales", value: ecosystemSummary.originals, icon: FileCheck2 },
          { label: "Forks identificados", value: ecosystemSummary.forks, icon: GitFork },
          { label: "Candidatos gobernados", value: ecosystemSummary.statuses.candidate, icon: ShieldCheck },
        ].map((metric) => (
          <article key={metric.label} className="rounded-xl border border-border bg-card p-5">
            <metric.icon className="mb-5 size-5 text-primary" aria-hidden="true" />
            <strong className="block text-3xl font-semibold">{metric.value}</strong>
            <span className="text-xs text-muted-foreground">{metric.label}</span>
          </article>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.2fr_.8fr]">
        <article className="rounded-xl border border-border bg-card p-6">
          <div className="mb-5 flex items-center gap-3">
            <Network className="size-5 text-primary" />
            <div>
              <span className="eyebrow">FUENTES CANÓNICAS FIJADAS</span>
              <h2 className="text-xl font-semibold">Procedencia antes que copia</h2>
            </div>
          </div>
          <div className="space-y-4">
            {canonicalSources.map((source) => (
              <div key={source.repository} className="rounded-lg border border-border bg-background p-4">
                <a
                  className="font-mono text-sm text-primary hover:underline"
                  href={`${ecosystemProfile.html_url}/${source.repository}/tree/${source.commit}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {source.repository}
                </a>
                <p className="mt-2 text-xs leading-6 text-muted-foreground">{source.outcome}</p>
                <code className="mt-2 block truncate text-[11px] text-muted-foreground">{source.commit}</code>
              </div>
            ))}
          </div>
        </article>
        <article className="rounded-xl border border-border bg-card p-6">
          <div className="mb-4 flex items-center gap-3">
            <Braces className="size-5 text-primary" />
            <h2 className="text-xl font-semibold">Control en tu proyecto</h2>
          </div>
          <pre className="code-block whitespace-pre-wrap text-xs">{sdkExample}</pre>
          <Button variant="outline" className="mt-4 w-full" asChild>
            <a href="/api/public/tamv/ecosystem?limit=5" target="_blank" rel="noreferrer">
              Probar API pública <ExternalLink />
            </a>
          </Button>
        </article>
      </section>

      <div className="notice-band" role="note">
        <AlertTriangle size={18} />
        <span>{ecosystemSemantics} Los repositorios privados no están incluidos hasta su importación autorizada.</span>
      </div>

      <section id="repositorios" className="space-y-5 scroll-mt-24">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="eyebrow">REGISTRO DE ADOPCIÓN</span>
            <h2 className="text-2xl font-semibold">Todos los repositorios, sin afirmaciones infladas</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Instantánea: {new Date(ecosystemProfile.snapshotAt).toLocaleString("es-MX", { timeZone: "UTC" })} UTC
            </p>
          </div>
          <span className="text-sm text-muted-foreground">{filtered.length} resultados</span>
        </div>
        <div className="grid gap-3 rounded-xl border border-border bg-card p-4 lg:grid-cols-[1fr_220px_240px]">
          <label className="relative">
            <span className="sr-only">Buscar repositorios</span>
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => { setQuery(event.target.value); resetVisible(); }}
              placeholder="Buscar por nombre, descripción o lenguaje"
              className="pl-9"
            />
          </label>
          <label>
            <span className="sr-only">Filtrar por estado</span>
            <select
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              value={status}
              onChange={(event) => { setStatus(event.target.value as "all" | RepositoryAdoptionStatus); resetVisible(); }}
            >
              {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label>
            <span className="sr-only">Filtrar por capacidad</span>
            <select
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              value={capability}
              onChange={(event) => { setCapability(event.target.value); resetVisible(); }}
            >
              {Object.entries(capabilityLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.slice(0, visible).map((repository) => (
            <article key={repository.full_name} className="flex min-h-64 flex-col rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary">
              <div className="mb-4 flex items-start justify-between gap-3">
                <Github className="size-5 shrink-0 text-primary" />
                <Badge variant={repository.adoption.status === "excluded" ? "destructive" : repository.adoption.status === "candidate" ? "default" : "secondary"}>
                  {statusLabels[repository.adoption.status]}
                </Badge>
              </div>
              <h3 className="break-words font-mono text-sm font-semibold">{repository.name}</h3>
              <p className="mt-3 line-clamp-3 text-xs leading-5 text-muted-foreground">
                {repository.description || "Sin descripción pública; la revisión de contenido sigue siendo necesaria."}
              </p>
              <div className="mt-4 flex flex-wrap gap-2 text-[11px] text-muted-foreground">
                <span className="rounded-full border border-border px-2 py-1">{capabilityLabels[repository.capability]}</span>
                <span className="rounded-full border border-border px-2 py-1">{repository.language ?? "Documentación"}</span>
                <span className="rounded-full border border-border px-2 py-1">{repository.license ?? "Sin licencia declarada"}</span>
              </div>
              <div className="mt-auto flex items-end justify-between gap-3 pt-5">
                <span className="text-[11px] text-muted-foreground">Actualizado {repository.pushed_at.slice(0, 10)}</span>
                <Button variant="ghost" size="icon" asChild>
                  <a href={repository.html_url} target="_blank" rel="noreferrer" aria-label={`Abrir ${repository.name} en GitHub`}>
                    <ExternalLink />
                  </a>
                </Button>
              </div>
            </article>
          ))}
        </div>
        {filtered.length === 0 && (
          <div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
            No hay repositorios que coincidan con estos filtros.
          </div>
        )}
        {visible < filtered.length && (
          <div className="text-center">
            <Button variant="outline" onClick={() => setVisible((current) => current + 24)}>
              Mostrar 24 más <ArrowRight />
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
