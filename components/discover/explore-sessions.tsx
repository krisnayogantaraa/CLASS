"use client";

import { useMemo, useState } from "react";
import { Search, SearchX, X } from "lucide-react";
import type { SessionCard as SessionCardRow, SessionType, Subject } from "@/lib/types/database";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SessionCard } from "@/components/sessions/session-card";

type SubjectChip = Pick<Subject, "id" | "code" | "name">;
type TypeFilter = "all" | SessionType;

type ExploreSessionsProps = {
  sessions: SessionCardRow[];
  subjects: SubjectChip[];
  userCredits: number;
  currentUserId: string;
  joinedSessionIds: string[];
};

export function ExploreSessions({
  sessions,
  subjects,
  userCredits,
  currentUserId,
  joinedSessionIds,
}: ExploreSessionsProps) {
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [query, setQuery] = useState("");

  const joinedSet = useMemo(() => new Set(joinedSessionIds), [joinedSessionIds]);

  const counts = useMemo(() => {
    let mentor = 0;
    let study = 0;
    for (const s of sessions) {
      if (s.type === "mentor_class") mentor++;
      else study++;
    }
    return { all: sessions.length, mentor_class: mentor, study_session: study };
  }, [sessions]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sessions.filter((s) => {
      if (typeFilter !== "all" && s.type !== typeFilter) return false;
      if (subjectId !== null && s.subject_id !== subjectId) return false;
      if (q) {
        const haystack =
          `${s.title} ${s.subject_code} ${s.subject_name} ${s.host_name} ${s.tags.join(" ")}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [sessions, typeFilter, subjectId, query]);

  const hasActiveFilters = typeFilter !== "all" || subjectId !== null || query.trim() !== "";

  function resetFilters() {
    setTypeFilter("all");
    setSubjectId(null);
    setQuery("");
  }

  const tabs: { value: TypeFilter; label: string; count: number }[] = [
    { value: "all", label: "All", count: counts.all },
    { value: "mentor_class", label: "Mentor Classes", count: counts.mentor_class },
    { value: "study_session", label: "Study Sessions", count: counts.study_session },
  ];

  return (
    <div className="flex flex-col gap-4">
      {/* Controls row: type tabs + search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Session type"
          className="inline-flex w-fit rounded-lg border border-slate-200 bg-white p-0.5"
        >
          {tabs.map((tab) => {
            const active = typeFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTypeFilter(tab.value)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors",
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

        <div className="relative w-full sm:max-w-xs">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title, topic, or host..."
            aria-label="Search sessions"
            className="pl-9 pr-8"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Subject filter chips */}
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by subject">
        <button
          type="button"
          aria-pressed={subjectId === null}
          onClick={() => setSubjectId(null)}
          className={cn(
            "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
            subjectId === null
              ? "border-blue-200 bg-blue-50 text-blue-700"
              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900",
          )}
        >
          All Subjects
        </button>
        {subjects.map((subject) => {
          const active = subjectId === subject.id;
          return (
            <button
              key={subject.id}
              type="button"
              aria-pressed={active}
              onClick={() => setSubjectId(active ? null : subject.id)}
              title={subject.name}
              className={cn(
                "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs transition-colors",
                active
                  ? "border-blue-200 bg-blue-50 font-medium text-blue-700"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900",
              )}
            >
              <span className="font-medium tabular-nums">{subject.code}</span>
              <span className="hidden text-slate-500 sm:inline">
                {subject.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Results grid or empty state */}
      {filtered.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((session) => (
            <SessionCard
              key={session.id}
              session={session}
              userCredits={userCredits}
              isHost={session.host_id === currentUserId}
              isJoined={joinedSet.has(session.id)}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
          <SearchX size={20} className="text-slate-400" />
          <p className="mt-3 text-sm font-medium text-slate-900">
            No matching sessions found
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try another subject, switch session type, or clear your search query.
          </p>
          {hasActiveFilters && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={resetFilters}
            >
              Reset filters
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
