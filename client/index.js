const fastify = require("fastify")({ logger: true });

fastify.get("/one", async (request, reply) => {
  reply.type("text/html");
  return '<html><h1>You are on page one</h1><p><a href="/two">Two</a></p><p><a href="/three">Three</a></p></html>';
});

fastify.get("/two", async (request, reply) => {
  reply.type("text/html");
  return '<html><h1>You are on page two</h1><p><a href="/one">One</a></p><p><a href="/three">Three</a></html>';
});

fastify.get("/three", async (request, reply) => {
  reply.type("text/html");
  return '<html><h1>You are on page three</h1><p><a href="/one">One</a></p><p><a href="/two">Two</a></html>';
});

const start = async () => {
  try {
    await fastify.listen({ port: 4000 });
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
