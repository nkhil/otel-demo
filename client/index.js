const fastify = require("fastify")({ logger: true });
const path = require("path");
const crypto = require("crypto");
const { nextPage } = require("./util");

const SESSION_COOKIE_NAME = process.env.SESSION_COOKIE_NAME || "sessionId";
const SESSION_COOKIE_MAX_AGE = Number(process.env.SESSION_COOKIE_MAX_AGE || 120);
const SESSION_COOKIE_SECURE = false;

const SESSION_ID_CHARSET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

function generateSessionId() {
  let id = "";
  for (let i = 0; i < 5; i++) {
    id += SESSION_ID_CHARSET[crypto.randomInt(0, SESSION_ID_CHARSET.length)];
  }
  return id;
}

function getCookie(request, name) {
  const header = request.headers.cookie;
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return undefined;
}

fastify.addHook("onRequest", async (request, reply) => {
  if (getCookie(request, SESSION_COOKIE_NAME)) return;
  const id = generateSessionId();
  const cookie = [
    `${SESSION_COOKIE_NAME}=${id}`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/",
    `Max-Age=${SESSION_COOKIE_MAX_AGE}`,
    SESSION_COOKIE_SECURE ? "Secure" : "",
  ]
    .filter(Boolean)
    .join("; ");
  reply.header("Set-Cookie", cookie);
});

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
  const { page } = request.params;
  try {
    await fetch(`http://localhost:4001/${page}`);
  } catch (err) {
    request.log.error(err, "backend call failed");
  }
  reply.redirect(nextPage(page), 302);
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
