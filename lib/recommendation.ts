/**
 * Rule-based session recommendation (no ML, fully transparent).
 *
 * Pure TypeScript: no I/O, no framework imports. Same inputs always give the same output,
 * so every score can be explained and unit-tested.
 *
 * Pipeline
 *   1. Hard filter  - scheduled, upcoming, not full, not hosted by the user, not joined yet.
 *   2. Scoring      - seven additive rules, 100 points maximum (see RULE_WEIGHTS).
 *   3. Ranking      - score desc, tie-break by earliest start; top 6 with score >= 40.
 *   4. Cold start   - fewer than 3 matches: pad with the most popular upcoming sessions.
 */

import { TIME_SLOTS } from "./constants";
import type { Profile, SessionCard, TimeSlot } from "./types/database";

// -----------------------------------------------------------------------------
// Configuration
// -----------------------------------------------------------------------------

export const RULE_WEIGHTS = {
  /** R1: the session's subject is one of the user's target subjects. */
  targetSubject: 35,
  /** R2: the session's subject belongs to the user's major. */
  sameMajor: 15,
  /** R3: points per overlapping topic tag, capped. */
  topicTagEach: 5,
  topicTagMax: 15,
  /** R4: session mode equals the preferred mode (reduced when the user accepts any mode). */
  preferredMode: 15,
  preferredModeAny: 10,
  /** R5: session starts inside one of the user's preferred time slots (WIB). */
  preferredSlot: 10,
  /** R6: session starts within the next 72 hours. */
  startingSoon: 5,
  /** R7: at least 30% of the seats are still free. */
  seatsAvailable: 5,
} as const;

export const MAX_SCORE =
  RULE_WEIGHTS.targetSubject +
  RULE_WEIGHTS.sameMajor +
  RULE_WEIGHTS.topicTagMax +
  RULE_WEIGHTS.preferredMode +
  RULE_WEIGHTS.preferredSlot +
  RULE_WEIGHTS.startingSoon +
  RULE_WEIGHTS.seatsAvailable; // 100

export const MIN_RECOMMENDATION_SCORE = 40;
export const MAX_RECOMMENDATIONS = 6;
/** Below this many matches the list is padded with popular sessions. */
export const MIN_RECOMMENDATIONS = 3;

const STARTING_SOON_HOURS = 72;
const SEATS_AVAILABLE_RATIO = 0.3;
const JAKARTA_OFFSET_HOURS = 7;
const MS_PER_HOUR = 60 * 60 * 1000;

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export type RecommendationProfile = Pick<
  Profile,
  "id" | "major" | "interest_subject_ids" | "interest_tags" | "preferred_mode" | "preferred_slots"
>;

export type RecommendationSession = Pick<
  SessionCard,
  | "id"
  | "host_id"
  | "subject_id"
  | "subject_major"
  | "tags"
  | "mode"
  | "start_at"
  | "capacity"
  | "participant_count"
  | "status"
>;

export type ScoreResult = {
  /** 0-100 */
  score: number;
  /** Short English labels, in rule order (R1..R7). */
  reasons: string[];
};

export type Recommendation<S extends RecommendationSession = RecommendationSession> =
  ScoreResult & {
    session: S;
    /** "match" passed the score threshold; "popular" is a cold-start filler. */
    source: "match" | "popular";
  };

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

/** Hour of day (0-23) in Asia/Jakarta, which has no DST. */
function jakartaHour(date: Date): number {
  return new Date(date.getTime() + JAKARTA_OFFSET_HOURS * MS_PER_HOUR).getUTCHours();
}

/** Time slot (WIB) a start time falls in, or null for 22:00-06:00. */
export function getTimeSlot(date: Date): TimeSlot | null {
  const hour = jakartaHour(date);
  const slot = TIME_SLOTS.find((s) => hour >= s.startHour && hour < s.endHour);
  return slot ? slot.value : null;
}

function slotLabel(slot: TimeSlot): string {
  return TIME_SLOTS.find((s) => s.value === slot)?.label ?? slot;
}

function seatsLeft(session: RecommendationSession): number {
  return session.capacity - session.participant_count;
}

function toIdSet(ids: ReadonlySet<string> | readonly string[]): ReadonlySet<string> {
  return ids instanceof Set ? ids : new Set(ids);
}

// -----------------------------------------------------------------------------
// Step 1: hard filter
// -----------------------------------------------------------------------------

export function isEligible(
  profile: Pick<Profile, "id">,
  session: RecommendationSession,
  joinedSessionIds: ReadonlySet<string> | readonly string[],
  now: Date = new Date(),
): boolean {
  return (
    session.status === "scheduled" &&
    new Date(session.start_at).getTime() > now.getTime() &&
    seatsLeft(session) > 0 &&
    session.host_id !== profile.id &&
    !toIdSet(joinedSessionIds).has(session.id)
  );
}

// -----------------------------------------------------------------------------
// Step 2: scoring
// -----------------------------------------------------------------------------

/**
 * Scores one session for one user. Does not apply the hard filter; use
 * `isEligible` or `getRecommendedSessions` for that.
 *
 * `joinedSessionIds` is accepted so a joined session never scores as a recommendation.
 */
export function scoreSession(
  profile: RecommendationProfile,
  session: RecommendationSession,
  joinedSessionIds: ReadonlySet<string> | readonly string[] = [],
  now: Date = new Date(),
): ScoreResult {
  if (toIdSet(joinedSessionIds).has(session.id)) {
    return { score: 0, reasons: [] };
  }

  let score = 0;
  const reasons: string[] = [];
  const start = new Date(session.start_at);

  // R1: Target Subject
  if (profile.interest_subject_ids.includes(session.subject_id)) {
    score += RULE_WEIGHTS.targetSubject;
    reasons.push("Target Subject");
  }

  // R2: Same Major
  if (profile.major && session.subject_major === profile.major) {
    score += RULE_WEIGHTS.sameMajor;
    reasons.push("Same Major");
  }

  // R3: Topic Tags (case-insensitive overlap)
  const interestTags = new Set(profile.interest_tags.map((t) => t.toLowerCase()));
  const matchedTags = [...new Set(session.tags.map((t) => t.toLowerCase()))].filter((t) =>
    interestTags.has(t),
  );
  if (matchedTags.length > 0) {
    score += Math.min(matchedTags.length * RULE_WEIGHTS.topicTagEach, RULE_WEIGHTS.topicTagMax);
    reasons.push(`Topics: ${matchedTags.slice(0, 3).join(", ")}`);
  }

  // R4: Preferred Mode
  if (profile.preferred_mode === session.mode) {
    score += RULE_WEIGHTS.preferredMode;
    reasons.push(session.mode === "online" ? "Online" : "Offline");
  } else if (profile.preferred_mode === "any") {
    score += RULE_WEIGHTS.preferredModeAny;
    reasons.push(session.mode === "online" ? "Online" : "Offline");
  }

  // R5: Preferred Time Slot (WIB)
  const slot = getTimeSlot(start);
  if (slot && profile.preferred_slots.includes(slot)) {
    score += RULE_WEIGHTS.preferredSlot;
    reasons.push(`${slotLabel(slot)} Slot`);
  }

  // R6: Starting Soon (within 72h)
  const hoursUntilStart = (start.getTime() - now.getTime()) / MS_PER_HOUR;
  if (hoursUntilStart > 0 && hoursUntilStart <= STARTING_SOON_HOURS) {
    score += RULE_WEIGHTS.startingSoon;
    reasons.push("Starting Soon");
  }

  // R7: Seats Available (>= 30% of capacity still free)
  if (session.capacity > 0 && seatsLeft(session) / session.capacity >= SEATS_AVAILABLE_RATIO) {
    score += RULE_WEIGHTS.seatsAvailable;
    reasons.push("Seats Available");
  }

  return { score, reasons };
}

// -----------------------------------------------------------------------------
// Steps 3-4: ranking and cold start
// -----------------------------------------------------------------------------

const byStartAsc = (a: RecommendationSession, b: RecommendationSession) =>
  new Date(a.start_at).getTime() - new Date(b.start_at).getTime();

export function getRecommendedSessions<S extends RecommendationSession>(
  profile: RecommendationProfile,
  sessions: readonly S[],
  joinedSessionIds: ReadonlySet<string> | readonly string[],
  now: Date = new Date(),
): Recommendation<S>[] {
  const joined = toIdSet(joinedSessionIds);
  const candidates = sessions.filter((s) => isEligible(profile, s, joined, now));

  const scored = candidates.map((session) => ({
    session,
    ...scoreSession(profile, session, joined, now),
  }));

  const matches: Recommendation<S>[] = scored
    .filter((r) => r.score >= MIN_RECOMMENDATION_SCORE)
    .sort((a, b) => b.score - a.score || byStartAsc(a.session, b.session))
    .slice(0, MAX_RECOMMENDATIONS)
    .map((r) => ({ ...r, source: "match" as const }));

  if (matches.length >= MIN_RECOMMENDATIONS) return matches;

  // Cold start: pad with the most popular upcoming sessions, nearest first on ties.
  const picked = new Set(matches.map((m) => m.session.id));
  const popular: Recommendation<S>[] = scored
    .filter((r) => !picked.has(r.session.id))
    .sort(
      (a, b) =>
        b.session.participant_count - a.session.participant_count ||
        byStartAsc(a.session, b.session),
    )
    .slice(0, MIN_RECOMMENDATIONS - matches.length)
    .map((r) => ({ session: r.session, score: r.score, reasons: ["Popular"], source: "popular" as const }));

  return [...matches, ...popular];
}
