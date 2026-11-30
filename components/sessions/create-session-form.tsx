"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import {
  AlertCircle,
  BookOpen,
  Coins,
  Loader2,
  MapPin,
  Plus,
  Users,
  Video,
  X,
} from "lucide-react";
import type { SessionMode, SessionType, Subject } from "@/lib/types/database";
import { createSessionAction } from "@/app/(app)/sessions/new/actions";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type SubjectOption = Pick<Subject, "id" | "code" | "name">;

const MAX_TAGS = 6;
const DURATION_OPTIONS = [
  { minutes: 45, label: "45 min" },
  { minutes: 60, label: "60 min" },
  { minutes: 90, label: "90 min" },
  { minutes: 120, label: "120 min" },
] as const;
const CREDIT_OPTIONS = [1, 2, 3, 4, 5] as const;

function mergeTagInput(currentTags: string[], rawInput: string): string[] {
  const next = [...currentTags];
  for (const part of rawInput.split(",")) {
    if (next.length >= MAX_TAGS) break;
    const cleaned = part
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "-")
      .slice(0, 24);
    if (cleaned && !next.includes(cleaned)) {
      next.push(cleaned);
    }
  }
  return next;
}

function previewEndTime(startTime: string, durationMinutes: number): string | null {
  const match = /^(\d{2}):(\d{2})$/.exec(startTime);
  if (!match) return null;
  const total = Number(match[1]) * 60 + Number(match[2]) + durationMinutes;
  const endH = String(Math.floor(total / 60) % 24).padStart(2, "0");
  const endM = String(total % 60).padStart(2, "0");
  return `${startTime} - ${endH}:${endM} WIB`;
}

export function CreateSessionForm({
  subjects,
  defaultStartDate,
}: {
  subjects: SubjectOption[];
  defaultStartDate: string;
}) {
  const [isPending, startTransition] = useTransition();

  const [type, setType] = useState<SessionType>("mentor_class");
  const [subjectId, setSubjectId] = useState<string>(
    subjects[0] ? String(subjects[0].id) : "",
  );
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [startDate, setStartDate] = useState(defaultStartDate);
  const [startTime, setStartTime] = useState("19:00");
  const [durationMinutes, setDurationMinutes] = useState<number>(90);
  const [mode, setMode] = useState<SessionMode>("online");
  const [location, setLocation] = useState("");
  const [meetingUrl, setMeetingUrl] = useState("");
  const [capacity, setCapacity] = useState("8");
  const [creditCost, setCreditCost] = useState<number>(2);
  const [error, setError] = useState<string | null>(null);

  const timePreview = useMemo(
    () => previewEndTime(startTime, durationMinutes),
    [startTime, durationMinutes],
  );

  function addTag() {
    const next = mergeTagInput(tags, tagInput);
    if (next.length !== tags.length) {
      setTags(next);
    }
    setTagInput("");
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!subjectId) return setError("Please select a subject.");
    if (title.trim().length < 3) {
      return setError("Title must be at least 3 characters.");
    }
    if (mode === "offline" && location.trim().length < 2) {
      return setError("Please enter a campus location for offline sessions.");
    }
    if (
      mode === "online" &&
      meetingUrl.trim() &&
      !/^https?:\/\/\S+$/i.test(meetingUrl.trim())
    ) {
      return setError("Meeting URL must start with http:// or https://.");
    }

    const startObj = new Date(`${startDate}T${startTime}:00+07:00`);
    if (Number.isNaN(startObj.getTime()) || startObj.getTime() <= Date.now()) {
      return setError("Session start time must be in the future.");
    }

    const capNum = Number(capacity);
    if (!Number.isInteger(capNum) || capNum < 2 || capNum > 50) {
      return setError("Capacity must be a whole number between 2 and 50.");
    }

    const finalTags = tagInput.trim() ? mergeTagInput(tags, tagInput) : tags;
    if (tagInput.trim()) {
      if (finalTags.length !== tags.length) {
        setTags(finalTags);
      }
      setTagInput("");
    }

    startTransition(async () => {
      const result = await createSessionAction({
        type,
        subjectId: Number(subjectId),
        title,
        description,
        tags: finalTags,
        mode,
        location,
        meetingUrl,
        startDate,
        startTime,
        durationMinutes,
        capacity: capNum,
        creditCost: type === "study_session" ? 0 : creditCost,
      });

      if (result && !result.ok) {
        setError(result.error);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {/* Session type toggle */}
      <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Session type">
        <button
          type="button"
          role="radio"
          aria-checked={type === "mentor_class"}
          onClick={() => setType("mentor_class")}
          className={cn(
            "flex items-start gap-3 rounded-xl border p-4 text-left transition-colors",
            type === "mentor_class"
              ? "border-blue-600 bg-blue-50/60"
              : "border-slate-200 bg-white hover:border-slate-300",
          )}
        >
          <BookOpen
            size={16}
            className={cn(
              "mt-0.5 shrink-0",
              type === "mentor_class" ? "text-blue-700" : "text-slate-400",
            )}
          />
          <div className="flex flex-col gap-0.5">
            <span
              className={cn(
                "text-sm font-semibold",
                type === "mentor_class" ? "text-blue-700" : "text-slate-900",
              )}
            >
              Mentor Class
            </span>
            <span className="text-xs text-slate-600">
              Structured peer-led session with 1–5 credit registration.
            </span>
          </div>
        </button>

        <button
          type="button"
          role="radio"
          aria-checked={type === "study_session"}
          onClick={() => setType("study_session")}
          className={cn(
            "flex items-start gap-3 rounded-xl border p-4 text-left transition-colors",
            type === "study_session"
              ? "border-teal-600 bg-teal-50/60"
              : "border-slate-200 bg-white hover:border-slate-300",
          )}
        >
          <Users
            size={16}
            className={cn(
              "mt-0.5 shrink-0",
              type === "study_session" ? "text-teal-600" : "text-slate-400",
            )}
          />
          <div className="flex flex-col gap-0.5">
            <span
              className={cn(
                "text-sm font-semibold",
                type === "study_session" ? "text-teal-700" : "text-slate-900",
              )}
            >
              Study Session
            </span>
            <span className="text-xs text-slate-600">
              Collaborative study group initiated by learners. Always free.
            </span>
          </div>
        </button>
      </div>

      {/* Card 1: Core details */}
      <Card>
        <CardContent className="grid gap-5 p-6">
          <div className="grid gap-2">
            <Label htmlFor="subject">Subject</Label>
            <Select
              id="subject"
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              required
            >
              <option value="" disabled>
                Select a subject
              </option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="title">Session title</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                type === "mentor_class"
                  ? "e.g. SQL Joins and Indexing Practice"
                  : "e.g. Problem Set 4 Group Review"
              }
              minLength={3}
              maxLength={120}
              required
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Outline what topics will be covered and what participants should bring."
              maxLength={1000}
            />
          </div>

          <div className="grid gap-2">
            <div className="flex flex-col gap-0.5">
              <Label htmlFor="topic-tag">Topic tags</Label>
              <p className="text-xs text-slate-500">
                Optional. Press Enter to add up to {MAX_TAGS} tags so learners can discover your session.
              </p>
            </div>
            <div className="flex gap-2">
              <Input
                id="topic-tag"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                placeholder="e.g. sql, erd, normalization"
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === ",") {
                    e.preventDefault();
                    addTag();
                  }
                }}
                disabled={tags.length >= MAX_TAGS}
              />
              <Button
                type="button"
                variant="outline"
                onClick={addTag}
                disabled={!tagInput.trim() || tags.length >= MAX_TAGS}
              >
                <Plus size={16} />
                Add
              </Button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 py-0.5 pl-2 pr-1 text-xs text-slate-700"
                  >
                    {tag}
                    <button
                      type="button"
                      aria-label={`Remove tag ${tag}`}
                      onClick={() => setTags(tags.filter((t) => t !== tag))}
                      className="rounded p-0.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900"
                    >
                      <X size={13} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Card 2: Schedule & Mode */}
      <Card>
        <CardContent className="grid gap-5 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="start-date">Date (WIB)</Label>
              <Input
                id="start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
                className="tabular-nums"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="start-time">Start time (WIB)</Label>
              <Input
                id="start-time"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
                className="tabular-nums"
              />
            </div>
          </div>

          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <Label>Duration</Label>
              {timePreview && (
                <span className="text-xs font-medium tabular-nums text-slate-500">
                  {timePreview}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Duration">
              {DURATION_OPTIONS.map((opt) => {
                const active = durationMinutes === opt.minutes;
                return (
                  <button
                    key={opt.minutes}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setDurationMinutes(opt.minutes)}
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-sm tabular-nums transition-colors",
                      active
                        ? "border-blue-200 bg-blue-50 font-medium text-blue-700"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-2">
            <Label>Mode</Label>
            <div
              role="group"
              aria-label="Session mode"
              className="inline-flex w-fit rounded-lg border border-slate-200 bg-slate-50 p-0.5"
            >
              <button
                type="button"
                aria-pressed={mode === "online"}
                onClick={() => setMode("online")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-4 py-1.5 text-sm transition-colors",
                  mode === "online"
                    ? "border border-slate-200 bg-white font-medium text-blue-700"
                    : "border border-transparent text-slate-600 hover:text-slate-900",
                )}
              >
                <Video size={15} />
                Online
              </button>
              <button
                type="button"
                aria-pressed={mode === "offline"}
                onClick={() => setMode("offline")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-4 py-1.5 text-sm transition-colors",
                  mode === "offline"
                    ? "border border-slate-200 bg-white font-medium text-blue-700"
                    : "border border-transparent text-slate-600 hover:text-slate-900",
                )}
              >
                <MapPin size={15} />
                Offline
              </button>
            </div>
          </div>

          {mode === "online" ? (
            <div className="grid gap-2">
              <Label htmlFor="meeting-url">Meeting link (optional)</Label>
              <Input
                id="meeting-url"
                type="url"
                value={meetingUrl}
                onChange={(e) => setMeetingUrl(e.target.value)}
                placeholder="https://meet.example.com/your-session"
              />
            </div>
          ) : (
            <div className="grid gap-2">
              <Label htmlFor="location">Campus location</Label>
              <Input
                id="location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Main Library 3rd Floor, Engineering Hall Room 204"
                required
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Card 3: Capacity & Credit Cost */}
      <Card>
        <CardContent className="grid gap-5 p-6">
          <div className="grid gap-2 sm:max-w-[200px]">
            <Label htmlFor="capacity">Capacity (2–50)</Label>
            <Input
              id="capacity"
              type="number"
              min={2}
              max={50}
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              required
              className="tabular-nums"
            />
          </div>

          {type === "mentor_class" ? (
            <div className="grid gap-2">
              <div className="flex flex-col gap-0.5">
                <Label>Registration fee (credits)</Label>
                <p className="text-xs text-slate-500">
                  Learners spend these credits to reserve a seat. Shared credit system — no real money.
                </p>
              </div>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Credit cost">
                {CREDIT_OPTIONS.map((cost) => {
                  const active = creditCost === cost;
                  return (
                    <button
                      key={cost}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setCreditCost(cost)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm tabular-nums transition-colors",
                        active
                          ? "border-blue-200 bg-blue-50 font-medium text-blue-700"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
                      )}
                    >
                      <Coins size={14} />
                      {cost} {cost === 1 ? "credit" : "credits"}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-teal-200/80 bg-teal-50/60 px-3 py-2.5 text-xs text-teal-800">
              Study sessions are always <span className="font-semibold">Free</span> (0 credits).
            </div>
          )}
        </CardContent>
      </Card>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex items-center justify-end gap-2">
        <Button asChild variant="outline" disabled={isPending}>
          <Link href="/discover">Cancel</Link>
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Creating...
            </>
          ) : type === "mentor_class" ? (
            "Create Mentor Class"
          ) : (
            "Create Study Session"
          )}
        </Button>
      </div>
    </form>
  );
}
