import { useEffect, useRef, useState } from "react";
import { remindersDue } from "./reminders.js";
import { latestLogs, doseState } from "./adherence.js";
import { doseKey } from "./schedule.js";
import { APP_NAME, amountText, formatTime } from "./format.js";

const CHECK_EVERY_MS = 30 * 1000;

function showSystemNotification(title, body) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  try {
    new Notification(title, { body });
  } catch (err) {
    // Some phone browsers block this; the in-app banner still shows
  }
}

function ReminderBanner({ message, onDismiss }) {
  return (
    <div className="mb-3 flex items-center justify-between rounded-xl bg-orange p-3 text-slate shadow">
      <p className="font-bold">{message}</p>
      <button
        type="button"
        onClick={onDismiss}
        className="ml-3 rounded-lg bg-white px-3 py-1 text-sm font-bold text-slate"
      >
        Dismiss
      </button>
    </div>
  );
}

// drugs and doseLogs come from App, so no extra database reads are needed
export default function Reminders({ drugs, doseLogs }) {
  const [permission, setPermission] = useState(
    typeof Notification === "undefined" ? "unsupported" : Notification.permission
  );
  const [banners, setBanners] = useState([]);
  const dataRef = useRef({ drugs, doseLogs });
  const notifiedRef = useRef(new Set());

  // A banner goes away once its dose is no longer waiting to be taken
  function removeFinishedBanners(logs) {
    const latest = latestLogs(logs);
    const now = new Date();
    setBanners((prev) =>
      prev.filter((b) => doseState(b.dose, latest[doseKey(b.dose)], now) === "due")
    );
  }

  useEffect(() => {
    dataRef.current = { drugs, doseLogs };
    removeFinishedBanners(doseLogs);
  }, [drugs, doseLogs]);

  async function enableReminders() {
    if (typeof Notification === "undefined") return;
    setPermission(await Notification.requestPermission());
  }

  function dismiss(id) {
    setBanners((prev) => prev.filter((b) => b.id !== id));
  }

  useEffect(() => {
    function check() {
      const { drugs: currentDrugs, doseLogs: currentLogs } = dataRef.current;
      const reminders = remindersDue(currentDrugs, currentLogs, new Date(), notifiedRef.current);

      for (const { key, dose, kind } of reminders) {
        notifiedRef.current.add(key);
        const time = formatTime(dose.scheduledTime);
        const amount = amountText(currentDrugs.find((d) => d.id === dose.drugId));
        const drugText = [dose.drugName, dose.dosage].filter(Boolean).join(" ");
        const what = amount ? `${amount} of ${drugText}` : drugText;
        const message =
          kind === "snooze"
            ? `Snooze over: take ${what} now (${time} dose)`
            : `Time to take ${what} (${time})`;
        showSystemNotification(`${APP_NAME} reminder`, message);
        setBanners((prev) => [...prev, { id: key, message, dose }]);
      }
      removeFinishedBanners(currentLogs);
    }

    check();
    const timer = setInterval(check, CHECK_EVERY_MS);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="mb-4">
      {banners.map((b) => (
        <ReminderBanner key={b.id} message={b.message} onDismiss={() => dismiss(b.id)} />
      ))}
      {permission === "default" && (
        <button
          type="button"
          onClick={enableReminders}
          className="w-full rounded-lg bg-orange p-3 font-bold text-slate"
        >
          Enable reminders
        </button>
      )}
      {permission === "denied" && (
        <p className="text-sm text-slate">
          Notifications are blocked in your browser settings. In-app alerts still appear while
          this page is open.
        </p>
      )}
      <p className="mt-1 text-xs text-slate">Reminders only work while this page is open.</p>
    </div>
  );
}
