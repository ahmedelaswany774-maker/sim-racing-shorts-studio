import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import test from "node:test";

function run(at) {
  return execFileSync(process.execPath, ["automation/run-schedule.mjs"], {
    cwd: new URL("../", import.meta.url),
    env: { ...process.env, SCHEDULE_CHECK_AT: at },
    encoding: "utf8",
  });
}

test("selects Thursday 8 PM ET slot and never auto-publishes", () => {
  const output = run("2026-08-21T00:00:00.000Z");
  assert.match(output, /Late Braking Miracle/);
  assert.match(output, /approval_required/);
  assert.match(output, /Auto-publish: blocked/);
  assert.match(output, /never publishes/);
});

test("selects Friday 6 PM ET slot", () => {
  const output = run("2026-08-21T22:00:00.000Z");
  assert.match(output, /Oversteer to Overtake/);
});

test("writes a report artifact", () => {
  run("2026-08-23T17:00:00.000Z");
  assert.ok(fs.statSync("automation/reports/latest.md").size > 0);
});
