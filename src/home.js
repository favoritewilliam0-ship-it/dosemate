import { dateKey, doseKey, todaysDoses, nextDose } from "./schedule.js";
import { latestLogs, doseState, adherenceStats } from "./adherence.js";

// "Good morning", "Good afternoon" or "Good evening", by the local hour
export function greeting(now = new Date()) {
  const hour = now.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

// How long until a moment: "in 25 min", "in 3 h", "in 3 h 5 min".
// Empty when it is a day or more away (the date is shown instead).
export function untilText(ms, now = new Date()) {
  const mins = Math.ceil((ms - now.getTime()) / 60000);
  if (mins <= 0) return "now";
  if (mins >= 24 * 60) return "";
  if (mins < 60) return `in ${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `in ${h} h` : `in ${h} h ${m} min`;
}

// What the Home screen shows, worked out from the same doses and logs as the other tabs:
//   open     - doses that can be taken right now (due, or snoozed), earliest first
//   next     - the first dose of any drug that is still to come (null when there is none)
//   today    - how many of the doses dated today were taken, out of all of today's doses
//   fixable  - not-logged doses that can still be recorded with "I took this earlier"
//   stats    - the overall adherence numbers (see adherenceStats)
export function homeSummary(drugs, logs, now = new Date()) {
  const latest = latestLogs(logs);
  const today = dateKey(now);

  const doses = todaysDoses(drugs, now).map((dose) => {
    const entry = latest[doseKey(dose)];
    return { ...dose, state: doseState(dose, entry, now), snoozeUntil: entry?.snoozeUntil ?? null };
  });

  const open = doses.filter((dose) => dose.state === "due" || dose.state === "snoozed");
  const scheduled = doses.filter((dose) => dose.date === today);
  const taken = scheduled.filter((dose) => dose.state === "taken").length;

  let next = null;
  for (const drug of drugs) {
    const dose = nextDose(drug, now);
    if (dose && (!next || dose.dueAt < next.dueAt)) next = dose;
  }

  const stats = adherenceStats(drugs, logs, now);
  return { open, next, today: { taken, total: scheduled.length }, fixable: stats.fixable, stats };
}
