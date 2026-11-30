import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Clock,
  ExternalLink,
  MapPin,
  Tag,
  Users,
  Video,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/data/profile";
import {
  formatDuration,
  formatSessionDate,
  formatSessionTimeRange,
  getInitials,
} from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { JoinSessionCard } from "@/components/sessions/join-session-card";

export const metadata = { title: "Session Detail | C.L.A.S.S." };
export const dynamic = "force-dynamic";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type ParticipantProfile = {
  id: string;
  full_name: string;
  major: string | null;
  year: number | null;
};

export default async function SessionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();

  const profile = await getCurrentProfile();
  const supabase = await createClient();

  const { data: session } = await supabase
    .from("session_cards")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!session) notFound();

  const [hostRes, participantsRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, major, year, bio")
      .eq("id", session.host_id)
      .maybeSingle(),
    supabase
      .from("session_participants")
      .select("user_id, joined_at, profiles(id, full_name, major, year)")
      .eq("session_id", id)
      .neq("status", "cancelled")
      .order("joined_at", { ascending: true }),
  ]);

  const host = hostRes.data;
  const participants: ParticipantProfile[] = (participantsRes.data ?? [])
    .map((row) => {
      const p = row.profiles;
      return Array.isArray(p) ? p[0] : p;
    })
    .filter((p): p is ParticipantProfile => Boolean(p));

  const isHost = session.host_id === profile.id;
  const isJoined = participants.some((p) => p.id === profile.id);
  const isEnded =
    session.status !== "scheduled" ||
    new Date(session.start_at).getTime() <= Date.now();
  const isMentorClass = session.type === "mentor_class";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href="/discover"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
        >
          <ArrowLeft size={16} />
          Back to Discover
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px] lg:items-start">
        {/* Left column: primary session info */}
        <div className="flex flex-col gap-5">
          {/* Header & description */}
          <Card>
            <CardContent className="flex flex-col gap-4 p-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant={isMentorClass ? "mentor" : "study"}
                  className="gap-1 px-2.5 py-0.5"
                >
                  {isMentorClass ? <BookOpen size={12} /> : <Users size={12} />}
                  {isMentorClass ? "Mentor Class" : "Study Session"}
                </Badge>
                <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium tabular-nums text-slate-700">
                  {session.subject_code} &middot; {session.subject_name}
                </span>
                {session.status !== "scheduled" && (
                  <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium capitalize text-slate-600">
                    {session.status}
                  </span>
                )}
              </div>

              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                {session.title}
              </h1>

              {session.description && (
                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">
                  {session.description}
                </p>
              )}

              {/* Schedule & mode details */}
              <dl className="grid gap-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-2">
                <div className="flex items-start gap-2.5">
                  <Calendar size={16} className="mt-0.5 shrink-0 text-slate-400" />
                  <div>
                    <dt className="text-xs font-medium text-slate-500">
                      Date &amp; Time
                    </dt>
                    <dd className="mt-0.5 font-medium tabular-nums text-slate-900">
                      {formatSessionDate(session.start_at)}
                    </dd>
                    <dd className="text-xs tabular-nums text-slate-600">
                      {formatSessionTimeRange(session.start_at, session.end_at)}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Clock size={16} className="mt-0.5 shrink-0 text-slate-400" />
                  <div>
                    <dt className="text-xs font-medium text-slate-500">Duration</dt>
                    <dd className="mt-0.5 font-medium tabular-nums text-slate-900">
                      {formatDuration(session.start_at, session.end_at)}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 sm:col-span-2">
                  {session.mode === "online" ? (
                    <Video size={16} className="mt-0.5 shrink-0 text-slate-400" />
                  ) : (
                    <MapPin size={16} className="mt-0.5 shrink-0 text-slate-400" />
                  )}
                  <div className="min-w-0">
                    <dt className="text-xs font-medium text-slate-500">
                      {session.mode === "online" ? "Online Meeting" : "Campus Location"}
                    </dt>
                    {session.mode === "online" ? (
                      isHost || isJoined ? (
                        session.meeting_url ? (
                          <dd className="mt-0.5">
                            <a
                              href={session.meeting_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 break-all font-medium text-blue-700 hover:underline"
                            >
                              {session.meeting_url}
                              <ExternalLink size={13} className="shrink-0" />
                            </a>
                          </dd>
                        ) : (
                          <dd className="mt-0.5 text-slate-700">
                            Online (meeting link will be shared by host)
                          </dd>
                        )
                      ) : (
                        <dd className="mt-0.5 text-slate-500">
                          Join session to unlock meeting link
                        </dd>
                      )
                    ) : (
                      <dd className="mt-0.5 font-medium text-slate-900">
                        {session.location || "On campus (location TBD)"}
                      </dd>
                    )}
                  </div>
                </div>
              </dl>

              {/* Topic tags */}
              {session.tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-4">
                  <Tag size={14} className="mr-0.5 text-slate-400" />
                  {session.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-700"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Host card */}
          <Card>
            <CardContent className="flex flex-col gap-3 p-5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {isMentorClass ? "Peer Mentor" : "Session Host"}
              </h2>
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-xs font-semibold text-slate-700">
                  {getInitials(host?.full_name ?? session.host_name)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900">
                    {host?.full_name ?? session.host_name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {[host?.major ?? session.host_major, host?.year ? `Class of ${host.year}` : null]
                      .filter(Boolean)
                      .join(" · ") || "Undergraduate student"}
                  </p>
                  {host?.bio && (
                    <p className="mt-2 text-sm text-slate-600">{host.bio}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Participants list */}
          <Card>
            <CardContent className="flex flex-col gap-4 p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  Participants
                </h2>
                <span className="text-xs font-medium tabular-nums text-slate-500">
                  {participants.length}/{session.capacity}
                </span>
              </div>

              {participants.length > 0 ? (
                <ul className="divide-y divide-slate-100">
                  {participants.map((participant) => (
                    <li
                      key={participant.id}
                      className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700">
                        {getInitials(participant.full_name)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-medium text-slate-900">
                            {participant.full_name}
                          </p>
                          {participant.id === profile.id && (
                            <span className="rounded border border-teal-200 bg-teal-50 px-1.5 py-0.5 text-[11px] font-medium text-teal-700">
                              You
                            </span>
                          )}
                        </div>
                        <p className="truncate text-xs text-slate-500">
                          {[participant.major, participant.year ? `Class of ${participant.year}` : null]
                            .filter(Boolean)
                            .join(" · ") || "Student"}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">
                  No participants yet. Be the first to reserve a seat.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right column: action card */}
        <JoinSessionCard
          sessionId={session.id}
          sessionType={session.type}
          creditCost={session.credit_cost}
          capacity={session.capacity}
          participantCount={session.participant_count}
          userCredits={profile.credit_balance}
          isHost={isHost}
          isJoined={isJoined}
          isEnded={isEnded}
        />
      </div>
    </div>
  );
}
