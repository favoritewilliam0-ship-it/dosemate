import { useEffect, useRef, useState } from "react";
import { TUTORIAL_STEPS } from "./help.js";

// The first-time tour: one short step at a time, on top of the app
export default function Tutorial({ onClose }) {
  const [step, setStep] = useState(0);
  const heading = useRef(null);
  const last = step === TUTORIAL_STEPS.length - 1;
  const { title, text } = TUTORIAL_STEPS[step];

  // Each new step is read out from its title, and Escape closes the tour
  useEffect(() => {
    heading.current?.focus();
  }, [step]);

  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutorial-title"
    >
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-lg">
        <p className="text-sm font-semibold text-teal">
          Step {step + 1} of {TUTORIAL_STEPS.length}
        </p>
        <h2
          id="tutorial-title"
          ref={heading}
          tabIndex={-1}
          className="mt-1 text-xl font-bold text-slate outline-none"
        >
          {title}
        </h2>
        <p className="mt-3 text-slate">{text}</p>

        <div className="mt-6 flex items-center justify-between gap-2">
          {last ? (
            <span />
          ) : (
            <button type="button" onClick={onClose} className="px-2 py-3 font-semibold text-teal">
              Skip
            </button>
          )}
          <div className="flex gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="rounded-lg border border-teal bg-white px-4 py-3 font-semibold text-teal"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={() => (last ? onClose() : setStep(step + 1))}
              className="rounded-lg bg-teal px-4 py-3 font-semibold text-white"
            >
              {last ? "Got it" : "Next"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
