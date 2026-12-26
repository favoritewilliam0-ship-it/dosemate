import { dateKey } from "./schedule.js";

// All the "why this matters" wording is in this one file, so it is easy to
// read, check and change. It is DRAFT wording: a pharmacist or doctor must
// check it before real patients use the app.

// The kinds of medicine the user can choose in the form.
// "" means not sure / other: that drug only gets the general message.
export const CATEGORIES = [
  { value: "", label: "Not sure / other" },
  { value: "antibiotic", label: "Infection (antibiotic)" },
  { value: "malaria", label: "Malaria" },
  { value: "bloodpressure", label: "Blood pressure" },
  { value: "diabetes", label: "Diabetes" },
  { value: "pain", label: "Pain or fever" },
];

// One of these shows at the top of the Today tab, a different one each day
export const GENERAL_MESSAGES = [
  "Medicines work best when you take them at the same times every day.",
  "Every dose counts. Taking your medicine as prescribed gives it the best chance to work.",
  "Feeling better is a good sign, but don't stop your medicine unless your doctor or pharmacist tells you to.",
  "Missed a dose? Don't take a double dose to catch up. Ask your pharmacist or doctor what to do.",
];

// Shown inside the box of a drug of that kind
export const CATEGORY_MESSAGES = {
  antibiotic:
    "Take your antibiotic for the full time your doctor or pharmacist told you, even if you feel better. Stopping early can leave some germs alive, and the infection can come back or become harder to treat.",
  malaria:
    "Take every dose of your malaria medicine, even when the fever has gone. Missing doses can let the parasites survive and the malaria can come back. If you vomit soon after a dose, ask a pharmacist or doctor what to do.",
  bloodpressure:
    "Blood pressure medicine only works while you keep taking it. You may feel fine, but high blood pressure can still harm your heart, brain and kidneys. Don't stop without asking your doctor.",
  diabetes:
    "Taking your diabetes medicine on time helps keep your blood sugar steady. Follow your doctor's advice about meals, and don't change your dose by yourself.",
  pain: "Take pain and fever medicine at the times and amounts on the label or from your pharmacist. Taking more than directed can harm your liver, stomach or kidneys, so never take extra to feel better faster.",
};

// The general message for the day: it changes at midnight, local time
export function generalMessage(now = new Date()) {
  const [y, m, d] = dateKey(now).split("-").map(Number);
  const day = Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  return GENERAL_MESSAGES[day % GENERAL_MESSAGES.length];
}

// The message for one drug, or "" when it has no kind (older drugs, or "Not sure")
export function categoryMessage(drug) {
  return CATEGORY_MESSAGES[drug?.category] || "";
}

// For a drug whose illness the user typed in (no kind chosen): the same general advice for every illness
export const GENERAL_DRUG_MESSAGE =
  "Take it at the times and in the amount your doctor or pharmacist told you, for the whole course. Don't stop or change it unless they tell you to.";

// What the "Why this matters" box of one drug says: its kind's message, or the general advice
// when the user typed an illness, or nothing
export function drugMessage(drug) {
  return categoryMessage(drug) || (drug?.purpose ? GENERAL_DRUG_MESSAGE : "");
}

// A short, kind line built from the user's own numbers (see adherenceStats)
export function moraleLine({ due, taken, percent }) {
  if (!due) return "Your progress will show here once your first dose is due.";
  const so = `${taken} of ${due} ${due === 1 ? "dose" : "doses"} taken so far`;
  if (percent >= 80) return `You're on track: ${so}. Keep it up!`;
  if (percent >= 50) return `${so}. Every dose you take on time helps.`;
  return `${so}. Don't worry about the past. Your next dose is a fresh start.`;
}
