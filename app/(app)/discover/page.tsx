import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Discover | C.L.A.S.S." };

// Minimal landing target so sign-in and onboarding have a real destination.
// The card-based discovery interface replaces this page in the next step.
export default async function DiscoverPage() {
  const supabase = await createClient();
  const { count } = await supabase
    .from("session_cards")
    .select("id", { count: "exact", head: true })
    .eq("status", "scheduled")
    .gt("start_at", new Date().toISOString());

  return (
    <div className="flex flex-col gap-1">
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Discover</h1>
      <p className="text-sm text-slate-600">
        <span className="tabular-nums">{count ?? 0}</span> upcoming sessions available.
      </p>
    </div>
  );
}
