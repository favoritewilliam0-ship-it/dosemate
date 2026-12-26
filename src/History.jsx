import { useEffect, useMemo, useState } from "react";
import { getDrugs, getDoseLogs } from "./db.js";
import { adherenceStats, doseHistory } from "./adherence.js";
import { addedLabel, formatDate, formatTime, formatWhen } from "./format.js";
import useNow from "./useNow.js";

const STATUS_STYLES = {
  taken: "bg-teal text-white",
  late: "border border-teal bg-white text-teal",
  missed: "bg-orange text-slate",
  notlogged: "bg-gray-200 text-slate",
  snoozed: "bg-mint text-slate",
  due: "border border-orange bg-white text-slate",
};

const STATUS_LABELS = {
  taken: "Taken",
  late: "Taken late",
  missed: "Missed",
  notlogged: "Not logged",
  snoozed: "Snoozed",
  due: "Pending",
};

// "8 on time, 1 late, 2 not logged" (only the parts that are not zero)
function breakdown(stats) {
  return [
    [stats.onTime, "on time"],
    [stats.late, "taken late"],
    [stats.missed, "missed"],
    [stats.notLogged, "not logged"],
    [stats.pending, "pending"],
  ]
    .filter(([n]) => n > 0)
    .map(([n, label]) => `${n} ${label}`)
    .join(", ");
}

function AdherenceBadge({ stats }) {
  const { percent, taken, due } = stats;
  return (
    <div className="mb-4 rounded-2xl bg-teal p-6 text-center text-white shadow">
      <p className="text-sm">Overall adherence</p>
      <p className="text-4xl font-bold">
        {percent === null ? "No doses due yet" : `${percent}%`}
      </p>
      {percent !== null && (
        <>
          <p className="text-sm">
            {taken} of {due} doses taken
          </p>
          <p className="mt-1 text-xs">{breakdown(stats)}</p>
          {stats.fixable > 0 && (
            <p className="mt-2 text-xs">
              Forgot to log a dose you took? Add it from the Today tab within 24 hours.
            </p>
          )}
        </>
      )}
    </div>
  );
}

function HistoryRow({ dose, now }) {
  const key = dose.status === "taken" && dose.late ? "late" : dose.status;
  return (
    <div className="flex items-center justify-between border-t border-gray-100 py-2 first:border-t-0">
      <div>
        <p className="text-sm text-slate">
          {formatDate(dose.date)}, {formatTime(dose.scheduledTime)}
        </p>
        {key === "late" && dose.takenAt && (
          <p className="text-xs text-gray-500">Took it at {formatWhen(dose.takenAt, now)}</p>
        )}
      </div>
      <span className={`rounded-full px-3 py-1 text-sm font-semibold ${STATUS_STYLES[key]}`}>
        {STATUS_LABELS[key]}
      </span>
    </div>
  );
}

// One box per drug with its own adherence and its doses, newest first
function DrugHistory({ drug, rows, stats, now }) {
  return (
    <div className="mb-4 rounded-2xl border-l-4 border-teal bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-bold text-slate">{drug.name}</h3>
          {drug.dosage && <p className="text-sm text-slate">{drug.dosage}</p>}
          {drug.forName && (
            <p className="mt-1 inline-block rounded-full bg-mint px-3 py-1 text-xs font-semibold text-slate">
              For {drug.forName}
            </p>
          )}
        </div>
        <p className="text-right text-sm font-semibold text-teal">
          {stats.percent === null ? "—" : `${stats.percent}%`}
          <span className="block text-xs font-normal text-gray-500">
            {stats.taken} of {stats.due} taken
          </span>
        </p>
      </div>

      <div className="mt-2 h-2 rounded-full bg-mint">
        <div
          className="h-2 rounded-full bg-teal"
          style={{ width: `${stats.percent ?? 0}%` }}
        />
      </div>

      <p className="mt-2 text-xs text-gray-500">Added {addedLabel(drug)}</p>
      {stats.due > 0 && <p className="mb-2 text-xs text-gray-500">{breakdown(stats)}</p>}

      {rows.map((dose) => (
        <HistoryRow key={`${dose.date}-${dose.scheduledTime}`} dose={dose} now={now} />
      ))}
    </div>
  );
}

export default function History({ refreshKey = 0 }) {
  const [drugs, setDrugs] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const now = useNow(60000);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [d, l] = await Promise.all([getDrugs(), getDoseLogs()]);
        if (active) {
          setDrugs(d);
          setLogs(l);
        }
      } catch (err) {
        console.error(err);
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const stats = useMemo(() => adherenceStats(drugs, logs, now), [drugs, logs, now]);

  // Only drugs that already have a dose due appear here
  const sections = useMemo(() => {
    const rows = doseHistory(drugs, logs, now);
    return drugs
      .map((drug) => ({
        drug,
        rows: rows.filter((row) => row.drugId === drug.id),
        stats: stats.perDrug[drug.id],
      }))
      .filter((section) => section.rows.length > 0)
      .sort((a, b) => a.drug.name.localeCompare(b.drug.name));
  }, [drugs, logs, now, stats]);

  return (
    <section className="mt-4">
      <h2 className="mb-4 text-xl font-bold text-slate">History</h2>
      {loading && <p className="text-slate">Loading...</p>}
      {error && <p className="mb-3 text-red-600">Error: {error}</p>}
      {!loading && !error && (
        <>
          <AdherenceBadge stats={stats} />
          {sections.length === 0 && <p className="text-slate">No doses to show yet.</p>}
          {sections.map((section) => (
            <DrugHistory
              key={section.drug.id}
              drug={section.drug}
              rows={section.rows}
              stats={section.stats}
              now={now}
            />
          ))}
        </>
      )}
    </section>
  );
}
