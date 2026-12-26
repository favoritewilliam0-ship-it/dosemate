import { collection, addDoc, getDocs, query, where, serverTimestamp } from "firebase/firestore";
import { db, ensureSignedIn } from "./firebase";
import { isPhotoData } from "./photo.js";

const STATUSES = ["taken", "missed", "snoozed"];

// Local date as YYYY-MM-DD (not UTC, so late-night doses count for the right day)
export function todayKey() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

// doseTimes is the list of times of day the drug is taken, for example ["20:00", "02:00"].
// The first one is the first dose. startDate is the day the first dose is taken.
// amountValue and amountUnit say how much to take each time (2 tablets, 5 mL).
// instructions (from the doctor or pharmacist), forName, category (the kind of medicine), purpose (the illness, typed),
// source (where it was got) and photo (a small JPEG, see photo.js) are optional. Optional fields are only saved when filled in,
// because Firestore does not accept undefined values.
export async function addDrug({
  name,
  dosage,
  doseTimes,
  durationDays,
  startDate,
  amountValue,
  amountUnit,
  instructions,
  forName,
  category,
  photo,
  purpose,
  source,
}) {
  const user = await ensureSignedIn();
  return addDoc(collection(db, "drugs"), {
    userId: user.uid,
    name,
    dosage,
    timesPerDay: doseTimes.length,
    durationDays: Number(durationDays),
    doseTimes,
    startDate: startDate || todayKey(),
    ...(amountValue && amountUnit ? { amountValue: Number(amountValue), amountUnit } : {}),
    ...(instructions ? { instructions } : {}),
    ...(forName ? { forName } : {}),
    ...(category ? { category } : {}),
    ...(isPhotoData(photo) ? { photo } : {}),
    ...(purpose ? { purpose } : {}),
    ...(source ? { source } : {}),
    createdAt: serverTimestamp(),
  });
}

export async function getDrugs() {
  const user = await ensureSignedIn();
  const q = query(collection(db, "drugs"), where("userId", "==", user.uid));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getDoseLogs() {
  const user = await ensureSignedIn();
  const q = query(collection(db, "doseLogs"), where("userId", "==", user.uid));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// options.date is the date of the dose itself (it can differ from today when
// a late dose is taken after midnight). options.snoozeMinutes is how long
// a snooze lasts. options.takenAt (milliseconds) is the time the user says
// they took the dose, used when it is logged afterwards with "I took this
// earlier"; such a log is saved with late: true.
export async function markDose(drugId, scheduledTime, status, drugName = "", options = {}) {
  if (!STATUSES.includes(status)) {
    throw new Error("Invalid dose status");
  }
  const { date = todayKey(), snoozeMinutes, takenAt } = options;
  if (takenAt !== undefined) {
    if (status !== "taken") throw new Error("A time taken only goes with a taken dose");
    if (!Number.isFinite(takenAt) || takenAt > Date.now() + 60 * 1000) {
      throw new Error("The time you took the dose can't be in the future");
    }
  }
  const user = await ensureSignedIn();

  return addDoc(collection(db, "doseLogs"), {
    userId: user.uid,
    drugId,
    drugName,
    date,
    scheduledTime,
    status,
    ...(status === "snoozed" && snoozeMinutes
      ? { snoozeUntil: Date.now() + Number(snoozeMinutes) * 60 * 1000 }
      : {}),
    ...(takenAt !== undefined ? { takenAt: Math.round(takenAt), late: true } : {}),
    loggedAt: serverTimestamp(),
  });
}
