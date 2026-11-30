import { Navbar } from "@/components/navbar";
import { getCurrentProfile } from "@/lib/data/profile";

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const profile = await getCurrentProfile();

  return (
    <div className="min-h-screen">
      <Navbar
        fullName={profile.full_name}
        creditBalance={profile.credit_balance}
        onboarded={profile.onboarded}
      />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
