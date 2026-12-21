require("./tracing");

const fastify = require("fastify")({ logger: true });
const path = require("path");
const crypto = require("crypto");
const { trace, context, propagation } = require("@opentelemetry/api");
const { nextPage } = require("./util");
const { BackendClient } = require("./server-client");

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
  let sessionId = getCookie(request, SESSION_COOKIE_NAME);
  if (!sessionId) {
    sessionId = generateSessionId();
    const cookie = [
      `${SESSION_COOKIE_NAME}=${sessionId}`,
      "HttpOnly",
      "SameSite=Lax",
      "Path=/",
      `Max-Age=${SESSION_COOKIE_MAX_AGE}`,
      SESSION_COOKIE_SECURE ? "Secure" : "",
    ]
      .filter(Boolean)
      .join("; ");
    reply.header("Set-Cookie", cookie);
  }
  request.sessionId = sessionId;
  trace.getActiveSpan()?.setAttribute("session.id", sessionId);
});

fastify.register(require("@fastify/formbody"));

fastify.register(require("@fastify/view"), {
  engine: { nunjucks: require("nunjucks") },
  templates: path.join(__dirname, "templates"),
});

fastify.get("/enter-email", (request, reply) => {
  return reply.view("enter-email.njk");
});

fastify.get("/enter-password", (request, reply) => {
  return reply.view("enter-password.njk");
});

fastify.get("/enter-code", (request, reply) => {
  return reply.view("enter-code.njk");
});

fastify.get("/successful-login", (request, reply) => {
  return reply.view("successful-login.njk");
});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const CLIENT_DELAY_MS = Number(process.env.CLIENT_DELAY_MS || 2000);

const callBackend = async (request, fn) => {
  const bag =
    propagation.getBaggage(context.active()) || propagation.createBaggage({});
  const ctx = propagation.setBaggage(
    context.active(),
    bag.setEntry("session.id", { value: request.sessionId })
  );
  await wait(CLIENT_DELAY_MS);
  return context.with(ctx, fn);
};

fastify.post("/:page/submit", async (request, reply) => {
  const { page } = request.params;
  const res = await callBackend(request, () => fetch(`http://localhost:4001/${page}`));
  if (!res.ok) {
    request.log.error({ status: res.status }, "backend call failed");
    return reply.view("error.njk");
  }
  reply.redirect(nextPage(page), 302);
});

fastify.post("/enter-email", async (request, reply) => {
  const res = await callBackend(request, () => BackendClient.checkEmail());
  if (!res.ok) {
    request.log.error({ status: res.status }, "Call to check-email failed");
    return reply.view("error.njk");
  }
  reply.redirect("/enter-password", 302);
})

fastify.post("/enter-password", async (request, reply) => {
  const res = await callBackend(request, () => BackendClient.checkPassword());
  if (!res.ok) {
    request.log.error({ status: res.status }, "Call to check-password failed");
    return reply.view("error.njk");
  }
  reply.redirect("/enter-code", 302);
})

fastify.post("/enter-code", async (request, reply) => {
  const res = await callBackend(request, () => BackendClient.verifyCode());
  if (!res.ok) {
    request.log.error({ status: res.status }, "Call to verify-code failed");
    return reply.view("error.njk");
  }
  reply.redirect("/successful-login", 302);
})

const start = async () => {
  try {
    await fastify.listen({ port: 4000 });
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
