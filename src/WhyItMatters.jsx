import { generalMessage, moraleLine } from "./messages.js";

// The box at the top of the Today tab: a message for the day and the user's progress
export default function WhyItMatters({ stats, now }) {
  return (
    <div className="mb-4 rounded-2xl bg-mint p-4">
      <p className="text-sm font-bold text-teal">Why this matters</p>
      <p className="mt-1 text-slate">{generalMessage(now)}</p>
      <p className="mt-2 text-sm font-semibold text-slate">{moraleLine(stats)}</p>
    </div>
  );
}
