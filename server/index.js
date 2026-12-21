require("./tracing");

const fastify = require("fastify")({ logger: true });
const { trace, context, propagation } = require("@opentelemetry/api");
const { checkCommonPassword } = require("./database");

fastify.register(require("@fastify/cors"), {
  origin: "http://localhost:4000",
});

fastify.addHook("onRequest", async (request, reply) => {
  const sessionId = propagation
    .getBaggage(context.active())
    ?.getEntry("session.id")?.value;
  if (sessionId) {
    trace.getActiveSpan()?.setAttribute("session.id", sessionId);
  }
});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const DELAY_MS = Number(process.env.DELAY_MS || 2000);

const oneHandler = async (request, reply) => {
  await wait(DELAY_MS);
  reply.code(201);
  return { ok: true };
};

const twoHandler = async (request, reply) => {
  const malformedStr = "{ foo: bar";
  JSON.parse(malformedStr);
  reply.code(201);
  return { ok: true };
};

const threeHandler = async (request, reply) => {
  await wait(DELAY_MS);
  reply.code(201);
  return { ok: true };
};

const emailCheckHandler = async (request, reply) => {
  await wait(DELAY_MS);
  reply.code(201);
  return { ok: true };
}

const passwordCheckhandler = async (request, reply) => {
  await wait(DELAY_MS);
  checkCommonPassword();
  reply.code(201);
  return { ok: true };
}
const verifyCodeHandler = async (request, reply) => {
  await wait(DELAY_MS);
  reply.code(201);
  return { ok: true };
}

fastify.get("/one", oneHandler);
fastify.get("/two", twoHandler);
fastify.get("/three", threeHandler);

fastify.post("/check-email", emailCheckHandler);
fastify.post("/check-password", passwordCheckhandler);
fastify.post("/verify-code", verifyCodeHandler);

const start = async () => {
  try {
    await fastify.listen({ port: 4001 });
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
