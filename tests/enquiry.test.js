import { test } from "node:test";
import assert from "node:assert/strict";
import handler, { validate, looksLikeSpam } from "../api/enquiry.js";

const valid = {
  name: "Test Person",
  email: "test@example.com",
  phone: "",
  business: "",
  service: "Bookkeeping",
  message: "I would like to talk about bookkeeping.",
  website: "",
  started: String(Date.now() - 10000),
};

function mockRes() {
  return {
    statusCode: 0, body: null, headers: {},
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; },
    setHeader(k, v) { this.headers[k] = v; },
  };
}

test("accepts a valid enquiry", () => {
  assert.deepEqual(validate(valid).errors, {});
});

test("reports missing and malformed fields", () => {
  const { errors } = validate({ ...valid, name: "", email: "nope", message: "hi", phone: "abc" });
  assert.deepEqual(Object.keys(errors).sort(), ["email", "message", "name", "phone"]);
});

test("rejects multi-line single-line fields and over-long input", () => {
  assert.ok(validate({ ...valid, name: "A\nBcc: x@y.z" }).errors.name);
  assert.ok(validate({ ...valid, message: "x".repeat(3001) }).errors.message);
});

test("drops unknown service values", () => {
  assert.equal(validate({ ...valid, service: "<script>" }).data.service, "");
});

test("detects spam signals", () => {
  assert.equal(looksLikeSpam(valid), false);
  assert.equal(looksLikeSpam({ ...valid, website: "http://spam" }), true);
  assert.equal(looksLikeSpam({ ...valid, started: String(Date.now()) }), true);
  assert.equal(looksLikeSpam({ ...valid, started: "" }), true);
});

test("handler: 405, 422, and 502 when email is not configured", async () => {
  let res = mockRes();
  await handler({ method: "GET" }, res);
  assert.equal(res.statusCode, 405);

  res = mockRes();
  await handler({ method: "POST", body: { ...valid, email: "" } }, res);
  assert.equal(res.statusCode, 422);
  assert.ok(res.body.errors.email);

  delete process.env.RESEND_API_KEY;
  res = mockRes();
  const log = console.error; console.error = () => {};
  await handler({ method: "POST", body: valid }, res);
  console.error = log;
  assert.equal(res.statusCode, 502);
});
