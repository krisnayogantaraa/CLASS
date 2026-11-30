"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Plus, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  CLASS_YEARS,
  MAX_INTEREST_TAGS,
  MODE_OPTIONS,
  TIME_SLOTS,
} from "@/lib/constants";
import type { PreferredMode, Profile, Subject, TimeSlot } from "@/lib/types/database";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type SubjectOption = Pick<Subject, "id" | "code" | "name" | "major" | "faculty">;

type ProfileFormProps = {
  mode: "onboarding" | "profile";
  profile: Profile;
  subjects: SubjectOption[];
};

const chipBase =
  "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm transition-colors";
const chipOff = "border-slate-200 bg-white text-slate-700 hover:bg-slate-50";
const chipOn = "border-blue-200 bg-blue-50 font-medium text-blue-700";

function Field({
  label,
  hint,
  htmlFor,
  children,
}: {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <div className="flex flex-col gap-0.5">
        <Label htmlFor={htmlFor}>{label}</Label>
        {hint && <p className="text-sm text-slate-500">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

export function ProfileForm({ mode, profile, subjects }: ProfileFormProps) {
  const router = useRouter();

  const [fullName, setFullName] = useState(profile.full_name);
  const [major, setMajor] = useState(profile.major ?? "");
  const [year, setYear] = useState(profile.year ? String(profile.year) : "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [subjectIds, setSubjectIds] = useState<number[]>(profile.interest_subject_ids);
  const [tags, setTags] = useState<string[]>(profile.interest_tags);
  const [tagInput, setTagInput] = useState("");
  const [preferredMode, setPreferredMode] = useState<PreferredMode>(profile.preferred_mode);
  const [slots, setSlots] = useState<TimeSlot[]>(profile.preferred_slots);

  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Majors come from the subjects catalog so they match recommendation rules exactly.
  const majors = useMemo(
    () => [...new Set(subjects.map((s) => s.major))].sort(),
    [subjects],
  );
  const facultyByMajor = useMemo(
    () => new Map(subjects.map((s) => [s.major, s.faculty])),
    [subjects],
  );

  function toggle<T>(list: T[], value: T): T[] {
    return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
  }

  function addTag() {
    const value = tagInput.trim().toLowerCase().replace(/\s+/g, "-").slice(0, 24);
    if (!value || tags.includes(value) || tags.length >= MAX_INTEREST_TAGS) {
      setTagInput("");
      return;
    }
    setTags([...tags, value]);
    setTagInput("");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!fullName.trim()) return setError("Please enter your full name.");
    if (!major) return setError("Please choose your major.");
    if (!year) return setError("Please choose your class year.");
    if (subjectIds.length === 0) {
      return setError("Pick at least one subject you are interested in.");
    }

    setIsSaving(true);
    const supabase = createClient();
    const { error: updateError } = await supabase
      .from("profiles")
      .update({
        full_name: fullName.trim(),
        major,
        faculty: facultyByMajor.get(major) ?? null,
        year: Number(year),
        bio: bio.trim() || null,
        interest_subject_ids: subjectIds,
        interest_tags: tags,
        preferred_mode: preferredMode,
        preferred_slots: slots,
        onboarded: true,
      })
      .eq("id", profile.id);

    if (updateError) {
      setError(updateError.message);
      setIsSaving(false);
      return;
    }

    router.push("/discover");
    router.refresh();
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          {mode === "onboarding" ? "Set up your profile" : "Profile"}
        </h1>
        <p className="text-sm text-slate-600">
          {mode === "onboarding"
            ? "Tell us what you study and when you like to learn. We use this to recommend sessions."
            : "Update your details and preferences. Recommendations use these settings."}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Card>
          <CardContent className="grid gap-5 p-6">
            <Field label="Full name" htmlFor="full-name">
              <Input
                id="full-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </Field>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Major" htmlFor="major">
                <Select id="major" value={major} onChange={(e) => setMajor(e.target.value)}>
                  <option value="" disabled>
                    Select major
                  </option>
                  {majors.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Class year" htmlFor="year">
                <Select id="year" value={year} onChange={(e) => setYear(e.target.value)}>
                  <option value="" disabled>
                    Select year
                  </option>
                  {CLASS_YEARS.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <Field label="Short bio" hint="Optional. Up to 200 characters." htmlFor="bio">
              <Textarea
                id="bio"
                maxLength={200}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="What are you studying, and what do you want help with?"
              />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="grid gap-5 p-6">
            <Field
              label="Subjects you are interested in"
              hint="Pick at least one. These drive your recommendations."
            >
              <div className="flex flex-wrap gap-2">
                {subjects.map((s) => {
                  const selected = subjectIds.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setSubjectIds(toggle(subjectIds, s.id))}
                      className={cn(chipBase, selected ? chipOn : chipOff)}
                    >
                      {selected && <Check size={16} />}
                      <span className="tabular-nums">{s.code}</span>
                      <span className="text-slate-500">{s.name}</span>
                    </button>
                  );
                })}
              </div>
            </Field>

            <Field
              label="Topic tags"
              hint={`Optional. Press Enter to add, up to ${MAX_INTEREST_TAGS} tags (for example: graph, recursion).`}
              htmlFor="tag-input"
            >
              <div className="flex gap-2">
                <Input
                  id="tag-input"
                  value={tagInput}
                  placeholder="Add a tag"
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      addTag();
                    }
                  }}
                  disabled={tags.length >= MAX_INTEREST_TAGS}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={addTag}
                  disabled={!tagInput.trim() || tags.length >= MAX_INTEREST_TAGS}
                >
                  <Plus size={16} />
                  Add
                </Button>
              </div>
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 py-0.5 pl-2 pr-1 text-sm text-slate-700"
                    >
                      {tag}
                      <button
                        type="button"
                        aria-label={`Remove tag ${tag}`}
                        onClick={() => setTags(tags.filter((t) => t !== tag))}
                        className="rounded p-0.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900"
                      >
                        <X size={16} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="grid gap-5 p-6">
            <Field label="Preferred mode">
              <div
                role="group"
                aria-label="Preferred mode"
                className="inline-flex w-fit rounded-lg border border-slate-200 bg-slate-50 p-0.5"
              >
                {MODE_OPTIONS.map((option) => {
                  const selected = preferredMode === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setPreferredMode(option.value)}
                      className={cn(
                        "rounded-md px-4 py-1.5 text-sm transition-colors",
                        selected
                          ? "border border-slate-200 bg-white font-medium text-blue-700"
                          : "border border-transparent text-slate-600 hover:text-slate-900",
                      )}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </Field>

            <Field
              label="Preferred time slots"
              hint="Optional. Times are in Western Indonesia Time (WIB)."
            >
              <div className="flex flex-wrap gap-2">
                {TIME_SLOTS.map((slot) => {
                  const selected = slots.includes(slot.value);
                  return (
                    <button
                      key={slot.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setSlots(toggle(slots, slot.value))}
                      className={cn(chipBase, selected ? chipOn : chipOff)}
                    >
                      {selected && <Check size={16} />}
                      {slot.label}
                      <span className="tabular-nums text-slate-500">{slot.hours}</span>
                    </button>
                  );
                })}
              </div>
            </Field>
          </CardContent>
        </Card>

        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}

        <div className="flex justify-end">
          <Button type="submit" disabled={isSaving}>
            {isSaving
              ? "Saving..."
              : mode === "onboarding"
                ? "Save and continue"
                : "Save changes"}
          </Button>
        </div>
      </form>
    </div>
  );
}
