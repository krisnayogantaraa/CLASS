import Link from "next/link";
import { Compass, SlidersHorizontal } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/data/profile";
import { getRecommendedSessions } from "@/lib/recommendation";
import { SessionCard } from "@/components/sessions/session-card";
import { ExploreSessions } from "@/components/discover/explore-sessions";

export const metadata = { title: "Discover | C.L.A.S.S." };
export const dynamic = "force-dynamic";

export default async function DiscoverPage() {
  const profile = await getCurrentProfile();
  const supabase = await createClient();
  const now = new Date();

  const [sessionsRes, subjectsRes, joinedRes] = await Promise.all([
    supabase
      .from("session_cards")
      .select("*")
      .eq("status", "scheduled")
      .gt("start_at", now.toISOString())
      .order("start_at", { ascending: true }),
    supabase
      .from("subjects")
      .select("id, code, name")
      .order("code", { ascending: true }),
    supabase
      .from("session_participants")
      .select("session_id")
      .eq("user_id", profile.id)
      .neq("status", "cancelled"),
  ]);

  const sessions = sessionsRes.data ?? [];
  const subjects = subjectsRes.data ?? [];
  const joinedSessionIds = (joinedRes.data ?? []).map((row) => row.session_id);
  const joinedSet = new Set(joinedSessionIds);

  const recommended = getRecommendedSessions(profile, sessions, joinedSet, now);

  return (
    <div className="flex flex-col gap-10">
      {/* Compact page header */}
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Discover
        </h1>
        <p className="text-sm text-slate-600">
          Browse peer-led mentor classes and collaborative study sessions across campus.
        </p>
      </div>

      {/* Section 1: Rule-based Recommendations */}
      <section aria-labelledby="recommended-heading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2">
              <Compass size={16} className="text-teal-600" />
              <h2
                id="recommended-heading"
                className="text-base font-semibold tracking-tight text-slate-900"
              >
                Recommended for You
              </h2>
            </div>
            <p className="text-sm text-slate-500">
              Ranked transparently by your subjects, major, topic tags, mode, and time slot.
            </p>
          </div>
          <Link
            href="/profile"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:underline"
          >
            <SlidersHorizontal size={14} />
            Tune preferences
          </Link>
        </div>

        {recommended.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recommended.map(({ session, score, reasons, source }) => (
              <SessionCard
                key={session.id}
                session={session}
                userCredits={profile.credit_balance}
                recommendation={{ score, reasons, source }}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white px-6 py-8 text-center">
            <p className="text-sm font-medium text-slate-900">
              No recommendations right now
            </p>
            <p className="mt-1 text-sm text-slate-500">
              All upcoming sessions are either full, hosted by you, or already joined.
            </p>
          </div>
        )}
      </section>

      {/* Section 2: Explore All Sessions */}
      <section aria-labelledby="explore-heading" className="flex flex-col gap-4">
        <div className="flex flex-col gap-0.5">
          <h2
            id="explore-heading"
            className="text-base font-semibold tracking-tight text-slate-900"
          >
            Explore All Sessions
          </h2>
          <p className="text-sm text-slate-500">
            <span className="tabular-nums">{sessions.length}</span> upcoming{" "}
            {sessions.length === 1 ? "session" : "sessions"} open on campus.
          </p>
        </div>

        <ExploreSessions
          sessions={sessions}
          subjects={subjects}
          userCredits={profile.credit_balance}
          currentUserId={profile.id}
          joinedSessionIds={joinedSessionIds}
        />
      </section>
    </div>
  );
}
