import { useMemo } from "react";
import useNow from "./useNow.js";
import WhyItMatters from "./WhyItMatters.jsx";
import DrugPhoto from "./DrugPhoto.jsx";
import { amountText, formatDate, formatWhen } from "./format.js";
import { dateKey } from "./schedule.js";
import { greeting, homeSummary, untilText } from "./home.js";

function Card({ accent, children }) {
  return (
    <div className={`mb-4 rounded-2xl bg-white p-4 shadow-sm ${accent ? `border-l-4 ${accent}` : ""}`}>
      {children}
    </div>
  );
}

// The dose to look at first: what can be taken now, or what comes next
function NextDose({ drugs, summary, now }) {
  const { open, next } = summary;
  const drugOf = (dose) => drugs.find((drug) => drug.id === dose.drugId);
  const label = (dose) => {
    const amount = amountText(drugOf(dose));
    return amount ? `${dose.drugName}, ${amount}` : dose.drugName;
  };

  if (open.length > 0) {
    return (
      <Card accent="border-orange">
        <h3 className="text-sm font-bold text-slate">Due now</h3>
        {open.slice(0, 3).map((dose) => (
          <div
            key={`${dose.drugId}-${dose.date}-${dose.scheduledTime}`}
            className="mt-2 flex items-center gap-3"
          >
            <DrugPhoto drug={drugOf(dose)} className="h-14 w-14" />
            <div>
              <p className="text-lg font-bold text-slate">{label(dose)}</p>
              <p className="text-sm text-slate">
                {dose.state === "snoozed"
                  ? `Snoozed until ${formatWhen(dose.snoozeUntil, now)}`
                  : `Due ${formatWhen(dose.dueAt, now)}`}
              </p>
            </div>
          </div>
        ))}
        {open.length > 3 && (
          <p className="mt-2 text-sm text-slate">and {open.length - 3} more</p>
        )}
      </Card>
    );
  }

  if (next) {
    const until = untilText(next.dueAt, now);
    return (
      <Card accent="border-teal">
        <h3 className="text-sm font-bold text-slate">Next dose</h3>
        <div className="mt-2 flex items-center gap-3">
          <DrugPhoto drug={drugOf(next)} className="h-14 w-14" />
          <div>
            <p className="text-lg font-bold text-slate">{label(next)}</p>
            <p className="text-sm text-slate">
              {formatWhen(next.dueAt, now)}
              {until && ` (${until})`}
            </p>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <h3 className="font-bold text-slate">
        {drugs.length === 0 ? "No medicines yet" : "No more doses"}
      </h3>
      <p className="mt-1 text-sm text-gray-600">
        {drugs.length === 0
          ? "Add your first medicine to start getting reminders."
          : "All your courses are finished. Add a new medicine to keep tracking."}
      </p>
    </Card>
  );
}

// The first screen: what to take next, today's progress and the overall score
export default function Home({ drugs, doseLogs, onGo }) {
  const now = useNow();
  const summary = useMemo(() => homeSummary(drugs, doseLogs, now), [drugs, doseLogs, now]);
  const { today, stats, fixable } = summary;
  const percent = today.total === 0 ? 0 : Math.round((today.taken / today.total) * 100);

  return (
    <section>
      <h2 className="text-xl font-bold text-slate">{greeting(now)}</h2>
      <p className="mb-4 text-sm text-gray-600">{formatDate(dateKey(now))}</p>

      <NextDose drugs={drugs} summary={summary} now={now} />

      <div className="mb-4 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onGo("add")}
          className="rounded-lg bg-orange px-3 py-3 text-sm font-semibold text-slate"
        >
          Add a drug
        </button>
        <button
          type="button"
          onClick={() => onGo("today")}
          className="rounded-lg border border-teal bg-white px-3 py-3 text-sm font-semibold text-teal"
        >
          See today's doses
        </button>
      </div>

      {fixable > 0 && (
        <Card accent="border-orange">
          <h3 className="text-sm font-bold text-slate">
            {fixable} {fixable === 1 ? "dose" : "doses"} not logged
          </h3>
          <p className="mt-1 text-sm text-slate">
            If you took {fixable === 1 ? "it" : "them"}, you can still record{" "}
            {fixable === 1 ? "it" : "them"} for 24 hours. Open Today and tap I took this earlier.
          </p>
        </Card>
      )}

      <Card>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate">Today's progress</h3>
          {today.total > 0 && (
            <p className="text-sm font-semibold text-teal">
              {today.taken} of {today.total} taken
            </p>
          )}
        </div>
        {today.total > 0 ? (
          <div className="mt-2 h-2 rounded-full bg-mint">
            <div className="h-2 rounded-full bg-teal" style={{ width: `${percent}%` }} />
          </div>
        ) : (
          <p className="mt-1 text-sm text-gray-600">No doses today.</p>
        )}
      </Card>

      <div className="mb-4 rounded-2xl bg-teal p-4 text-center text-white shadow">
        <p className="text-sm">Overall adherence</p>
        <p className="text-3xl font-bold">
          {stats.percent === null ? "No doses due yet" : `${stats.percent}%`}
        </p>
        {stats.percent !== null && (
          <p className="text-sm">
            {stats.taken} of {stats.due} {stats.due === 1 ? "dose" : "doses"} taken
          </p>
        )}
        <button
          type="button"
          onClick={() => onGo("history")}
          className="mt-3 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-teal"
        >
          See history
        </button>
      </div>

      <WhyItMatters stats={stats} now={now} />
    </section>
  );
}
