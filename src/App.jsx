import { useState, useEffect, useCallback } from "react";

import { getDrugs, getDoseLogs, markDose } from "./db";
import { APP_NAME, DISCLAIMER } from "./format.js";

import AddDrugForm from "./AddDrugForm";
import TodaySchedule from "./TodaySchedule";
import History from "./History";
import Reminders from "./DoseReminders";
import Settings from "./Settings";
import Tutorial from "./Tutorial";
import { hasSeenTutorial, markTutorialSeen } from "./settings.js";

const TABS = [
  { id: "today", label: "Today" },
  { id: "add", label: "Add Drug" },
  { id: "history", label: "History" },
  { id: "settings", label: "Settings" },
];

export default function App() {
  const [drugs, setDrugs] = useState([]);
  const [doseLogs, setDoseLogs] = useState([]);
  const [activeTab, setActiveTab] = useState("today");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showTutorial, setShowTutorial] = useState(() => !hasSeenTutorial());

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

  // Closing the tour, by Skip, Got it or Escape, means it has been seen
  function closeTutorial() {
    setShowTutorial(false);
    markTutorialSeen();
  }

  return (
    <div className="min-h-screen bg-offwhite p-6">

      {/* Header */}
      <header className="mx-auto mb-6 max-w-3xl">
        <h1 className="text-3xl font-bold text-teal">
          {APP_NAME}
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
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              aria-current={activeTab === tab.id ? "page" : undefined}
              className={`min-w-[4.5rem] flex-1 rounded-lg px-2 py-3 text-center text-sm font-semibold whitespace-nowrap ${
                activeTab === tab.id
                  ? "bg-teal text-white"
                  : "bg-white text-slate"
              }`}
            >
              {tab.label}
            </button>
          ))}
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

            {/* Settings tab */}
            {activeTab === "settings" && (
              <Settings onShowTutorial={() => setShowTutorial(true)} />
            )}
          </>

        )}

      </main>

      <footer className="mx-auto mt-8 max-w-3xl text-center text-xs text-slate">
        {DISCLAIMER}
      </footer>

      {showTutorial && <Tutorial onClose={closeTutorial} />}
    </div>
  );
}
