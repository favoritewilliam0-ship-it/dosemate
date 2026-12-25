import { dateKey, timeKey } from "./schedule.js";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "20:00" -> "8:00 pm"
export function formatTime(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "pm" : "am";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

// "2026-12-17" -> "Thu 17 Dec"
export function formatDate(key) {
  const [y, m, d] = key.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return `${DAYS[date.getDay()]} ${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

// A moment in time (milliseconds) -> "Thu 17 Dec, 3:12 pm"
export function formatDateTime(ms) {
  const date = new Date(ms);
  return `${formatDate(dateKey(date))}, ${formatTime(timeKey(date))}`;
}

// "8:00 pm" if it is today, otherwise "Fri 18 Dec, 2:00 am"
export function formatWhen(ms, now = new Date()) {
  const date = new Date(ms);
  if (dateKey(date) === dateKey(now)) return formatTime(timeKey(date));
  return formatDateTime(ms);
}

// The app's name, in one place so it can be changed in one line
export const APP_NAME = "DoseMate";

// Shown at the bottom of the app
export const DISCLAIMER = `${APP_NAME} is a reminder tool. Always follow your doctor's or pharmacist's instructions.`;

// Units a drug can be measured in, as shown in the form
export const AMOUNT_UNITS = [
  "tablet",
  "capsule",
  "mL",
  "teaspoon",
  "tablespoon",
  "drop",
  "puff",
  "sachet",
  "injection",
];

// (2, "tablet") -> "2 tablets", (5, "mL") -> "5 mL", (0.5, "tablet") -> "0.5 tablet"
export function formatAmount(value, unit) {
  const n = Number(value);
  if (!(n > 0) || !unit) return "";
  const word = unit === "mL" || n <= 1 ? unit : `${unit}s`;
  return `${n} ${word}`;
}

// How much of a drug to take each time, for example "2 tablets" (empty for older drugs)
export function amountText(drug) {
  if (!drug) return "";
  return formatAmount(drug.amountValue, drug.amountUnit);
}

// When a drug was added, for example "Thu 17 Dec, 3:12 pm"
export function addedLabel(drug) {
  const created = drug.createdAt?.toMillis ? drug.createdAt.toMillis() : null;
  if (created) return formatDateTime(created);
  return drug.startDate ? formatDate(drug.startDate) : "";
}

// A moment (milliseconds) -> "2026-12-17T20:15", the value of a datetime-local input
export function toLocalInput(ms) {
  const date = new Date(ms);
  return `${dateKey(date)}T${timeKey(date)}`;
}

// "2026-12-17T20:15" -> milliseconds, or NaN if it is empty or not a real time
export function fromLocalInput(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value || "");
  if (!match) return NaN;
  const [y, mo, d, h, mi] = match.slice(1).map(Number);
  return new Date(y, mo - 1, d, h, mi).getTime();
}
