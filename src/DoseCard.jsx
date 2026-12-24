import { useState } from "react";
import { formatTime, formatDate, formatWhen, toLocalInput, fromLocalInput } from "./format.js";
import { dateKey } from "./schedule.js";
import { canLogLate, lateLogDeadline } from "./adherence.js";

const SNOOZE_MINUTES = [5, 10, 15, 30, 60];

function StateChip({ dose, now }) {
  const base = "rounded-full px-3 py-1 text-sm font-semibold";

  if (dose.state === "taken") {
    return (
      <span className={`${base} bg-teal text-white`}>{dose.late ? "Taken late" : "Taken"}</span>
    );
  }
  if (dose.state === "missed") {
    return <span className={`${base} bg-orange text-slate`}>Missed</span>;
  }
  if (dose.state === "notlogged") {
    return <span className={`${base} bg-gray-200 text-slate`}>Not logged</span>;
  }
  if (dose.state === "snoozed") {
    return (
      <span className={`${base} bg-mint text-slate`}>
        Snoozed until {formatWhen(dose.snoozeUntil, now)}
      </span>
    );
  }
  if (dose.state === "due") {
    return (
      <span className={`${base} border border-orange bg-white text-slate`}>
        Due now
      </span>
    );
  }
  return <span className={`${base} bg-gray-100 text-gray-500`}>Upcoming</span>;
}

// Asks when the user took a dose that was never logged
function LateLogPanel({ dose, now, busy, onSave, onCancel }) {
  const [value, setValue] = useState(toLocalInput(dose.dueAt));
  const [error, setError] = useState("");
  const inputId = `late-${dose.drugId}-${dose.date}-${dose.scheduledTime}`;
  const nowMinute = Math.floor(now.getTime() / 60000) * 60000;

  function save() {
    const takenAt = fromLocalInput(value);
    if (Number.isNaN(takenAt)) {
      setError("Choose the date and time you took it.");
    } else if (takenAt < dose.dueAt) {
      setError(`This dose was not due until ${formatWhen(dose.dueAt, now)}.`);
    } else if (takenAt > now.getTime()) {
      setError("That time is in the future.");
    } else {
      setError("");
      onSave(takenAt);
    }
  }

  return (
    <div className="mt-3 rounded-xl bg-mint p-3">
      <label htmlFor={inputId} className="mb-1 block text-sm font-semibold text-slate">
        When did you take it?
      </label>
      <input
        id={inputId}
        type="datetime-local"
        value={value}
        min={toLocalInput(dose.dueAt)}
        max={toLocalInput(nowMinute)}
        onChange={(e) => setValue(e.target.value)}
        className="w-full rounded-lg border border-gray-300 bg-white p-2 text-slate"
      />
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
      <p className="mt-2 text-xs text-slate">
        Only save this if you really took the dose. Never take a missed dose to catch up. If you
        are not sure what to do, ask your pharmacist or doctor.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={save}
          className="rounded-lg bg-teal px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          Save as taken late
        </button>
        <button type="button" onClick={onCancel} className="px-3 py-2 text-sm text-slate">
          Cancel
        </button>
      </div>
    </div>
  );
}

// One dose of one drug. `dose.state` says what can be done with it.
// `amountText` is how much to take, for example "2 tablets".
export default function DoseCard({ dose, now, amountText, onMark }) {
  const [picking, setPicking] = useState(false);
  const [logging, setLogging] = useState(false);
  const [busy, setBusy] = useState(false);

  const canAct = dose.state === "due" || dose.state === "snoozed";
  const canLate = canLogLate(dose, dose.state, now);

  // A snooze may never run past the moment the next dose is due
  const snoozeOptions = SNOOZE_MINUTES.filter(
    (minutes) => now.getTime() + minutes * 60 * 1000 < dose.endAt
  );

  async function mark(status, options = {}) {
    setBusy(true);
    try {
      await onMark(dose, status, options);
    } catch (error) {
      console.error("Could not update dose:", error);
    } finally {
      setBusy(false);
      setPicking(false);
      setLogging(false);
    }
  }

  return (
    <div className="border-t border-gray-100 py-3 first:border-t-0">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="font-semibold text-slate">{formatTime(dose.scheduledTime)}</p>
          {amountText && (
            <p className="text-sm font-semibold text-teal">Take {amountText}</p>
          )}
          {dose.date !== dateKey(now) && (
            <p className="text-xs text-gray-500">{formatDate(dose.date)}</p>
          )}
        </div>
        <StateChip dose={dose} now={now} />
      </div>

      {dose.state === "upcoming" && (
        <p className="mt-1 text-xs text-gray-500">
          Opens at {formatTime(dose.scheduledTime)}. It can't be logged before then.
        </p>
      )}

      {canAct && (
        <p className="mt-1 text-xs text-gray-500">
          Take it before {formatWhen(dose.endAt, now)}, when the next dose is due.
        </p>
      )}

      {dose.state === "taken" && dose.late && dose.takenAt && (
        <p className="mt-1 text-xs text-gray-500">
          Took it at {formatWhen(dose.takenAt, now)}. Logged afterwards.
        </p>
      )}

      {canLate && !logging && (
        <div className="mt-2">
          <p className="text-xs text-gray-500">
            {dose.state === "missed"
              ? "You marked this dose as missed. If you did take it, you can fix that until "
              : "Nothing was logged for this dose. Please don't take it now to catch up. If you did take it earlier, you can record it until "}
            {formatWhen(lateLogDeadline(dose), now)}.
          </p>
          <button
            type="button"
            onClick={() => setLogging(true)}
            className="mt-2 rounded-lg border border-teal bg-white px-4 py-2 text-sm font-semibold text-teal"
          >
            I took this earlier
          </button>
        </div>
      )}

      {canLate && logging && (
        <LateLogPanel
          dose={dose}
          now={now}
          busy={busy}
          onSave={(takenAt) => mark("taken", { takenAt })}
          onCancel={() => setLogging(false)}
        />
      )}

      {canAct && !picking && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => mark("taken")}
            className="rounded-lg bg-teal px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            Taken
          </button>

          {snoozeOptions.length > 0 && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setPicking(true)}
              className="rounded-lg border border-teal bg-white px-4 py-2 text-sm font-semibold text-teal disabled:opacity-50"
            >
              Snooze
            </button>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={() => mark("missed")}
            className="rounded-lg bg-orange px-4 py-2 text-sm font-semibold text-slate disabled:opacity-50"
          >
            Missed
          </button>
        </div>
      )}

      {canAct && picking && (
        <div className="mt-3">
          <p className="mb-2 text-sm text-slate">Remind me again in:</p>
          <div className="flex flex-wrap gap-2">
            {snoozeOptions.map((minutes) => (
              <button
                key={minutes}
                type="button"
                disabled={busy}
                onClick={() => mark("snoozed", { snoozeMinutes: minutes })}
                className="rounded-lg border border-teal bg-white px-4 py-2 text-sm font-semibold text-teal disabled:opacity-50"
              >
                {minutes} min
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPicking(false)}
              className="px-3 py-2 text-sm text-gray-500"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
