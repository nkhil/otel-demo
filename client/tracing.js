const { NodeSDK } = require("@opentelemetry/sdk-node");
const { OTLPTraceExporter } = require("@opentelemetry/exporter-trace-otlp-http");
const {
  getNodeAutoInstrumentations,
} = require("@opentelemetry/auto-instrumentations-node");
const {
  FastifyInstrumentation,
} = require("@opentelemetry/instrumentation-fastify");
const { resourceFromAttributes } = require("@opentelemetry/resources");
const { context, propagation } = require("@opentelemetry/api");

const sdk = new NodeSDK({
  resource: resourceFromAttributes({ "service.name": "client" }),
  traceExporter: new OTLPTraceExporter(),
  instrumentations: [
    getNodeAutoInstrumentations({
      "@opentelemetry/instrumentation-undici": {
        startSpanHook: () => {
          const sessionId = propagation
            .getBaggage(context.active())
            ?.getEntry("session.id")?.value;
          return sessionId ? { "session.id": sessionId } : undefined;
        },
      },
    }),
    new FastifyInstrumentation(),
  ],
});

sdk.start();

process.on("SIGTERM", async () => {
  try {
    await sdk.shutdown();
  } finally {
    process.exit(0);
  }
});
