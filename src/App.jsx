import { useState, useEffect, useCallback } from "react";

import { getDrugs, getDoseLogs, markDose } from "./db";
import { DISCLAIMER } from "./format.js";

import AddDrugForm from "./AddDrugForm";
import TodaySchedule from "./TodaySchedule";
import History from "./History";
import Reminders from "./DoseReminders";

export default function App() {
  const [drugs, setDrugs] = useState([]);
  const [doseLogs, setDoseLogs] = useState([]);
  const [activeTab, setActiveTab] = useState("today");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    try {
      setError("");

      const [drugData, logData] = await Promise.all([
        getDrugs(),
        getDoseLogs(),
      ]);

      setDrugs(drugData);
      setDoseLogs(logData);
    } catch (err) {
      console.error("Error loading data:", err);
      setError(err.message || "Could not load your medications.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // options: { snoozeMinutes } for a snooze, { takenAt } for "I took this earlier"
  async function handleMarkDose(dose, status, options = {}) {
    try {
      await markDose(dose.drugId, dose.scheduledTime, status, dose.drugName, {
        date: dose.date,
        ...options,
      });

      await loadData();
    } catch (err) {
      console.error("Error marking dose:", err);
      setError(err.message || "Could not update dose.");
    }
  }

  // After saving a drug, reload and show its doses on the Today tab
  async function handleDrugAdded() {
    await loadData();
    setActiveTab("today");
  }

  return (
    <div className="min-h-screen bg-offwhite p-6">

      {/* Header */}
      <header className="mx-auto mb-6 max-w-3xl">
        <h1 className="text-3xl font-bold text-teal">
          DoseMate
        </h1>

        <p className="text-slate">
          Your personal medication tracker
        </p>
      </header>

      <main className="mx-auto max-w-3xl">

        {/* Reminders remain active outside the tabs */}
        <Reminders drugs={drugs} doseLogs={doseLogs} />

        {/* Error message */}
        {error && (
          <div className="mb-4 rounded-lg bg-red-100 p-3 text-red-700">
            {error}
          </div>
        )}

        {/* Navigation tabs */}
        <div className="mb-6 flex flex-wrap gap-2">

          <button
            onClick={() => setActiveTab("today")}
            className={`rounded-lg px-5 py-3 font-semibold ${
              activeTab === "today"
                ? "bg-teal text-white"
                : "bg-white text-slate"
            }`}
          >
            Today
          </button>

          <button
            onClick={() => setActiveTab("add")}
            className={`rounded-lg px-5 py-3 font-semibold ${
              activeTab === "add"
                ? "bg-teal text-white"
                : "bg-white text-slate"
            }`}
          >
            Add Drug
          </button>

          <button
            onClick={() => setActiveTab("history")}
            className={`rounded-lg px-5 py-3 font-semibold ${
              activeTab === "history"
                ? "bg-teal text-white"
                : "bg-white text-slate"
            }`}
          >
            History
          </button>

        </div>

        {/* Loading state */}
        {loading ? (
          <div className="rounded-xl bg-white p-6 text-center">
            Loading your medications...
          </div>
        ) : (

          <>
            {/* Today tab */}
            {activeTab === "today" && (
              <TodaySchedule
                drugs={drugs}
                doseLogs={doseLogs}
                onMark={handleMarkDose}
              />
            )}

            {/* Add Drug tab */}
            {activeTab === "add" && (
              <AddDrugForm
                onDrugAdded={handleDrugAdded}
              />
            )}

            {/* History tab */}
            {activeTab === "history" && (
              <History />
            )}
          </>

        )}

      </main>

      <footer className="mx-auto mt-8 max-w-3xl text-center text-xs text-slate">
        {DISCLAIMER}
      </footer>
    </div>
  );
}
