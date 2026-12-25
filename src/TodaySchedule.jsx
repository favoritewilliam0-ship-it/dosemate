import { useMemo } from "react";
import { todaysDoses, recentDoses, nextDose, doseKey } from "./schedule.js";
import { latestLogs, doseState, adherenceStats } from "./adherence.js";
import useNow from "./useNow.js";
import DrugCard from "./DrugCard.jsx";
import WhyItMatters from "./WhyItMatters.jsx";

export default function TodaySchedule({ drugs, doseLogs, onMark }) {
  const now = useNow();

  // One card per drug that has doses today or doses still to come
  const cards = useMemo(() => {
    const latest = latestLogs(doseLogs);
    const withState = (dose, extra = {}) => {
      const entry = latest[doseKey(dose)];
      return {
        ...dose,
        state: doseState(dose, entry, now),
        snoozeUntil: entry?.snoozeUntil ?? null,
        late: entry?.late ?? false,
        takenAt: entry?.takenAt ?? null,
        ...extra,
      };
    };

    const doses = [
      // Doses from an earlier day that were never logged can still be recorded.
      // Ones just recorded late stay in the list so the user sees they were saved.
      ...recentDoses(drugs, now)
        .map((dose) => withState(dose, { earlier: true }))
        .filter((dose) => dose.state === "notlogged" || (dose.state === "taken" && dose.late)),
      ...todaysDoses(drugs, now).map((dose) => withState(dose)),
    ];

    return drugs
      .map((drug) => ({
        drug,
        doses: doses.filter((dose) => dose.drugId === drug.id),
        next: nextDose(drug, now),
      }))
      .filter((card) => card.doses.length > 0 || card.next)
      .sort((a, b) => a.drug.name.localeCompare(b.drug.name));
  }, [drugs, doseLogs, now]);

  const stats = useMemo(() => adherenceStats(drugs, doseLogs, now), [drugs, doseLogs, now]);

  if (cards.length === 0) {
    return (
      <div className="rounded-xl bg-white p-6 text-center shadow-sm">
        <h3 className="font-bold text-slate">
          {drugs.length === 0 ? "No medications yet" : "All courses finished"}
        </h3>
        <p className="mt-2 text-sm text-gray-500">
          {drugs.length === 0
            ? "Add a medication to start tracking your doses."
            : "Add a new medication to keep tracking."}
        </p>
      </div>
    );
  }

  return (
    <section>
      <WhyItMatters stats={stats} now={now} />
      <h2 className="mb-4 text-xl font-bold text-slate">Today's schedule</h2>

      {cards.map((card) => (
        <DrugCard
          key={card.drug.id}
          drug={card.drug}
          doses={card.doses}
          next={card.next}
          now={now}
          onMark={onMark}
        />
      ))}
    </section>
  );
}
