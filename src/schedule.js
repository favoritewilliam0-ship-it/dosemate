// A dose that was not logged in time can still be logged for 24 hours
// after its window closed (see "I took this earlier")
export const LATE_LOG_MS = 24 * 60 * 60 * 1000;

// Local date as YYYY-MM-DD
export function dateKey(date = new Date()) {
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${m}-${d}`;
}

// Local time as HH:MM (24 hour)
export function timeKey(date) {
  const h = String(date.getHours()).padStart(2, "0");
  const m = String(date.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

export function isValidTime(t) {
  return typeof t === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
}

// One dose is identified by its drug, its date and its time
export function doseKey(dose) {
  return `${dose.drugId}|${dose.date}|${dose.scheduledTime}`;
}

// Fixed pattern used by older drugs: spread evenly from 08:00 to 20:00
export function scheduledTimes(timesPerDay) {
  const n = Math.max(1, Math.min(Number(timesPerDay) || 1, 10));
  if (n === 1) return ["08:00"];
  const start = 8 * 60;
  const end = 20 * 60;
  const step = (end - start) / (n - 1);
  return Array.from({ length: n }, (_, i) => {
    const mins = Math.round((start + i * step) / 5) * 5;
    const h = String(Math.floor(mins / 60)).padStart(2, "0");
    const m = String(mins % 60).padStart(2, "0");
    return `${h}:${m}`;
  });
}

function parseKey(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function minutesOf(time) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

// The times of day a drug is taken, in the order they follow each other,
// starting with the first dose. New drugs save their own doseTimes
// (for example 20:00 and 02:00). Older drugs use the fixed pattern.
export function dailyPattern(drug) {
  const saved = Array.isArray(drug.doseTimes)
    ? [...new Set(drug.doseTimes.filter(isValidTime))]
    : [];
  const times = saved.length > 0 ? saved : scheduledTimes(drug.timesPerDay);
  const first = minutesOf(times[0]);
  const hoursAfterFirst = (t) => (minutesOf(t) - first + 1440) % 1440;
  const rest = times.slice(1).sort((a, b) => hoursAfterFirst(a) - hoursAfterFirst(b));
  return [times[0], ...rest];
}

// Every planned dose of one drug, in order.
// dueAt = when the dose opens. endAt = when the next dose is due.
// From endAt on, the dose can no longer be taken.
export function planDoses(drug) {
  if (!drug.startDate) return [];
  const pattern = dailyPattern(drug);
  const days = Math.min(Math.floor(Number(drug.durationDays)), 365);
  if (!(days >= 1)) return [];
  const total = pattern.length * days;

  const start = parseKey(drug.startDate);
  const [h0, m0] = pattern[0].split(":").map(Number);
  let due = new Date(start.getFullYear(), start.getMonth(), start.getDate(), h0, m0);
  const dues = [due];

  // One extra time after the last dose, used only to close the last window
  for (let k = 1; k <= total; k++) {
    const [h, m] = pattern[k % pattern.length].split(":").map(Number);
    let next = new Date(due.getFullYear(), due.getMonth(), due.getDate(), h, m);
    if (next <= due) {
      next = new Date(due.getFullYear(), due.getMonth(), due.getDate() + 1, h, m);
    }
    dues.push(next);
    due = next;
  }

  return dues.slice(0, total).map((d, i) => ({
    drugId: drug.id,
    drugName: drug.name,
    dosage: drug.dosage,
    date: dateKey(d),
    scheduledTime: timeKey(d),
    dueAt: d.getTime(),
    endAt: dues[i + 1].getTime(),
  }));
}

// Every scheduled dose of one drug that is due by `now`
export function dosesUpTo(drug, now = new Date()) {
  const t = now.getTime();
  return planDoses(drug).filter((dose) => dose.dueAt <= t);
}

// Doses to show today: the ones dated today, plus an earlier dose
// that is still open (for example last night's 11pm dose at 12:30am)
export function todaysDoses(drugs, now = new Date()) {
  const today = dateKey(now);
  const t = now.getTime();
  return drugs
    .flatMap((drug) => planDoses(drug))
    .filter((dose) => dose.date === today || (dose.dueAt <= t && t < dose.endAt))
    .sort((a, b) => a.dueAt - b.dueAt);
}

// Doses from an earlier day whose window has closed, but not more than
// LATE_LOG_MS ago. The Today tab shows the ones that still need a log.
export function recentDoses(drugs, now = new Date()) {
  const today = dateKey(now);
  const t = now.getTime();
  return drugs
    .flatMap((drug) => planDoses(drug))
    .filter((dose) => dose.date !== today && dose.endAt <= t && t < dose.endAt + LATE_LOG_MS)
    .sort((a, b) => a.dueAt - b.dueAt);
}

// The first dose of a drug that is still in the future
export function nextDose(drug, now = new Date()) {
  const t = now.getTime();
  return planDoses(drug).find((dose) => dose.dueAt > t) ?? null;
}
