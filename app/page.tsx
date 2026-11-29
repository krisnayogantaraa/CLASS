import Link from "next/link";
import { BookOpen, Users } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-8 px-6 py-16">
      <div className="flex flex-col gap-3">
        <p className="text-sm font-medium text-primary">C.L.A.S.S.</p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
          Learn with your peers, on your schedule.
        </h1>
        <p className="max-w-xl text-slate-600">
          Join structured mentor classes or start a study session with
          classmates. Collaborative Learning &amp; Academic Support System.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <BookOpen size={16} className="mt-1 shrink-0 text-blue-700" />
          <div>
            <p className="text-sm font-medium text-slate-900">Mentor Classes</p>
            <p className="text-sm text-slate-600">
              Structured sessions led by peer mentors.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <Users size={16} className="mt-1 shrink-0 text-teal-600" />
          <div>
            <p className="text-sm font-medium text-slate-900">Study Sessions</p>
            <p className="text-sm text-slate-600">
              Collaborative sessions started by learners.
            </p>
          </div>
        </div>
      </div>

      <div className="flex gap-2">
        <Button asChild>
          <Link href="/auth/sign-up">Create account</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/auth/login">Sign in</Link>
        </Button>
      </div>
    </main>
  );
}
