import assert from "node:assert/strict";
import process from "node:process";
import test from "node:test";
import { authenticate } from "../src/auth.js";

test("authentication always rejects requests without a valid session cookie", async () => {
  process.env.AUTH_DISABLED = "false";
  const response = {
    statusCode: 200,
    status(value) { this.statusCode = value; return this; },
    json(value) { this.body = value; return this; },
  };
  let continued = false;
  await authenticate({ method: "GET", cookies: {} }, response, () => { continued = true; });
  assert.equal(continued, false);
  assert.equal(response.statusCode, 401);
  assert.equal(response.body.code, "AUTH_REQUIRED");
});
