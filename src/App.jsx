import { useState, useEffect, useCallback } from "react";

import { getDrugs, getDoseLogs, markDose } from "./db";
import { APP_NAME, DISCLAIMER } from "./format.js";

import AddDrugForm from "./AddDrugForm";
import TodaySchedule from "./TodaySchedule";
import History from "./History";
import Reminders from "./DoseReminders";
import Settings from "./Settings";
import Home from "./Home";
import BottomNav from "./BottomNav";
import Tutorial from "./Tutorial";
import { hasSeenTutorial, markTutorialSeen } from "./settings.js";

export default function App() {
  const [drugs, setDrugs] = useState([]);
  const [doseLogs, setDoseLogs] = useState([]);
  const [activeTab, setActiveTab] = useState("home");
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

  // Every screen opens at its top, like a new page
  function goTo(tab) {
    setActiveTab(tab);
    window.scrollTo(0, 0);
  }

  // After saving a drug, reload and show its doses on the Today tab
  async function handleDrugAdded() {
    await loadData();
    goTo("today");
  }

  // Closing the tour, by Skip, Got it or Escape, means it has been seen
  function closeTutorial() {
    setShowTutorial(false);
    markTutorialSeen();
  }

  return (
    <div className="min-h-screen bg-offwhite p-6 pb-32">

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

        {/* Loading state */}
        {loading ? (
          <div className="rounded-xl bg-white p-6 text-center">
            Loading your medications...
          </div>
        ) : (

          <>
            {/* Home tab */}
            {activeTab === "home" && (
              <Home drugs={drugs} doseLogs={doseLogs} onGo={goTo} />
            )}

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
              <Settings onShowTutorial={() => setShowTutorial(true)} onAccountChange={loadData} />
            )}
          </>

        )}

      </main>

      <footer className="mx-auto mt-8 max-w-3xl text-center text-xs text-slate">
        {DISCLAIMER}
      </footer>

      <BottomNav active={activeTab} onChange={goTo} />

      {showTutorial && <Tutorial onClose={closeTutorial} />}
    </div>
  );
}
