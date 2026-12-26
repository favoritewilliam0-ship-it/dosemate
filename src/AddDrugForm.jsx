import { useState } from "react";
import { addDrug } from "./db";
import { dailyPattern, dateKey, planDoses, timeKey } from "./schedule.js";
import { AMOUNT_UNITS } from "./format.js";
import { CATEGORIES } from "./messages.js";
import PhotoPicker from "./PhotoPicker.jsx";

// The current time rounded up to the next 5 minutes, as HH:MM
function nextFiveMinutes() {
  const d = new Date();
  d.setMinutes(Math.ceil((d.getMinutes() + 1) / 5) * 5, 0, 0);
  return timeKey(d);
}

// n times spread evenly through the day, starting at `first`
function evenTimes(first, n) {
  const [h, m] = first.split(":").map(Number);
  const gap = Math.round(1440 / n / 5) * 5;
  return Array.from({ length: n }, (_, i) => {
    const mins = (h * 60 + m + i * gap) % 1440;
    const hh = String(Math.floor(mins / 60)).padStart(2, "0");
    const mm = String(mins % 60).padStart(2, "0");
    return `${hh}:${mm}`;
  });
}

export default function AddDrugForm({ onDrugAdded }) {
  const [forName, setForName] = useState("");
  const [name, setName] = useState("");
  const [dosage, setDosage] = useState("");
  const [amount, setAmount] = useState("");
  const [unit, setUnit] = useState("tablet");
  const [instructions, setInstructions] = useState("");
  const [category, setCategory] = useState("");
  const [purpose, setPurpose] = useState("");
  const [source, setSource] = useState("");
  const [photo, setPhoto] = useState("");
  const [times, setTimes] = useState(1);
  const [doseTimes, setDoseTimes] = useState(() => [nextFiveMinutes()]);
  const [duration, setDuration] = useState(1);
  const [startDate, setStartDate] = useState(() => dateKey());
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function changeCount(value) {
    setTimes(value);
    const n = Number(value);
    if (Number.isInteger(n) && n >= 1 && n <= 10) {
      setDoseTimes((prev) => (prev.length === n ? prev : evenTimes(prev[0], n)));
    }
  }

  function changeDoseTime(index, value) {
    setDoseTimes((prev) => prev.map((t, i) => (i === index ? value : t)));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!(Number(amount) > 0)) {
      setError("Enter how much to take each time, for example 2 tablets.");
      return;
    }

    if (new Set(doseTimes).size !== doseTimes.length) {
      setError("Each dose needs a different time.");
      return;
    }

    const drug = {
      doseTimes: dailyPattern({ doseTimes }),
      durationDays: Number(duration),
      startDate,
    };

    // Do not save a course whose first dose is already over
    const first = planDoses(drug)[0];
    if (first && first.endAt <= Date.now()) {
      setError(
        "The first dose time has already passed. Choose a later time or start tomorrow."
      );
      return;
    }

    setSaving(true);
    try {
      await addDrug({
        name: name.trim(),
        dosage: dosage.trim(),
        doseTimes: drug.doseTimes,
        durationDays: drug.durationDays,
        startDate,
        amountValue: Number(amount),
        amountUnit: unit,
        instructions: instructions.trim(),
        forName: forName.trim(),
        category,
        photo,
        purpose: purpose.trim(),
        source: source.trim(),
      });

      setForName("");
      setName("");
      setDosage("");
      setAmount("");
      setUnit("tablet");
      setInstructions("");
      setCategory("");
      setPurpose("");
      setSource("");
      setPhoto("");
      setTimes(1);
      setDoseTimes([nextFiveMinutes()]);
      setDuration(1);
      setStartDate(dateKey());

      if (onDrugAdded) {
        await onDrugAdded();
      }
    } catch (err) {
      console.error("Error saving drug:", err);
      setError(err.message || "Could not save medication.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl bg-white p-6 shadow">
      <h2 className="mb-4 text-xl font-bold text-slate">Add medication</h2>

      {error && <p className="mb-3 text-red-600">Error: {error}</p>}

      <input
        className="mb-3 w-full rounded-lg border p-3"
        placeholder="Who is it for? (optional, e.g. Mum)"
        maxLength={40}
        value={forName}
        onChange={(e) => setForName(e.target.value)}
      />

      <input
        className="mb-1 w-full rounded-lg border p-3"
        placeholder="Drug name (or what it looks like)"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
      />
      <p className="mb-3 text-xs text-gray-600">
        Name not written on the pack? Describe the medicine, for example "white round tablets", and
        add a photo below. Ask your pharmacist or doctor to write the name down and check it with you.
      </p>

      <input
        className="mb-3 w-full rounded-lg border p-3"
        placeholder="Strength, if you know it (e.g. 500 mg)"
        value={dosage}
        onChange={(e) => setDosage(e.target.value)}
      />

      <label className="mb-2 block text-slate" htmlFor="amount">
        How much to take each time
      </label>
      <div className="mb-3 flex gap-3">
        <input
          id="amount"
          type="number"
          min="0.01"
          step="any"
          placeholder="e.g. 2"
          className="w-full rounded-lg border p-3"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
        />
        <select
          id="unit"
          aria-label="Unit"
          className="rounded-lg border bg-white p-3"
          value={unit}
          onChange={(e) => setUnit(e.target.value)}
        >
          {AMOUNT_UNITS.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>
      </div>

      <label className="mb-2 block text-slate" htmlFor="instructions">
        Doctor's or pharmacist's instructions (optional)
      </label>
      <textarea
        id="instructions"
        rows={2}
        maxLength={300}
        className="mb-3 w-full rounded-lg border p-3"
        placeholder="e.g. after food"
        value={instructions}
        onChange={(e) => setInstructions(e.target.value)}
      />

      <label className="mb-2 block text-slate" htmlFor="category">
        What is this medicine for? (optional)
      </label>
      <select
        id="category"
        className="mb-3 w-full rounded-lg border bg-white p-3"
        value={category}
        onChange={(e) => setCategory(e.target.value)}
      >
        {CATEGORIES.map((c) => (
          <option key={c.value} value={c.value}>
            {c.label}
          </option>
        ))}
      </select>

      <label className="mb-2 block text-slate" htmlFor="purpose">
        Or type the illness (optional)
      </label>
      <input
        id="purpose"
        className="mb-3 w-full rounded-lg border p-3"
        placeholder="e.g. typhoid"
        maxLength={60}
        value={purpose}
        onChange={(e) => setPurpose(e.target.value)}
      />

      <PhotoPicker value={photo} onChange={setPhoto} />

      <label className="mb-2 block text-slate" htmlFor="source">
        Where did you get it? (optional)
      </label>
      <input
        id="source"
        className="mb-3 w-full rounded-lg border p-3"
        placeholder="e.g. General Hospital pharmacy"
        maxLength={60}
        value={source}
        onChange={(e) => setSource(e.target.value)}
      />

      <label className="mb-2 block text-slate">Times per day</label>
      <input
        type="number"
        min="1"
        max="10"
        className="mb-3 w-full rounded-lg border p-3"
        value={times}
        onChange={(e) => changeCount(e.target.value)}
        required
      />

      <p className="mb-2 text-slate">Dose times (as prescribed)</p>
      {doseTimes.map((time, index) => (
        <div key={index} className="mb-2 flex items-center gap-3">
          <label className="w-28 text-sm text-slate" htmlFor={`dose-time-${index}`}>
            {index === 0 ? "Dose 1 (first)" : `Dose ${index + 1}`}
          </label>
          <input
            id={`dose-time-${index}`}
            type="time"
            className="w-full rounded-lg border p-3"
            value={time}
            onChange={(e) => changeDoseTime(index, e.target.value)}
            required
          />
        </div>
      ))}
      <button
        type="button"
        onClick={() => setDoseTimes((prev) => evenTimes(prev[0], prev.length))}
        className="mb-3 text-sm font-semibold text-teal"
      >
        Space the doses evenly from dose 1
      </button>

      <label className="mb-2 block text-slate">Duration (days)</label>
      <input
        type="number"
        min="1"
        className="mb-3 w-full rounded-lg border p-3"
        value={duration}
        onChange={(e) => setDuration(e.target.value)}
        required
      />

      <label className="mb-2 block text-slate">Start date (day of the first dose)</label>
      <input
        type="date"
        min={dateKey()}
        className="mb-4 w-full rounded-lg border p-3"
        value={startDate}
        onChange={(e) => setStartDate(e.target.value)}
        required
      />

      <button
        type="submit"
        disabled={saving}
        className="w-full rounded-lg bg-teal p-3 font-bold text-white disabled:opacity-50"
      >
        {saving ? "Saving..." : "Save medication"}
      </button>
    </form>
  );
}
