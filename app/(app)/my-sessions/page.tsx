import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Coins, History } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/data/profile";
import { formatShortDate } from "@/lib/format";
import type { SessionCard as SessionCardRow, TxnType } from "@/lib/types/database";
import { Card, CardContent } from "@/components/ui/card";
import { MySessionsTabs } from "@/components/my-sessions/my-sessions-tabs";
import { cn } from "@/lib/utils";

export const metadata = { title: "My Sessions | C.L.A.S.S." };
export const dynamic = "force-dynamic";

const TXN_LABELS: Record<TxnType, string> = {
  initial_grant: "Initial Signup Bonus",
  join_spend: "Joined Session",
  refund: "Session Refund",
  mentor_earning: "Mentor Class Earning",
};

export default async function MySessionsPage() {
  const profile = await getCurrentProfile();
  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  const [txnsRes, participantRes, hostedRes] = await Promise.all([
    supabase
      .from("credit_transactions")
      .select("id, amount, type, created_at, session_id, sessions(title)")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("session_participants")
      .select("session_id")
      .eq("user_id", profile.id)
      .neq("status", "cancelled"),
    supabase
      .from("session_cards")
      .select("*")
      .eq("host_id", profile.id)
      .order("start_at", { ascending: true }),
  ]);

  const enrolledIds = (participantRes.data ?? []).map((r) => r.session_id);
  let enrolledSessions: SessionCardRow[] = [];

  if (enrolledIds.length > 0) {
    const { data } = await supabase
      .from("session_cards")
      .select("*")
      .in("id", enrolledIds)
      .order("start_at", { ascending: true });
    enrolledSessions = data ?? [];
  }

  const hostedSessions = hostedRes.data ?? [];
  const transactions = (txnsRes.data ?? []).map((txn) => {
    const relatedSession = Array.isArray(txn.sessions)
      ? txn.sessions[0]
      : txn.sessions;
    return {
      id: txn.id,
      amount: txn.amount,
      type: txn.type,
      created_at: txn.created_at,
      session_id: txn.session_id,
      session_title: relatedSession?.title ?? null,
    };
  });

  return (
    <div className="flex flex-col gap-8">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          My Sessions
        </h1>
        <p className="text-sm text-slate-600">
          Track your credit balance, enrolled classes, and sessions you host.
        </p>
      </div>

      {/* Credit Summary & Recent Transactions */}
      <Card>
        <CardContent className="grid gap-6 p-6 md:grid-cols-[240px_1fr]">
          {/* Balance column */}
          <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 md:border-b-0 md:border-r md:pb-0 md:pr-6">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <Coins size={14} className="text-teal-600" />
                Shared Credit Balance
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-semibold tracking-tight tabular-nums text-slate-900">
                  {profile.credit_balance}
                </span>
                <span className="text-sm text-slate-500">
                  {profile.credit_balance === 1 ? "credit" : "credits"}
                </span>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              Non-monetary peer credits used to register for mentor classes. Study sessions are always free.
            </p>
          </div>

          {/* Recent 5 transactions */}
          <div className="flex min-w-0 flex-col gap-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <History size={14} className="text-slate-400" />
              Recent Credit Activity
            </div>

            {transactions.length > 0 ? (
              <ul className="divide-y divide-slate-100">
                {transactions.map((txn) => {
                  const isPositive = txn.amount > 0;
                  return (
                    <li
                      key={txn.id}
                      className="flex items-center justify-between gap-3 py-2 text-sm first:pt-0 last:pb-0"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={cn(
                            "flex h-6 w-6 shrink-0 items-center justify-center rounded-md border",
                            isPositive
                              ? "border-teal-200 bg-teal-50 text-teal-700"
                              : "border-slate-200 bg-slate-50 text-slate-600",
                          )}
                        >
                          {isPositive ? (
                            <ArrowDownLeft size={13} />
                          ) : (
                            <ArrowUpRight size={13} />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900">
                            {TXN_LABELS[txn.type]}
                          </p>
                          {txn.session_title && txn.session_id ? (
                            <Link
                              href={`/sessions/${txn.session_id}`}
                              className="block truncate text-xs text-slate-500 hover:text-blue-700 hover:underline"
                            >
                              {txn.session_title}
                            </Link>
                          ) : (
                            <p className="text-xs text-slate-500">
                              Account welcome credit
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-col items-end">
                        <span
                          className={cn(
                            "font-semibold tabular-nums",
                            isPositive ? "text-teal-700" : "text-slate-700",
                          )}
                        >
                          {isPositive ? `+${txn.amount}` : txn.amount}
                        </span>
                        <span className="text-[11px] tabular-nums text-slate-400">
                          {formatShortDate(txn.created_at)}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">
                No credit transactions yet.
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Enrolled & Hosting Tabs */}
      <MySessionsTabs
        enrolled={enrolledSessions}
        hosting={hostedSessions}
        userCredits={profile.credit_balance}
        nowIso={nowIso}
      />
    </div>
  );
}
