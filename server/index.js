const fastify = require("fastify")({ logger: true });

fastify.register(require("@fastify/cors"), {
  origin: "http://localhost:4000",
});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const handler = async (request, reply) => {
  await wait(2000);
  reply.code(201);
  return { ok: true };
};

fastify.get("/one", handler);
fastify.get("/two", handler);
fastify.get("/three", handler);

const start = async () => {
  try {
    await fastify.listen({ port: 4001 });
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
