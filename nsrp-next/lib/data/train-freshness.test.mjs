import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

test("Korean and Japanese train pages refresh within 60 seconds (ISR)", () => {
  for (const page of [
    "app/(public)/dot/page.tsx",
    "app/(public)/dot/[id]/page.tsx",
    "app/(japanese)/ja/dot/page.tsx",
    "app/(japanese)/ja/dot/[id]/page.tsx",
  ]) {
    assert.match(fs.readFileSync(page, "utf8"), /export const revalidate = 60;/, page);
  }
});
