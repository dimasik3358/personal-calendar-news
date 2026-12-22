"use client";

import { useState } from "react";
import { Calendar, SlidersHorizontal } from "lucide-react";
import { useDashboardState } from "@/state/useDashboardState";
import { CalendarHabitsTile } from "./CalendarHabitsTile";
import { EntertainmentTile } from "./EntertainmentTile";
import { NewsFeedTile } from "./NewsFeedTile";
import { ProfileTile } from "./ProfileTile";
import { TransparencyModal } from "./TransparencyModal";

function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-slate-100/80">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-3 sm:px-6 py-3.5">
          <div className="h-6 w-56 rounded-lg bg-slate-200 animate-pulse" />
          <div className="h-8 w-28 rounded-xl bg-slate-200 animate-pulse" />
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-3 sm:px-6 py-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 xl:col-span-4 space-y-5">
            <div className="h-64 rounded-2xl border border-slate-200 bg-white p-5 animate-pulse" />
            <div className="h-96 rounded-2xl border border-slate-200 bg-white p-5 animate-pulse" />
            <div className="h-64 rounded-2xl border border-slate-200 bg-white p-5 animate-pulse" />
          </div>
          <div className="lg:col-span-7 xl:col-span-8">
            <div className="h-[680px] rounded-2xl border border-slate-200 bg-white p-5 animate-pulse" />
          </div>
        </div>
      </main>
    </div>
  );
}

export function DashboardClient() {
  const state = useDashboardState();
  const [transparencyOpen, setTransparencyOpen] = useState(false);

  if (!state.isHydrated) {
    return <DashboardSkeleton />;
  }

  const votesCount = Object.keys(state.adaptation.feedbackById).length;

  return (
    <div className="min-h-screen bg-slate-100/80 text-slate-900">
      {/* Sticky header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 sm:px-6 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white">
              <Calendar className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-base sm:text-lg font-bold text-slate-900">
                Личный календарь и новости
              </h1>
              <p className="text-[11px] text-slate-500 truncate">
                Персональный кабинет • данные сохраняются локально
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setTransparencyOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-indigo-600" />
            <span>Прозрачность</span>
            {votesCount > 0 && (
              <span className="rounded-full bg-indigo-600 px-1.5 text-[10px] font-bold text-white">
                {votesCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Main responsive tile grid */}
      <main className="mx-auto max-w-7xl px-3 sm:px-6 py-4 sm:py-6">
        {state.storageWarning && (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
            {state.storageWarning}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
          {/* Left column: Profile, Calendar & Habits, Entertainment */}
          <div className="lg:col-span-5 xl:col-span-4 space-y-4 sm:space-y-6">
            <ProfileTile
              profile={state.profile}
              age={state.age}
              zodiac={state.zodiac}
              todayKey={state.todayKey}
              onUpdateBirthDate={state.updateBirthDate}
              onToggleInterest={state.toggleInterest}
            />

            <CalendarHabitsTile
              habitsState={state.habits}
              todayKey={state.todayKey}
              selectedDate={state.selectedDate}
              onSelectDate={state.setSelectedDate}
              onAddHabit={state.addHabit}
              onToggleHabit={state.toggleHabit}
              onArchiveHabit={state.archiveHabitById}
            />

            <EntertainmentTile
              entertainment={state.entertainment}
              selectedDate={state.selectedDate}
              zodiac={state.zodiac}
              onRevealForecast={state.revealForecast}
              onDrawTarot={state.drawTarot}
              onRollDice={state.rollDice}
            />
          </div>

          {/* Right column: Real adaptive news feed */}
          <div className="lg:col-span-7 xl:col-span-8">
            <NewsFeedTile
              newsState={state.newsState}
              rankedNews={state.rankedNews}
              adaptation={state.adaptation}
              availableSnapshot={state.availableSnapshot}
              onVote={state.voteNews}
              onRefresh={() => void state.loadLiveNews({ forceRefresh: true })}
              onShowSnapshot={state.activateSnapshotFallback}
              onOpenTransparency={() => setTransparencyOpen(true)}
            />
          </div>
        </div>
      </main>

      <TransparencyModal
        open={transparencyOpen}
        onClose={() => setTransparencyOpen(false)}
        interests={state.profile.interests}
        adaptation={state.adaptation}
        onResetAdaptation={state.resetNewsAdaptation}
        onSimulateNewsError={() => void state.loadLiveNews({ simulateError: true })}
      />
    </div>
  );
}
