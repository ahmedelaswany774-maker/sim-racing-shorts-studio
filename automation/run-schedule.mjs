import fs from "node:fs";

const calendar = JSON.parse(fs.readFileSync(new URL("./content-calendar.json", import.meta.url), "utf8"));
const now = new Date(process.env.SCHEDULE_CHECK_AT || Date.now());
const parts = new Intl.DateTimeFormat("en-US", {
  timeZone: calendar.timezone,
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
}).formatToParts(now).reduce((result, part) => ({ ...result, [part.type]: part.value }), {});
const weekdayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
const currentWeekday = weekdayMap[parts.weekday];
const currentTime = `${parts.hour === "24" ? "00" : parts.hour}:${parts.minute}`;
const due = calendar.slots.filter(slot => slot.weekday === currentWeekday && slot.timeEt === currentTime && slot.status === "planned");
const cairoTime = new Intl.DateTimeFormat("en-GB", { timeZone: calendar.displayTimezone, dateStyle: "full", timeStyle: "short" }).format(now);
const report = [
  "# Sim Racing Shorts — Publishing Automation",
  "",
  `- Checked at: ${now.toISOString()}`,
  `- US Eastern time: ${currentTime} (${parts.weekday})`,
  `- Cairo display time: ${cairoTime}`,
  `- Publish mode: ${calendar.publishMode}`,
  "",
  due.length ? "## Items requiring approval" : "## No item due",
  due.length ? due.map(item => `- **${item.variant}** — ${item.platforms.join(" + ")} — ${item.title}\n  - Auto-publish: blocked; review and approve manually.`).join("\n") : "No scheduled item matched this hourly check.",
  "",
  "The workflow prepares and reports due content only. It never publishes to YouTube or TikTok automatically."
].join("\n");

fs.mkdirSync("automation/reports", { recursive: true });
fs.writeFileSync("automation/reports/latest.md", `${report}\n`);
console.log(report);
