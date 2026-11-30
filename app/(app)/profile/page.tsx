import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/data/profile";
import { ProfileForm } from "@/components/profile/profile-form";

export const metadata = { title: "Profile | C.L.A.S.S." };

export default async function ProfilePage() {
  const profile = await getCurrentProfile();
  const supabase = await createClient();
  const { data: subjects } = await supabase
    .from("subjects")
    .select("id, code, name, major, faculty")
    .order("code");

  return <ProfileForm mode="profile" profile={profile} subjects={subjects ?? []} />;
}
