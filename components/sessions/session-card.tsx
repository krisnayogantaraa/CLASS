import Link from "next/link";
import {
  BookOpen,
  Calendar,
  Check,
  Coins,
  MapPin,
  UserRound,
  Users,
  Video,
} from "lucide-react";
import type { SessionCard as SessionCardRow } from "@/lib/types/database";
import { formatSessionDate, formatSessionTimeRange } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type CardRecommendation = {
  score: number;
  reasons: string[];
  source: "match" | "popular";
};

type SessionCardProps = {
  session: SessionCardRow;
  userCredits: number;
  isHost?: boolean;
  isJoined?: boolean;
  recommendation?: CardRecommendation;
};

export function SessionCard({
  session,
  userCredits,
  isHost = false,
  isJoined = false,
  recommendation,
}: SessionCardProps) {
  const isMentorClass = session.type === "mentor_class";
  const isFull = session.participant_count >= session.capacity;
  const insufficientCredits =
    !isFull &&
    !isHost &&
    !isJoined &&
    session.credit_cost > 0 &&
    session.credit_cost > userCredits;

  return (
    <Link
      href={`/sessions/${session.id}`}
      className="group flex h-full flex-col rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700/30"
    >
      {/* Top row: session type, subject code, optional match score */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Badge
            variant={isMentorClass ? "mentor" : "study"}
            className="gap-1 px-2 py-0.5"
          >
            {isMentorClass ? <BookOpen size={12} /> : <Users size={12} />}
            {isMentorClass ? "Mentor Class" : "Study Session"}
          </Badge>
          <span className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-xs font-medium tabular-nums text-slate-600">
            {session.subject_code}
          </span>
        </div>

        {recommendation ? (
          <span
            className={cn(
              "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium tabular-nums",
              recommendation.source === "match"
                ? "border-teal-200 bg-teal-50 text-teal-700"
                : "border-slate-200 bg-slate-50 text-slate-600",
            )}
          >
            {recommendation.source === "match"
              ? `${recommendation.score}% match`
              : "Popular"}
          </span>
        ) : isJoined ? (
          <span className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-700">
            <Check size={12} />
            Joined
          </span>
        ) : isHost ? (
          <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-600">
            Hosting
          </span>
        ) : null}
      </div>

      {/* Title & subject */}
      <div className="mt-3">
        <h3 className="line-clamp-2 text-base font-semibold leading-snug text-slate-900 group-hover:text-blue-700">
          {session.title}
        </h3>
        <p className="mt-0.5 truncate text-xs text-slate-500">
          {session.subject_name}
        </p>
      </div>

      {/* Metadata */}
      <dl className="mt-3 flex flex-col gap-1.5 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <UserRound size={14} className="shrink-0 text-slate-400" />
          <dt className="sr-only">Host</dt>
          <dd className="truncate">{session.host_name}</dd>
        </div>

        <div className="flex items-center gap-2">
          <Calendar size={14} className="shrink-0 text-slate-400" />
          <dt className="sr-only">Schedule</dt>
          <dd className="truncate tabular-nums">
            {formatSessionDate(session.start_at)} &middot;{" "}
            {formatSessionTimeRange(session.start_at, session.end_at)}
          </dd>
        </div>

        <div className="flex items-center gap-2">
          {session.mode === "online" ? (
            <Video size={14} className="shrink-0 text-slate-400" />
          ) : (
            <MapPin size={14} className="shrink-0 text-slate-400" />
          )}
          <dt className="sr-only">Mode</dt>
          <dd className="truncate">
            {session.mode === "online"
              ? "Online"
              : session.location
                ? `Offline · ${session.location}`
                : "Offline"}
          </dd>
        </div>
      </dl>

      {/* Transparent reason chips (matched recommendation cards only) */}
      {recommendation &&
        recommendation.source === "match" &&
        recommendation.reasons.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {recommendation.reasons.slice(0, 4).map((reason) => (
            <span
              key={reason}
              className="inline-flex items-center gap-1 rounded-md border border-teal-200/80 bg-teal-50/70 px-1.5 py-0.5 text-[11px] font-medium text-teal-700"
            >
              <Check size={11} className="shrink-0" />
              {reason}
            </span>
          ))}
        </div>
      )}

      {/* Footer: capacity & credit cost */}
      <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
        <div className="flex items-center gap-1.5 text-slate-600">
          <Users size={14} className="shrink-0 text-slate-400" />
          <span className="font-medium tabular-nums text-slate-700">
            {session.participant_count}/{session.capacity}
          </span>
          {isFull && (
            <span className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
              Full
            </span>
          )}
        </div>

        <div className="flex flex-col items-end">
          {session.credit_cost > 0 ? (
            <span className="inline-flex items-center gap-1 font-medium tabular-nums text-slate-900">
              <Coins size={14} className="text-blue-700" />
              {session.credit_cost}{" "}
              {session.credit_cost === 1 ? "credit" : "credits"}
            </span>
          ) : (
            <span className="font-medium text-teal-700">Free</span>
          )}
          {insufficientCredits && (
            <span className="text-[11px] text-amber-700">
              Insufficient credits
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
