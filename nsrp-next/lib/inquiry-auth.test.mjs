import assert from "node:assert/strict";
import test from "node:test";

import {
  createInquiryAccessToken,
  deriveInquiryTitle,
  readInquiryAccessToken,
} from "./inquiry-auth.mjs";

const SECRET = "test-secret";

test("deriveInquiryTitle uses the first non-empty content line", () => {
  assert.equal(deriveInquiryTitle("\n  first title  \nsecond line"), "first title");
});

test("deriveInquiryTitle truncates long titles", () => {
  assert.equal(deriveInquiryTitle("a".repeat(90)).length, 80);
});

test("inquiry access token preserves only authorized board ids", () => {
  const token = createInquiryAccessToken([7, 3, 7, Number.NaN], SECRET, 1_000);
  const payload = readInquiryAccessToken(token, SECRET, 900);

  assert.deepEqual(payload?.boardIds, [3, 7]);
});

test("inquiry access token rejects tampering", () => {
  const token = createInquiryAccessToken([3], SECRET, 1_000);
  const tampered = `${token.slice(0, -1)}${token.endsWith("a") ? "b" : "a"}`;

  assert.equal(readInquiryAccessToken(tampered, SECRET, 900), null);
});

test("inquiry access token rejects expired payload", () => {
  const token = createInquiryAccessToken([3], SECRET, 1_000);

  assert.equal(readInquiryAccessToken(token, SECRET, 1_001), null);
});
