import { createFileRoute } from "@tanstack/react-router";
import { EcosystemExplorer } from "@/components/ecosystem-explorer";

export const Route = createFileRoute("/ecosystem")({
  head: () => ({
    meta: [
      { title: "Ecosistema GitHub gobernado · TAMV" },
      {
        name: "description",
        content: "Explora 145 repositorios públicos de OsoPanda1 con clasificación de licencias, procedencia, riesgo y adopción TAMV.",
      },
      { property: "og:title", content: "Ecosistema GitHub gobernado · TAMV" },
      { property: "og:description", content: "Un inventario público con controles de adopción, sin ejecutar código ni confundir catálogo con certificación." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EcosystemExplorer,
});
