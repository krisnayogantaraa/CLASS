import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/data/profile";
import { ProfileForm } from "@/components/profile/profile-form";

export const metadata = { title: "Set up your profile | C.L.A.S.S." };

export default async function OnboardingPage() {
  const profile = await getCurrentProfile();
  const supabase = await createClient();
  const { data: subjects } = await supabase
    .from("subjects")
    .select("id, code, name, major, faculty")
    .order("code");

  return (
    <ProfileForm
      mode="onboarding"
      profile={profile}
      subjects={subjects ?? []}
    />
  );
}
