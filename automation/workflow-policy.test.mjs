import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const workflow = fs.readFileSync(new URL("../.github/workflows/content-calendar.yml", import.meta.url), "utf8");

test("workflow validates syntax and has an explicit approval notification", () => {
  assert.match(workflow, /prettier@3 --check/);
  assert.match(workflow, /actions\/github-script@v7/);
  assert.match(workflow, /issues: write/);
  assert.match(workflow, /content-calendar/);
});

test("workflow does not include a platform publish action", () => {
  assert.doesNotMatch(workflow, /youtube.*publish|tiktok.*publish|publish.*youtube|publish.*tiktok/i);
  assert.match(workflow, /Notify GitHub when approval is needed/);
});
