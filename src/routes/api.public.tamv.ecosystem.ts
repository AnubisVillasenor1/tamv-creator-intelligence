import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  ecosystemProfile,
  ecosystemSemantics,
  ecosystemSummary,
  filterEcosystemRepositories,
} from "@/lib/osopanda-catalog";

const querySchema = z.object({
  q: z.string().trim().max(100).optional(),
  status: z.enum(["all", "candidate", "review", "reference", "duplicate", "empty", "excluded"]).default("all"),
  capability: z.string().trim().max(60).default("all"),
  limit: z.coerce.number().int().min(1).max(50).default(25),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
});
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Accept",
  "Cache-Control": "public, max-age=300",
  "X-Content-Type-Options": "nosniff",
};

export const Route = createFileRoute("/api/public/tamv/ecosystem")({
  server: {
    handlers: {
      GET: ({ request }) => {
        const params = new URL(request.url).searchParams;
        const parsed = querySchema.safeParse({
          ...(params.has("q") ? { q: params.get("q") } : {}),
          status: params.get("status") ?? "all",
          capability: params.get("capability") ?? "all",
          limit: params.get("limit") ?? "25",
          offset: params.get("offset") ?? "0",
        });
        if (!parsed.success)
          return Response.json({ error: "Parámetros de consulta inválidos." }, { status: 400, headers });
        const matches = filterEcosystemRepositories({
          ...(parsed.data.q === undefined ? {} : { query: parsed.data.q }),
          status: parsed.data.status,
          capability: parsed.data.capability,
        });
        return Response.json(
          {
            schema: "tamv.ecosystem.catalog.v1",
            source: ecosystemProfile.html_url,
            snapshotAt: ecosystemProfile.snapshotAt,
            semantics: ecosystemSemantics,
            summary: ecosystemSummary,
            total: matches.length,
            offset: parsed.data.offset,
            limit: parsed.data.limit,
            repositories: matches.slice(parsed.data.offset, parsed.data.offset + parsed.data.limit),
          },
          { headers },
        );
      },
      OPTIONS: () => new Response(null, { status: 204, headers }),
    },
  },
});
