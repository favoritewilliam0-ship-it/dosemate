import { FAQ } from "./help.js";

// Common questions, and a way to see the first-time tour again
export default function Help({ onShowTutorial }) {
  return (
    <div className="mt-4 rounded-2xl bg-white p-6 shadow">
      <h3 className="font-bold text-slate">Help</h3>

      <button
        type="button"
        onClick={onShowTutorial}
        className="mt-3 rounded-lg border border-teal bg-white px-4 py-3 font-semibold text-teal"
      >
        Show the tutorial again
      </button>

      <div className="mt-4">
        {FAQ.map((item) => (
          <details key={item.q} className="border-t border-gray-100 py-3 text-slate">
            <summary className="cursor-pointer font-semibold">{item.q}</summary>
            <p className="mt-2 text-sm">{item.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
