import { APP_NAME } from "./format.js";

// All the wording of the first-time tutorial and the Help questions is in this file,
// so it is easy to read, check and change. It is DRAFT wording: a pharmacist or doctor
// must check it before real patients use the app.

export const TUTORIAL_STEPS = [
  {
    title: `Welcome to ${APP_NAME}`,
    text: `${APP_NAME} reminds you when to take your medicine and keeps track of what you have taken. Here is a quick tour.`,
  },
  {
    title: "Add your medicine",
    text: "Open the Add Drug tab. Type the name of the drug, how much to take each time, how many times a day and for how many days. Set the time of each dose to match your prescription. Don't know the name? Describe the medicine and add a photo.",
  },
  {
    title: "Taken, Snooze or Missed",
    text: "On the Today tab, tap Taken when you take a dose. Tap Snooze to be reminded again in a few minutes. Tap Missed if you skipped it.",
  },
  {
    title: "Forgot to tap?",
    text: "If you took a dose but forgot to log it, tap I took this earlier on that dose. You can do this for up to 24 hours. Never take a missed dose to catch up. Ask your pharmacist or doctor what to do.",
  },
  {
    title: "Follow your progress",
    text: "The History tab shows every dose and your score. Reminders only work while this page is open, so keep it open on your phone. In Settings you can change the theme and text size, and open this tour again.",
  },
];

export const FAQ = [
  {
    q: "What if I miss a dose?",
    a: "Don't take a double dose to catch up. Ask your pharmacist or doctor what to do. If you did take it and forgot to log it, tap I took this earlier on the Today tab within 24 hours.",
  },
  {
    q: "What does Not logged mean?",
    a: "Nothing was recorded for that dose before the next dose was due. If you did take it, you can still record it for 24 hours. After that it stays as Not logged.",
  },
  {
    q: "What is the difference between Snooze and Missed?",
    a: "Snooze reminds you again after a few minutes. Missed means you skipped the dose, and it counts as not taken in your score.",
  },
  {
    q: "How is my score worked out?",
    a: "Your score is the number of doses you took, on time or late, divided by the number of doses that were due so far.",
  },
  {
    q: "How do reminders work?",
    a: "Reminders only work while this page is open in your browser. Keep it open, and check the Today tab for doses that are due.",
  },
  {
    q: "Where is my information saved?",
    a: "Your drugs and doses are saved online. As a guest they are linked to this browser on this phone: if you clear your browser data or use another phone, you will not see them. Create a free account in Settings, with your email or with Google, to keep them safe and open them on any phone.",
  },
  {
    q: "The name of my medicine is not written on the pack. What do I do?",
    a: "Ask the pharmacist or doctor to write the name, the strength and how to take it on the pack, and to check it with you. Until then, describe how it looks (colour, shape, marks) in the name box, add a photo, and write where you got it. Never take a medicine you cannot identify without asking a pharmacist or doctor first.",
  },
  {
    q: `Can ${APP_NAME} replace my doctor's advice?`,
    a: `No. ${APP_NAME} only reminds you and keeps track. Always follow your doctor's or pharmacist's instructions.`,
  },
];
