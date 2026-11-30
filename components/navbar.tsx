import Link from "next/link";
import { Coins, LogOut, Plus, UserRound } from "lucide-react";
import { signOut } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { NavLinks } from "@/components/nav-links";

type NavbarProps = {
  fullName: string;
  creditBalance: number;
  onboarded: boolean;
};

export function Navbar({ fullName, creditBalance, onboarded }: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-4 px-4 sm:px-6">
        <Link
          href={onboarded ? "/discover" : "/onboarding"}
          className="inline-flex items-center gap-2 text-sm font-semibold tracking-tight text-blue-700"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="C.L.A.S.S. logo"
            className="h-7 w-auto object-contain"
          />
          <span>C.L.A.S.S.</span>
        </Link>

        {onboarded && <NavLinks />}

        <div className="ml-auto flex items-center gap-2">
          {onboarded && (
            <Button asChild size="sm">
              <Link href="/sessions/new">
                <Plus size={16} />
                <span className="hidden sm:inline">Create Session</span>
                <span className="sm:hidden">Create</span>
              </Link>
            </Button>
          )}

          <div
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-sm font-medium text-slate-900"
            title="Credit balance"
          >
            <Coins size={16} className="text-teal-600" />
            <span className="tabular-nums">{creditBalance}</span>
            <span className="hidden text-slate-500 sm:inline">credits</span>
          </div>

          {onboarded && (
            <Button asChild size="sm" variant="ghost" title={fullName}>
              <Link href="/profile">
                <UserRound size={16} />
                <span className="hidden md:inline">Profile</span>
              </Link>
            </Button>
          )}

          <form action={signOut}>
            <Button type="submit" size="sm" variant="ghost" title="Sign out">
              <LogOut size={16} />
              <span className="hidden md:inline">Sign out</span>
            </Button>
          </form>
        </div>
      </div>
    </header>
  );
}
