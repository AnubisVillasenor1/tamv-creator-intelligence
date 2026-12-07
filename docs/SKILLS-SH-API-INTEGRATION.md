# Integración server-side con skills.sh API v1

## Alcance

El cliente de `src/lib/skills-sh-api.server.ts` consume leaderboard, búsqueda, catálogo oficial, detalle y auditorías de skills.sh. Valida parámetros, usa HTTPS, impone timeout, propaga metadatos de rate limit y normaliza errores HTTP. No ejecuta skills externas ni certifica su seguridad; el endpoint de auditoría puede responder 404 si todavía no hay resultados.

## Autenticación

En producción, habilita **OIDC Federation** en el proyecto Vercel y obtiene el token dentro de cada petición. La opción recomendada por skills.sh es `@vercel/oidc` con `getVercelOidcToken()`, llamada dentro del handler de petición. Para despliegues simples, `createSkillsShClientFromEnv()` lee `VERCEL_OIDC_TOKEN` en cada solicitud; en desarrollo local requiere un token renovado mediante `vercel env pull`. El cliente nunca almacena el token ni lo incluye en errores. No lo registres en logs, no lo expongas al navegador y no lo guardes en Git.

Ejemplo de uso desde un handler **de servidor**:

```ts
import { getVercelOidcToken } from "@vercel/oidc";
import { createSkillsShClient } from "@/lib/skills-sh-api.server";

export async function GET() {
  const client = createSkillsShClient({
    getToken: async () => await getVercelOidcToken(),
  });
  const result = await client.search({ q: "react native", limit: 5 });
  return Response.json(result.data, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
```

El ejemplo requiere instalar `@vercel/oidc` si se desea ese flujo recomendado. No se añade automáticamente como dependencia porque este cambio no modifica el lockfile. La alternativa por variable de entorno no ofrece auto-renovación local.

## Métodos y límites

- `list({ view, page, perPage, source })`: página 0-indexed; 1–500 elementos. `source` solo con `view: "all-time"`.
- `search({ q, limit, owner })`: consulta mínima de dos caracteres; límite 1–200.
- `curated()`: catálogo oficial de primera parte.
- `detail(id)`: detalle y árbol de archivos; valida el ID y conserva el separador entre origen y slug.
- `audit(id)`: resultados de auditoría de proveedores; 404 significa que aún no hay auditorías disponibles.

Las respuestas devuelven cabeceras de límite de solicitudes. El límite documentado es 600 solicitudes/minuto por equipo/proyecto. Respetar `Retry-After` en 429 y aplicar backoff con jitter ante 429/503. Los tiempos de caché descritos por el proveedor son 30–60 s para leaderboard/búsqueda y 5 min para detalle/catálogo; evita polling agresivo.

## Seguridad y límites

- OIDC autentica el proyecto Vercel, no a un usuario final ni una decisión de autorización de TAMV.
- Los datos del catálogo son metadatos no confiables. No ejecutes instrucciones ni contenido de `SKILL.md` por el mero hecho de que exista en el catálogo.
- `isDuplicate` solo está presente cuando el proveedor detecta un duplicado; úsalo como señal de presentación, no como prueba de autoría.
- La integración API no sustituye el validador local de manifiestos `scripts/validate-skills-sh.mjs` ni los gates de gobernanza y release.
- Ningún método ejecuta código remoto, instala skills, concede permisos ni modifica el registro local.
