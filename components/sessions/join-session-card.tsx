"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Coins,
  Loader2,
  UserCheck,
  Users,
} from "lucide-react";
import type { SessionType } from "@/lib/types/database";
import { joinSessionAction } from "@/app/(app)/sessions/[id]/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type JoinSessionCardProps = {
  sessionId: string;
  sessionType: SessionType;
  creditCost: number;
  capacity: number;
  participantCount: number;
  userCredits: number;
  isHost: boolean;
  isJoined: boolean;
  isEnded: boolean;
};

export function JoinSessionCard({
  sessionId,
  sessionType,
  creditCost,
  capacity,
  participantCount,
  userCredits,
  isHost,
  isJoined,
  isEnded,
}: JoinSessionCardProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [justJoined, setJustJoined] = useState<{
    creditsSpent: number;
    newBalance: number;
  } | null>(null);

  const enrolled = isJoined || justJoined !== null;
  const effectiveCount =
    justJoined && !isJoined ? Math.min(capacity, participantCount + 1) : participantCount;
  const effectiveBalance = justJoined ? justJoined.newBalance : userCredits;
  const seatsLeft = Math.max(0, capacity - effectiveCount);
  const fillPercent = capacity > 0 ? Math.min(100, Math.round((effectiveCount / capacity) * 100)) : 0;

  const isFull = seatsLeft === 0;
  const insufficientCredits = creditCost > 0 && effectiveBalance < creditCost;
  const creditShortfall = Math.max(0, creditCost - effectiveBalance);

  function handleJoin() {
    setError(null);
    startTransition(async () => {
      const result = await joinSessionAction(sessionId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setJustJoined({
        creditsSpent: result.creditsSpent,
        newBalance: result.newBalance,
      });
      router.refresh();
    });
  }

  return (
    <Card className="lg:sticky lg:top-20">
      <CardContent className="flex flex-col gap-5 p-5">
        {/* Capacity & progress */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-sm">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-900">
              <Users size={16} className="text-slate-500" />
              Capacity
            </span>
            <span className="font-medium tabular-nums text-slate-700">
              {effectiveCount}/{capacity} seats filled
            </span>
          </div>
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-valuenow={effectiveCount}
            aria-valuemin={0}
            aria-valuemax={capacity}
            aria-label="Session capacity"
          >
            <div
              className={cn(
                "h-full rounded-full transition-all",
                isFull
                  ? "bg-slate-400"
                  : sessionType === "mentor_class"
                    ? "bg-blue-700"
                    : "bg-teal-600",
              )}
              style={{ width: `${fillPercent}%` }}
            />
          </div>
          <p className="text-xs tabular-nums text-slate-500">
            {isFull
              ? "No seats remaining"
              : `${seatsLeft} ${seatsLeft === 1 ? "seat" : "seats"} remaining`}
          </p>
        </div>

        {/* Credits summary */}
        <div className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-slate-600">Registration fee</span>
            {creditCost > 0 ? (
              <span className="inline-flex items-center gap-1 font-semibold tabular-nums text-slate-900">
                <Coins size={15} className="text-blue-700" />
                {creditCost} {creditCost === 1 ? "Credit" : "Credits"}
              </span>
            ) : (
              <span className="font-semibold text-teal-700">Free</span>
            )}
          </div>
          <div className="flex items-center justify-between border-t border-slate-200/80 pt-2 text-xs">
            <span className="text-slate-500">Your current balance</span>
            <span className="font-medium tabular-nums text-slate-700">
              {effectiveBalance} {effectiveBalance === 1 ? "credit" : "credits"}
            </span>
          </div>
          {!isHost && !enrolled && !isEnded && !isFull && !insufficientCredits && creditCost > 0 && (
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Balance after joining</span>
              <span className="tabular-nums font-medium text-slate-700">
                {effectiveBalance - creditCost}{" "}
                {effectiveBalance - creditCost === 1 ? "credit" : "credits"}
              </span>
            </div>
          )}
        </div>

        {/* Context-aware action */}
        {isHost ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700">
              <UserCheck size={16} className="shrink-0 text-blue-700" />
              You are hosting this session
            </div>
            <Button asChild variant="outline" className="w-full">
              <Link href="/my-sessions">View My Sessions</Link>
            </Button>
          </div>
        ) : enrolled ? (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2.5 text-sm text-teal-800">
              <div className="flex items-center gap-2 font-medium">
                <CheckCircle2 size={16} className="shrink-0 text-teal-600" />
                {justJoined ? "You're enrolled!" : "You're enrolled"}
              </div>
              {justJoined && (
                <p className="pl-6 text-xs tabular-nums text-teal-700">
                  {justJoined.creditsSpent > 0
                    ? `${justJoined.creditsSpent} ${justJoined.creditsSpent === 1 ? "credit" : "credits"} deducted. Remaining balance: ${justJoined.newBalance}.`
                    : "Your seat is reserved."}
                </p>
              )}
            </div>
            <Button asChild variant="outline" className="w-full">
              <Link href="/my-sessions">Go to My Sessions</Link>
            </Button>
          </div>
        ) : isEnded ? (
          <Button type="button" disabled className="w-full">
            Session ended
          </Button>
        ) : isFull ? (
          <Button type="button" disabled className="w-full">
            Session is full
          </Button>
        ) : insufficientCredits ? (
          <div className="flex flex-col gap-2">
            <Button type="button" disabled className="w-full">
              Insufficient credits
            </Button>
            <p className="text-center text-xs tabular-nums text-amber-700">
              You need {creditShortfall} more{" "}
              {creditShortfall === 1 ? "credit" : "credits"} to join this class.
            </p>
          </div>
        ) : (
          <Button
            type="button"
            className="w-full"
            disabled={isPending}
            onClick={handleJoin}
          >
            {isPending ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Joining...
              </>
            ) : creditCost > 0 ? (
              <span className="tabular-nums">
                Join Session ({creditCost}{" "}
                {creditCost === 1 ? "Credit" : "Credits"})
              </span>
            ) : (
              "Join Study Session (Free)"
            )}
          </Button>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
          >
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
