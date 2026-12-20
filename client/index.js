const fastify = require("fastify")({ logger: true });
const path = require("path");
const { nextPage } = require("./util");

fastify.register(require("@fastify/formbody"));

fastify.register(require("@fastify/view"), {
  engine: { nunjucks: require("nunjucks") },
  templates: path.join(__dirname, "templates"),
});

fastify.get("/one", (request, reply) => {
  return reply.view("page.njk", { page: "one" });
});

fastify.get("/two", (request, reply) => {
  return reply.view("page.njk", { page: "two" });
});

fastify.get("/three", (request, reply) => {
  return reply.view("page.njk", { page: "three" });
});

fastify.post("/:page/submit", async (request, reply) => {
  const next = nextPage(request.params.page);
  reply.redirect(next, 302);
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
