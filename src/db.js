import { collection, addDoc, getDocs, query, where, serverTimestamp } from "firebase/firestore";
import { db, ensureSignedIn } from "./firebase.js";

const STATUSES = ["taken", "missed", "snoozed"];

// Local date as YYYY-MM-DD (not UTC, so late-night doses count for the right day)
export function todayKey() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export async function addDrug({ name, dosage, timesPerDay, durationDays }) {
  const user = await ensureSignedIn();
  return addDoc(collection(db, "drugs"), {
    userId: user.uid,
    name,
    dosage,
    timesPerDay: Number(timesPerDay),
    durationDays: Number(durationDays),
    startDate: todayKey(),
    createdAt: serverTimestamp(),
  });
}

export async function getDrugs() {
  const user = await ensureSignedIn();
  const q = query(collection(db, "drugs"), where("userId", "==", user.uid));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function markDose(drugId, scheduledTime, status, drugName = "") {
  if (!STATUSES.includes(status)) {
    throw new Error("status must be taken, missed or snoozed");
  }
  const user = await ensureSignedIn();
  return addDoc(collection(db, "doseLogs"), {
    userId: user.uid,
    drugId,
    drugName,
    date: todayKey(),
    scheduledTime,
    status,
    loggedAt: serverTimestamp(),
  });
}

export async function getDoseLogs() {
  const user = await ensureSignedIn();
  const q = query(collection(db, "doseLogs"), where("userId", "==", user.uid));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
