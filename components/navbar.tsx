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
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-1.5 px-3 sm:gap-4 sm:px-6">
        <Link
          href={onboarded ? "/discover" : "/onboarding"}
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs font-semibold tracking-tight text-blue-700 sm:gap-2 sm:text-sm"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="C.L.A.S.S. logo"
            className="h-6 w-auto object-contain sm:h-7"
          />
          <span>C.L.A.S.S.</span>
        </Link>

        {onboarded && <NavLinks />}

        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
          {onboarded && (
            <Button asChild size="sm" className="gap-1 px-2 sm:gap-2 sm:px-3">
              <Link href="/sessions/new" aria-label="Create Session">
                <Plus size={16} />
                <span className="hidden sm:inline">Create Session</span>
                <span className="sm:hidden">Create</span>
              </Link>
            </Button>
          )}

          <div
            className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs font-medium text-slate-900 sm:gap-1.5 sm:px-2.5 sm:text-sm"
            title="Credit balance"
            aria-label={`${creditBalance} credits`}
          >
            <Coins size={15} className="shrink-0 text-teal-600 sm:h-4 sm:w-4" />
            <span className="tabular-nums">{creditBalance}</span>
            <span className="hidden text-slate-500 sm:inline">credits</span>
          </div>

          {onboarded && (
            <Button
              asChild
              size="sm"
              variant="ghost"
              title={fullName}
              className="h-8 w-8 px-0 md:w-auto md:px-3"
            >
              <Link href="/profile" aria-label="Profile">
                <UserRound size={16} />
                <span className="hidden md:inline">Profile</span>
              </Link>
            </Button>
          )}

          <form action={signOut}>
            <Button
              type="submit"
              size="sm"
              variant="ghost"
              title="Sign out"
              aria-label="Sign out"
              className="h-8 w-8 px-0 md:w-auto md:px-3"
            >
              <LogOut size={16} />
              <span className="hidden md:inline">Sign out</span>
            </Button>
          </form>
        </div>
      </div>
    </header>
  );
}
