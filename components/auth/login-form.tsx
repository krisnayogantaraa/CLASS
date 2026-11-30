"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FlaskConical, UserRound } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm({ initialError }: { initialError: string | null }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(initialError);
  const [isLoading, setIsLoading] = useState(false);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setError(error.message);
      setIsLoading(false);
      return;
    }

    // The proxy sends users who have not finished onboarding to /onboarding.
    router.push("/discover");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader className="text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="C.L.A.S.S. logo"
            className="mx-auto mb-3 h-12 w-auto object-contain"
          />
          <CardTitle className="text-xl">Sign in to C.L.A.S.S.</CardTitle>
          <CardDescription>Use your campus email to continue.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@campus.example"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {error && (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? "Signing in..." : "Sign in"}
            </Button>
            <p className="text-center text-sm text-slate-600">
              No account yet?{" "}
              <Link href="/sign-up" className="font-medium text-blue-700 hover:underline">
                Create one
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex items-center gap-2">
          <FlaskConical size={16} className="text-teal-600" />
          <p className="text-sm font-medium text-slate-900">
            Demo Accounts (Synthetic Data)
          </p>
        </div>
        <p className="mt-1 text-sm text-slate-600">
          Click to fill the form, then press Sign in. No real student data is used.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {DEMO_ACCOUNTS.map((account) => (
            <Button
              key={account.key}
              type="button"
              variant="outline"
              className="h-auto justify-start gap-3 px-3 py-2 text-left"
              onClick={() => {
                setEmail(account.email);
                setPassword(DEMO_PASSWORD);
                setError(null);
              }}
            >
              <UserRound size={16} className="shrink-0 text-slate-500" />
              <span className="flex flex-col">
                <span className="text-sm font-medium text-slate-900">
                  {account.name.split(" ")[0]}
                </span>
                <span className="text-xs font-normal text-slate-500">
                  {account.role}
                </span>
              </span>
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
