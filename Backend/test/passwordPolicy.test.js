const assert = require("node:assert/strict");
const { test } = require("node:test");

const { validatePassword } = require("../src/utils/passwordPolicy");

test("accepts any non-empty password", () => {
  assert.doesNotThrow(() => validatePassword("x"));
  assert.doesNotThrow(() => validatePassword("qasim"));
});

test("rejects an empty password", () => {
  assert.throws(() => validatePassword(""), /Password is required/);
});
