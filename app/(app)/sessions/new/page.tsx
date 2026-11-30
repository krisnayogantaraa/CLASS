import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { CreateSessionForm } from "@/components/sessions/create-session-form";

export const metadata = { title: "Create Session | C.L.A.S.S." };
export const dynamic = "force-dynamic";

/** Default start date = tomorrow in Asia/Jakarta (YYYY-MM-DD). */
function getDefaultTomorrowWib(): string {
  const tomorrow = new Date(Date.now() + (7 + 24) * 60 * 60 * 1000);
  return tomorrow.toISOString().slice(0, 10);
}

export default async function NewSessionPage() {
  const supabase = await createClient();
  const defaultStartDate = getDefaultTomorrowWib();
  const { data: subjects } = await supabase
    .from("subjects")
    .select("id, code, name")
    .order("code", { ascending: true });

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <div>
        <Link
          href="/discover"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
        >
          <ArrowLeft size={16} />
          Back to Discover
        </Link>
      </div>

      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Create Session
        </h1>
        <p className="text-sm text-slate-600">
          Host a structured mentor class or start a collaborative study session with peers.
        </p>
      </div>

      <CreateSessionForm
        subjects={subjects ?? []}
        defaultStartDate={defaultStartDate}
      />
    </div>
  );
}
