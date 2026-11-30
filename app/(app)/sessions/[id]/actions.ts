"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type JoinSessionActionResult =
  | {
      ok: true;
      creditsSpent: number;
      newBalance: number;
    }
  | {
      ok: false;
      error: string;
    };

export async function joinSessionAction(
  sessionId: string,
): Promise<JoinSessionActionResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("join_session", {
    p_session_id: sessionId,
  });

  if (error) {
    return {
      ok: false,
      error: error.message || "Unable to join this session.",
    };
  }

  // Revalidate detail, discover, my-sessions, and the shared layout (navbar credit balance).
  revalidatePath(`/sessions/${sessionId}`);
  revalidatePath("/discover");
  revalidatePath("/my-sessions");
  revalidatePath("/", "layout");

  return {
    ok: true,
    creditsSpent: data.credits_spent,
    newBalance: data.new_balance,
  };
}
