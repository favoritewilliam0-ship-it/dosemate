import { dosesUpTo, doseKey, LATE_LOG_MS } from "./schedule.js";

// For each dose the latest log wins (for example snoozed, then taken).
// late and takenAt are set when a dose was logged afterwards with
// "I took this earlier".
export function latestLogs(logs) {
  const latest = {};
  for (const log of logs) {
    const key = `${log.drugId}|${log.date}|${log.scheduledTime}`;
    const time = log.loggedAt?.toMillis ? log.loggedAt.toMillis() : Date.now();
    if (!latest[key] || time >= latest[key].time) {
      latest[key] = {
        status: log.status,
        snoozeUntil: log.snoozeUntil ?? null,
        late: log.late === true,
        takenAt: typeof log.takenAt === "number" ? log.takenAt : null,
        time,
      };
    }
  }
  return latest;
}

// Where a dose stands right now:
//   upcoming  - its time has not come yet, so it cannot be logged
//   due       - open: it can be taken until the next dose is due
//   snoozed   - waiting for the snooze to end
//   taken     - logged as taken (on time, or later with "I took this earlier")
//   missed    - the user marked it as missed
//   notlogged - the next dose came and nothing was logged for it
export function doseState(dose, entry, now = new Date()) {
  const t = now.getTime();
  if (entry?.status === "taken") return "taken";
  if (entry?.status === "missed") return "missed";
  if (t < dose.dueAt) return "upcoming";
  if (t >= dose.endAt) return "notlogged";
  if (entry?.status === "snoozed" && entry.snoozeUntil && t < entry.snoozeUntil) {
    return "snoozed";
  }
  return "due";
}

// The last moment a dose can still be logged with "I took this earlier"
export function lateLogDeadline(dose) {
  return dose.endAt + LATE_LOG_MS;
}

// "I took this earlier" is offered for a dose that has nothing logged
// (or was marked missed), for 24 hours after its window closed
export function canLogLate(dose, state, now = new Date()) {
  const t = now.getTime();
  return (
    (state === "notlogged" || state === "missed") &&
    t >= dose.dueAt &&
    t < lateLogDeadline(dose)
  );
}

function percentOf(taken, due) {
  return due === 0 ? null : Math.round((taken / due) * 100);
}

function emptyCounts() {
  return { due: 0, taken: 0, onTime: 0, late: 0, missed: 0, notLogged: 0, pending: 0, fixable: 0 };
}

function count(counts, state, entry, dose, now) {
  counts.due++;
  if (state === "notlogged" && canLogLate(dose, state, now)) counts.fixable++;
  if (state === "taken") {
    counts.taken++;
    if (entry?.late) counts.late++;
    else counts.onTime++;
  } else if (state === "missed") {
    counts.missed++;
  } else if (state === "notlogged") {
    counts.notLogged++;
  } else {
    counts.pending++; // due now or snoozed, still waiting to be taken
  }
}

// Adherence = doses taken / doses due so far x 100.
// A dose logged late still counts as taken. Missed, not logged and pending
// doses count as not taken. Every dose is counted on its own, so two drugs
// due at the same time are two doses. perDrug has the same numbers per drug.
// fixable is how many not-logged doses can still be recorded with "I took this earlier".
export function adherenceStats(drugs, logs, now = new Date()) {
  const latest = latestLogs(logs);
  const total = emptyCounts();
  const perDrug = {};
  for (const drug of drugs) {
    const counts = emptyCounts();
    for (const dose of dosesUpTo(drug, now)) {
      const entry = latest[doseKey(dose)];
      count(counts, doseState(dose, entry, now), entry, dose, now);
    }
    perDrug[drug.id] = { ...counts, percent: percentOf(counts.taken, counts.due) };
    for (const key of Object.keys(total)) total[key] += counts[key];
  }
  return { ...total, percent: percentOf(total.taken, total.due), perDrug };
}

// Every dose due so far with where it stands, newest first.
// late and takenAt are only set for doses logged with "I took this earlier".
export function doseHistory(drugs, logs, now = new Date()) {
  const latest = latestLogs(logs);
  const rows = [];
  for (const drug of drugs) {
    for (const dose of dosesUpTo(drug, now)) {
      const entry = latest[doseKey(dose)];
      const status = doseState(dose, entry, now);
      rows.push({
        ...dose,
        status,
        late: status === "taken" && entry?.late === true,
        takenAt: status === "taken" ? entry?.takenAt ?? null : null,
      });
    }
  }
  return rows.sort((a, b) => b.dueAt - a.dueAt);
}
