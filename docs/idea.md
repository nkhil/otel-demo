# OpenTelemetry POC — session-based tracing demo

## Goal

Build a proof of concept that traces a single user session across multiple
requests using OpenTelemetry + Jaeger, where the user is not logged in but a
`session.id` ties their requests together (even minutes apart over a ~2 hour
session).

## Architecture

Two Fastify apps:

```
browser ──► service ──► api ──► external API
              │            │
              └── 3 routes  └── 3 routes (one hits external)
```

- `service`: serves HTML, makes server-side HTTP calls to `api`. On first
  visit it generates a random `session.id`, stores it in a cookie (2h TTL), and
  reuses it on subsequent visits.
- `api`: 3 routes; one route calls an external API (e.g. jsonplaceholder).
- No database required.

## Key insight

Trace context propagates **automatically** across `browser → service → api →
external` via the W3C `traceparent` header once OTel instrumentation is loaded.
So all spans are already grouped into one trace per request.

We only need `session.id` as an attribute on the service's root span to group
*traces* by session in Jaeger. No baggage required for the POC (baggage is the
idiomatic upgrade path).

## Setup

### 1. Jaeger (all-in-one via Docker)

```bash
docker run --rm --name jaeger \
  -p 16686:16686 -p 4317:4317 -p 4318:4318 \
  jaegertracing/all-in-one:latest
```

- `16686` — UI
- `4317` — OTLP gRPC
- `4318` — OTLP HTTP

### 2. Dependencies (both apps)

```bash
npm i @opentelemetry/sdk-node \
      @opentelemetry/auto-instrumentations-node \
      @opentelemetry/exporter-trace-otlp-http \
      @opentelemetry/api \
      @fastify/cookie
```

### 3. Instrumentation bootstrap — `tracing.js` (identical in both apps)

```js
const { NodeSDK } = require('@opentelemetry/sdk-node');
const { OTLPTraceExporter } = require('@opentelemetry/exporter-trace-otlp-http');
const { getNodeAutoInstrumentations } = require('@opentelemetry/auto-instrumentations-node');

new NodeSDK({
  traceExporter: new OTLPTraceExporter(), // -> http://localhost:4318/v1/traces
  instrumentations: [getNodeAutoInstrumentations()],
}).start();
```

### 4. Run with env vars + preload

```bash
OTEL_SERVICE_NAME=service  node --require ./tracing.js server.js
OTEL_SERVICE_NAME=api      node --require ./tracing.js server.js
```

`--require ./tracing.js` **must** come before any `require('fastify')`, or spans
won't attach.

### 5. Create/stamp `session.id` on the service root span

```js
const { randomUUID } = require('node:crypto');
const { trace, context } = require('@opentelemetry/api');

// register @fastify/cookie first
await app.register(require('@fastify/cookie'));

app.addHook('onRequest', async (req, reply) => {
  let sid = req.cookies.session_id;
  if (!sid) {
    sid = randomUUID();
    reply.setCookie('session_id', sid, {
      path: '/',
      httpOnly: true,
      maxAge: 60 * 60 * 2, // 2 hours
    });
  }
  trace.getSpan(context.active())?.setAttribute('session.id', sid);
});
```

### 6. External API call from `api` (auto-propagates traceparent)

```js
app.get('/three', async () => {
  const r = await fetch('https://jsonplaceholder.typicode.com/posts/1');
  return r.json();
});
```

## Verify

1. Hit the routes a few times, spread minutes apart. The first request
   generates the `session_id` cookie; subsequent requests (using the cookie jar)
   reuse the same session:

   ```bash
   curl -c cookies.txt 'http://localhost:3000/one'       # sets session_id
   curl -b cookies.txt 'http://localhost:3000/two'       # reuses it
   curl -b cookies.txt 'http://localhost:3000/three'
   ```

2. Grab the generated session id from the cookie jar:

   ```bash
   grep session_id cookies.txt
   ```

3. Open Jaeger UI at `http://localhost:16686` → Search → Tags filter
   `session.id=<id-from-cookie>`.

4. Expect every trace for that session, each showing
   `service → api → external` spans.

## Gotchas

- Node ≥ 18 so global `fetch`/undici is instrumented by auto-instrumentations.
- Jaeger tag search is under the Tags field (JSON like `{"session.id":"abc"}`).
- Recent Jaeger versions expose the query API directly for programmatic access.

## Extensions

- Replace cookie-carried `session.id` with W3C baggage for cross-cutting context.
- Add span processors to copy baggage → span attributes automatically.
- Swap Jaeger for Tempo/Honeycomb/Datadog (same OTLP exporter).
- Add frontend OTel JS SDK for real browser spans (RUM).
