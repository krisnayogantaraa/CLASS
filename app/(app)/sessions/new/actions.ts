"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { SessionMode, SessionType } from "@/lib/types/database";

export type CreateSessionInput = {
  type: SessionType;
  subjectId: number;
  title: string;
  description: string;
  tags: string[];
  mode: SessionMode;
  location: string;
  meetingUrl: string;
  startDate: string; // YYYY-MM-DD (Asia/Jakarta)
  startTime: string; // HH:MM (Asia/Jakarta)
  durationMinutes: number;
  capacity: number;
  creditCost: number;
};

export type CreateSessionActionResult = {
  ok: false;
  error: string;
};

const VALID_DURATIONS = new Set([45, 60, 90, 120]);

export async function createSessionAction(
  input: CreateSessionInput,
): Promise<CreateSessionActionResult> {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  if (!userId) {
    redirect("/login");
  }

  if (input.type !== "mentor_class" && input.type !== "study_session") {
    return { ok: false, error: "Invalid session type." };
  }

  if (!Number.isInteger(input.subjectId) || input.subjectId <= 0) {
    return { ok: false, error: "Please select a subject." };
  }

  const title = input.title.trim();
  if (title.length < 3 || title.length > 120) {
    return { ok: false, error: "Title must be between 3 and 120 characters." };
  }

  const description = input.description.trim();
  if (description.length > 1000) {
    return { ok: false, error: "Description must be 1,000 characters or fewer." };
  }

  if (input.mode !== "online" && input.mode !== "offline") {
    return { ok: false, error: "Invalid session mode." };
  }

  const location = input.mode === "offline" ? input.location.trim() : null;
  const meetingUrl = input.mode === "online" ? input.meetingUrl.trim() || null : null;

  if (input.mode === "offline" && (!location || location.length < 2)) {
    return { ok: false, error: "Please enter a campus location for offline sessions." };
  }

  if (meetingUrl && !/^https?:\/\/\S+$/i.test(meetingUrl)) {
    return { ok: false, error: "Meeting URL must start with http:// or https://." };
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.startDate) || !/^\d{2}:\d{2}$/.test(input.startTime)) {
    return { ok: false, error: "Please enter a valid start date and time." };
  }

  if (!VALID_DURATIONS.has(input.durationMinutes)) {
    return { ok: false, error: "Please choose a valid session duration." };
  }

  const startDateObj = new Date(`${input.startDate}T${input.startTime}:00+07:00`);
  if (Number.isNaN(startDateObj.getTime())) {
    return { ok: false, error: "Invalid start date or time." };
  }

  if (startDateObj.getTime() <= Date.now()) {
    return { ok: false, error: "Session start time must be in the future." };
  }

  const endDateObj = new Date(startDateObj.getTime() + input.durationMinutes * 60 * 1000);
  if (endDateObj.getTime() <= startDateObj.getTime()) {
    return { ok: false, error: "End time must be after start time." };
  }

  if (!Number.isInteger(input.capacity) || input.capacity < 2 || input.capacity > 50) {
    return { ok: false, error: "Capacity must be between 2 and 50 participants." };
  }

  const creditCost = input.type === "study_session" ? 0 : input.creditCost;
  if (
    input.type === "mentor_class" &&
    (!Number.isInteger(creditCost) || creditCost < 1 || creditCost > 5)
  ) {
    return { ok: false, error: "Mentor class credit cost must be between 1 and 5." };
  }

  const normalizedTags = [
    ...new Set(
      input.tags
        .map((t) => t.trim().toLowerCase().replace(/\s+/g, "-").slice(0, 24))
        .filter(Boolean),
    ),
  ].slice(0, 6);

  const { data, error } = await supabase
    .from("sessions")
    .insert({
      type: input.type,
      host_id: userId,
      subject_id: input.subjectId,
      title,
      description: description || null,
      tags: normalizedTags,
      mode: input.mode,
      location,
      meeting_url: meetingUrl,
      start_at: startDateObj.toISOString(),
      end_at: endDateObj.toISOString(),
      capacity: input.capacity,
      credit_cost: creditCost,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: error?.message || "Failed to create session. Please try again.",
    };
  }

  revalidatePath("/discover");
  revalidatePath("/my-sessions");
  redirect(`/sessions/${data.id}`);
}
