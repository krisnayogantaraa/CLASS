"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Calendar, Compass, Plus } from "lucide-react";
import type { SessionCard as SessionCardRow } from "@/lib/types/database";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { SessionCard } from "@/components/sessions/session-card";

type TabKey = "enrolled" | "hosting";

type MySessionsTabsProps = {
  enrolled: SessionCardRow[];
  hosting: SessionCardRow[];
  userCredits: number;
  nowIso: string;
};

function splitByTime(sessions: SessionCardRow[], nowMs: number) {
  const upcoming: SessionCardRow[] = [];
  const past: SessionCardRow[] = [];
  for (const s of sessions) {
    if (s.status === "scheduled" && new Date(s.start_at).getTime() > nowMs) {
      upcoming.push(s);
    } else {
      past.push(s);
    }
  }
  // Upcoming: soonest first; Past: most recent first
  upcoming.sort((a, b) => new Date(a.start_at).getTime() - new Date(b.start_at).getTime());
  past.sort((a, b) => new Date(b.start_at).getTime() - new Date(a.start_at).getTime());
  return { upcoming, past };
}

export function MySessionsTabs({
  enrolled,
  hosting,
  userCredits,
  nowIso,
}: MySessionsTabsProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("enrolled");
  const nowMs = useMemo(() => new Date(nowIso).getTime(), [nowIso]);

  const currentList = activeTab === "enrolled" ? enrolled : hosting;
  const { upcoming, past } = useMemo(
    () => splitByTime(currentList, nowMs),
    [currentList, nowMs],
  );

  const tabs: { key: TabKey; label: string; count: number }[] = [
    { key: "enrolled", label: "Enrolled", count: enrolled.length },
    { key: "hosting", label: "Hosting", count: hosting.length },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* Tab bar */}
      <div
        role="tablist"
        aria-label="My sessions"
        className="inline-flex w-fit rounded-lg border border-slate-200 bg-white p-0.5"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-sm transition-colors",
                active
                  ? "bg-slate-100 font-medium text-slate-900"
                  : "text-slate-600 hover:text-slate-900",
              )}
            >
              {tab.label}
              <span className="text-xs tabular-nums text-slate-500">
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Content */}
      {currentList.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
          <Calendar size={20} className="text-slate-400" />
          <p className="mt-3 text-sm font-medium text-slate-900">
            {activeTab === "enrolled"
              ? "You haven't joined any sessions yet"
              : "You aren't hosting any sessions yet"}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {activeTab === "enrolled"
              ? "Browse upcoming mentor classes and study sessions to reserve a seat."
              : "Share what you know as a peer mentor or start a collaborative study group."}
          </p>
          <Button asChild size="sm" className="mt-4">
            {activeTab === "enrolled" ? (
              <Link href="/discover">
                <Compass size={16} />
                Explore Discover
              </Link>
            ) : (
              <Link href="/sessions/new">
                <Plus size={16} />
                Create Session
              </Link>
            )}
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          {upcoming.length > 0 && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  Upcoming
                </h2>
                <span className="text-xs tabular-nums text-slate-500">
                  {upcoming.length} {upcoming.length === 1 ? "session" : "sessions"}
                </span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {upcoming.map((session) => (
                  <SessionCard
                    key={session.id}
                    session={session}
                    userCredits={userCredits}
                    isJoined={activeTab === "enrolled"}
                    isHost={activeTab === "hosting"}
                  />
                ))}
              </div>
            </div>
          )}

          {past.length > 0 && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between border-t border-slate-200 pt-6">
                <h2 className="text-sm font-semibold text-slate-700">
                  Past &amp; Completed
                </h2>
                <span className="text-xs tabular-nums text-slate-500">
                  {past.length} {past.length === 1 ? "session" : "sessions"}
                </span>
              </div>
              <div className="grid gap-4 opacity-90 sm:grid-cols-2 lg:grid-cols-3">
                {past.map((session) => (
                  <SessionCard
                    key={session.id}
                    session={session}
                    userCredits={userCredits}
                    isJoined={activeTab === "enrolled"}
                    isHost={activeTab === "hosting"}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
