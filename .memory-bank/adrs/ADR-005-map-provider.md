---
description: "ADR-005: MapLibre tile/style provider and fallback behavior for MVP."
status: active
owner: architecture
last_updated: 2026-04-28
source_of_truth:
  - .memory-bank/adrs/ADR-005-map-provider.md
  - .memory-bank/features/FT-002-map-presence.md
  - doc/ARCHITECTURE.md
---
# ADR-005: Map Provider For MapLibre MVP

## ADR Status
accepted

## Context
FT-002 requires a Telegram Mini App map-first experience with MapLibre rendering, status beams and nearby characters. The map must work under mobile Telegram WebView constraints: limited device resources, possible WebGL issues, network latency, strict HTTPS/CORS requirements and provider tile/style failures.

The product's geo/social rules are sensitive. ADR-003 already states that backend/PostGIS is authoritative for exact geo and social-action rules. Therefore the map provider can supply only rendering inputs; it must not become a source of domain truth.

## Decision
For MVP, the Mini App uses MapLibre GL JS with a project-owned minimal style JSON loaded from the Synaps application origin. That style references a deployment-configured, MapLibre-compatible HTTPS tile/style provider.

The default MVP provider approach is MapTiler Cloud compatible tiles/styles for deployed environments, configured as replaceable infrastructure. Local development and deterministic e2e tests may use a local/static MapLibre style fixture or network stub instead of external tiles.

Provider keys, if used, are client-exposed public map keys only and must be origin/referrer restricted at the provider. They must not be treated as backend secrets and must not unlock domain data.

Map provider responsibilities are limited to:
- base map tiles and style assets;
- rendering support for MapLibre;
- non-authoritative viewport presentation.

Map provider responsibilities explicitly exclude:
- character visibility decisions;
- `display_location` redaction or `verified_location` calculation;
- exact-action authorization;
- district, glade, spot, friendship or family proximity rules;
- retention, audit, moderation or privacy policy decisions.

## Fallback Behavior
If MapLibre cannot initialize, WebGL is unavailable, the style fails to load, tiles time out, or Telegram WebView/mobile constraints make the map unstable, the Mini App must degrade rendering without weakening backend rules.

Fallback behavior for MVP:
- show a safe user-facing map-unavailable state with retry guidance;
- keep location permission/report flows and backend validation unchanged where the surrounding flow requires them;
- never authorize exact actions from client-side map state;
- if backend nearby-character data is available, show only privacy-safe textual/list previews that follow FT-002 redaction rules;
- do not expose raw `verified_location` or provider diagnostic details in UI/errors;
- allow retry/reload of the MapLibre renderer when network/WebView state recovers.

Partial tile failures may keep MapLibre running with already loaded safe overlays, but user actions that depend on exact geo still require backend-verified decisions. A degraded or blank base map is a UX problem, not a domain authorization path.

## Consequences
- `TASK-FT002-003` can implement MapLibre UI against a project-owned style URL plus configurable provider endpoint/key.
- Tests should stub or fixture style/tile loading for deterministic e2e and mobile smoke checks.
- Runtime code must keep map provider adapters in frontend/platform map integration or thin infrastructure helpers, not in `map-presence` domain.
- Domain code remains provider-agnostic and must not branch on MapTiler, MapLibre, tile ids or provider response metadata.
- Provider outages degrade the visual map but do not change visibility, redaction, limit/order, geo validation or exact-action behavior.

## Alternatives
- Use provider-hosted style URL directly as the application contract: rejected because a project-owned style URL gives better control over fallback, CSP/CORS, provider replacement and test fixtures.
- Use Google Maps or Yandex Maps SDK as the domain map foundation: rejected for MVP because the project already targets MapLibre and must keep provider details outside domain rules.
- Use public OpenStreetMap tiles directly in production: rejected as the MVP default because public tile usage policies are unsuitable for uncontrolled production app traffic; acceptable only for local/manual experiments if policy-compliant.
- Block the product when tiles fail: rejected because tile availability must degrade rendering, not backend geo/social rules.
