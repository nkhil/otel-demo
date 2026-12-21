const crypto = require("crypto");
const { trace } = require("@opentelemetry/api");

const tracer = trace.getTracer("server-database");

class CommonPasswordError extends Error {
  constructor(msg = "Password is too common") {
    super(msg);
    this.name = new.target.name;

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, new.target);
    }
  }
}

function checkCommonPassword() {
  return tracer.startActiveSpan("checkCommonPassword", (span) => {
    // const randomNum = crypto.randomInt(0, 10);
    // if (randomNum % 2 !== 0) {
    try {
      console.log("THROWING ERROR");
      throw new CommonPasswordError("This password is too common");
    } catch (err) {
      span.recordException(err);
      span.setStatus({ code: 2 });
      throw err;
    } finally {
      span.end();
    }
    // }
  });
}

module.exports = { CommonPasswordError, checkCommonPassword };