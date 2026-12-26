import { useState } from "react";
import { APP_NAME, DISCLAIMER } from "./format.js";
import Help from "./Help.jsx";
import Account from "./Account.jsx";
import {
  THEMES,
  TEXT_SIZES,
  loadSettings,
  saveSettings,
  applySettings,
} from "./settings.js";

// A row of big buttons where exactly one is chosen
function Choice({ label, options, value, onChange }) {
  return (
    <div className="mb-6">
      <p className="mb-2 font-semibold text-slate">{label}</p>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
        {options.map((option) => {
          const chosen = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={chosen}
              onClick={() => onChange(option.value)}
              className={`rounded-lg px-4 py-3 font-semibold ${
                chosen ? "bg-teal text-white" : "border border-teal bg-white text-teal"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function Settings({ onShowTutorial, onAccountChange }) {
  const [settings, setSettings] = useState(loadSettings);

  function change(key, value) {
    const next = { ...settings, [key]: value };
    setSettings(next);
    saveSettings(next);
    applySettings(next);
  }

  return (
    <section>
      <h2 className="mb-4 text-xl font-bold text-slate">Settings</h2>

      <Account onChanged={onAccountChange} />

      <div className="rounded-2xl bg-white p-6 shadow">
        <Choice
          label="Theme"
          options={THEMES}
          value={settings.theme}
          onChange={(value) => change("theme", value)}
        />

        <Choice
          label="Text size"
          options={TEXT_SIZES}
          value={settings.textSize}
          onChange={(value) => change("textSize", value)}
        />

        <div className="rounded-xl bg-mint p-4">
          <p className="text-sm font-bold text-teal">Preview</p>
          <p className="mt-1 text-slate">Paracetamol 500mg. Take 2 tablets after food.</p>
        </div>

        <p className="mt-4 text-xs text-gray-500">These settings are saved on this phone.</p>
      </div>

      <Help onShowTutorial={onShowTutorial} />

      <div className="mt-4 rounded-2xl bg-white p-6 shadow">
        <h3 className="font-bold text-slate">About {APP_NAME}</h3>
        <p className="mt-2 text-sm text-slate">{DISCLAIMER}</p>
      </div>
    </section>
  );
}
