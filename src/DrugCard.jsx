import DoseCard from "./DoseCard.jsx";
import { dailyPattern } from "./schedule.js";
import { addedLabel, amountText, formatTime, formatWhen } from "./format.js";
import { drugMessage } from "./messages.js";
import DrugPhoto from "./DrugPhoto.jsx";

// One box per drug: its details on top, its doses underneath
export default function DrugCard({ drug, doses, next, now, onMark }) {
  // Doses from an earlier day that still need a log are listed, but today's progress ignores them
  const todays = doses.filter((dose) => !dose.earlier);
  const taken = todays.filter((dose) => dose.state === "taken").length;
  const percent = todays.length === 0 ? 0 : Math.round((taken / todays.length) * 100);
  const days = Number(drug.durationDays);
  const amount = amountText(drug);
  const why = drugMessage(drug);

  return (
    <div className="mb-4 rounded-2xl border-l-4 border-teal bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-3">
          <DrugPhoto drug={drug} className="h-14 w-14" />
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-slate">{drug.name}</h3>
            {drug.dosage && <p className="text-sm text-slate">{drug.dosage}</p>}
            {drug.purpose && <p className="text-sm text-slate">Taken for: {drug.purpose}</p>}
            {drug.forName && (
              <p className="mt-1 inline-block rounded-full bg-mint px-3 py-1 text-xs font-semibold text-slate">
                For {drug.forName}
              </p>
            )}
          </div>
        </div>
        {todays.length > 0 && (
          <p className="text-sm font-semibold text-teal">
            {taken} of {todays.length} taken
          </p>
        )}
      </div>

      {todays.length > 0 && (
        <div className="mt-2 h-2 rounded-full bg-mint">
          <div className="h-2 rounded-full bg-teal" style={{ width: `${percent}%` }} />
        </div>
      )}

      {drug.instructions && (
        <p className="mt-2 text-sm text-slate">
          <span className="font-semibold">Doctor's or pharmacist's instructions:</span> {drug.instructions}
        </p>
      )}

      {why && (
        <details className="mt-2 text-sm text-slate">
          <summary className="cursor-pointer font-semibold text-teal">Why this matters</summary>
          <p className="mt-1">{why}</p>
        </details>
      )}

      {drug.source && <p className="mt-2 text-xs text-gray-500">From: {drug.source}</p>}
      <p className={`${drug.source ? "" : "mt-2 "}text-xs text-gray-500`}>Added {addedLabel(drug)}</p>
      <p className="text-xs text-gray-500">
        Doses at {dailyPattern(drug).map(formatTime).join(", ")} for {days} day
        {days === 1 ? "" : "s"}
      </p>
      <p className="mb-2 text-xs text-gray-500">
        {next ? `Next dose: ${formatWhen(next.dueAt, now)}` : "Course finished"}
      </p>

      {doses.length === 0 ? (
        <p className="border-t border-gray-100 pt-3 text-sm text-gray-500">
          No doses today.
        </p>
      ) : (
        doses.map((dose) => (
          <DoseCard
            key={`${dose.date}-${dose.scheduledTime}`}
            dose={dose}
            now={now}
            amountText={amount}
            onMark={onMark}
          />
        ))
      )}
    </div>
  );
}
