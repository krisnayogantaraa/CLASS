import Link from "next/link";
import { ArrowRight, BookOpen, Compass, LogIn, Users } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col justify-center gap-8 px-6 py-16">
      <div className="flex flex-col gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo.png"
          alt="C.L.A.S.S. logo"
          className="mb-2 h-16 w-auto self-start object-contain"
        />
        <div className="inline-flex w-fit items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600">
          <span className="font-semibold text-blue-700">C.L.A.S.S.</span>
          <span className="text-slate-300">|</span>
          <span>Smarter Campus &amp; Peer Learning</span>
        </div>

        <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          Learn with your peers, on your schedule.
        </h1>

        <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
          Collaborative Learning &amp; Academic Support System. Discover structured
          peer-led mentor classes or start a collaborative study session with
          classmates across campus.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button asChild>
          <Link href="/discover">
            Explore Discover
            <ArrowRight size={16} />
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/login">
            <LogIn size={16} />
            Sign in
          </Link>
        </Button>
        <Link
          href="/sign-up"
          className="px-2 text-sm font-medium text-slate-600 transition-colors hover:text-blue-700"
        >
          Create account
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2">
            <BookOpen size={16} className="shrink-0 text-blue-700" />
            <p className="text-sm font-semibold text-slate-900">Mentor Classes</p>
          </div>
          <p className="text-sm leading-relaxed text-slate-600">
            Structured review sessions led by peer mentors using non-monetary
            shared credits.
          </p>
        </div>

        <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2">
            <Users size={16} className="shrink-0 text-teal-600" />
            <p className="text-sm font-semibold text-slate-900">Study Sessions</p>
          </div>
          <p className="text-sm leading-relaxed text-slate-600">
            Free, learner-initiated group study sessions for homework, quizzes,
            and exam prep.
          </p>
        </div>

        <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2">
            <Compass size={16} className="shrink-0 text-teal-600" />
            <p className="text-sm font-semibold text-slate-900">
              Transparent Matching
            </p>
          </div>
          <p className="text-sm leading-relaxed text-slate-600">
            Rule-based recommendations with clear reason chips based on your
            subjects, tags, mode, and schedule.
          </p>
        </div>
      </div>

      <footer className="border-t border-slate-200 pt-6 text-xs text-slate-500">
        Built for STACK 2026 (GDGoC ITB) &middot; Synthetic campus demo data only.
      </footer>
    </main>
  );
}
