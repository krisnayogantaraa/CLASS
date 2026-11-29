/**
 * Database types for C.L.A.S.S. (mirrors supabase/migrations/001_initial_schema.sql).
 * Written by hand in the same shape as `supabase gen types typescript`, so it can be
 * replaced by generated output later without touching call sites.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type SessionType = "mentor_class" | "study_session";
export type SessionMode = "online" | "offline";
export type SessionStatus = "scheduled" | "completed" | "cancelled";
export type ParticipantStatus = "joined" | "cancelled" | "attended" | "no_show";
export type TxnType = "initial_grant" | "join_spend" | "refund" | "mentor_earning";

export type PreferredMode = SessionMode | "any";
export type TimeSlot = "morning" | "afternoon" | "evening" | "night";

export type Database = {
  public: {
    Tables: {
      subjects: {
        Row: {
          id: number;
          code: string;
          name: string;
          major: string;
          faculty: string;
        };
        // Master data: written with the service role (seed script) only.
        Insert: {
          id?: never;
          code: string;
          name: string;
          major: string;
          faculty: string;
        };
        Update: {
          id?: never;
          code?: string;
          name?: string;
          major?: string;
          faculty?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          full_name: string;
          major: string | null;
          faculty: string | null;
          year: number | null;
          bio: string | null;
          avatar_url: string | null;
          interest_subject_ids: number[];
          interest_tags: string[];
          preferred_mode: PreferredMode;
          preferred_slots: TimeSlot[];
          credit_balance: number;
          onboarded: boolean;
          created_at: string;
        };
        // Rows are created by the signup trigger (or the service role in seed scripts).
        Insert: {
          id: string;
          full_name?: string;
          major?: string | null;
          faculty?: string | null;
          year?: number | null;
          bio?: string | null;
          avatar_url?: string | null;
          interest_subject_ids?: number[];
          interest_tags?: string[];
          preferred_mode?: PreferredMode;
          preferred_slots?: TimeSlot[];
          credit_balance?: number;
          onboarded?: boolean;
          created_at?: string;
        };
        // Client-updatable columns only. credit_balance is intentionally absent:
        // it is revoked at the database level and only changes inside RPCs.
        Update: {
          full_name?: string;
          major?: string | null;
          faculty?: string | null;
          year?: number | null;
          bio?: string | null;
          avatar_url?: string | null;
          interest_subject_ids?: number[];
          interest_tags?: string[];
          preferred_mode?: PreferredMode;
          preferred_slots?: TimeSlot[];
          onboarded?: boolean;
        };
        Relationships: [];
      };
      sessions: {
        Row: {
          id: string;
          type: SessionType;
          host_id: string;
          subject_id: number;
          title: string;
          description: string | null;
          tags: string[];
          mode: SessionMode;
          location: string | null;
          meeting_url: string | null;
          start_at: string;
          end_at: string;
          capacity: number;
          credit_cost: number;
          status: SessionStatus;
          created_at: string;
        };
        // Client insert: status is forced to 'scheduled' by RLS/column grants.
        Insert: {
          id?: string;
          type: SessionType;
          host_id: string;
          subject_id: number;
          title: string;
          description?: string | null;
          tags?: string[];
          mode: SessionMode;
          location?: string | null;
          meeting_url?: string | null;
          start_at: string;
          end_at: string;
          capacity: number;
          credit_cost?: number;
          status?: SessionStatus;
          created_at?: string;
        };
        // Hosts can only edit descriptive columns after creation.
        Update: {
          title?: string;
          description?: string | null;
          tags?: string[];
          location?: string | null;
          meeting_url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "sessions_host_id_fkey";
            columns: ["host_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sessions_subject_id_fkey";
            columns: ["subject_id"];
            isOneToOne: false;
            referencedRelation: "subjects";
            referencedColumns: ["id"];
          },
        ];
      };
      session_participants: {
        Row: {
          session_id: string;
          user_id: string;
          status: ParticipantStatus;
          joined_at: string;
        };
        // Written only via join_session (and service role in seed scripts).
        Insert: {
          session_id: string;
          user_id: string;
          status?: ParticipantStatus;
          joined_at?: string;
        };
        Update: {
          status?: ParticipantStatus;
        };
        Relationships: [
          {
            foreignKeyName: "session_participants_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "sessions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "session_participants_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      credit_transactions: {
        Row: {
          id: number;
          user_id: string;
          session_id: string | null;
          amount: number;
          type: TxnType;
          created_at: string;
        };
        // Append-only ledger, written by RPCs/trigger (and service role in seed scripts).
        Insert: {
          id?: never;
          user_id: string;
          session_id?: string | null;
          amount: number;
          type: TxnType;
          created_at?: string;
        };
        Update: Record<string, never>;
        Relationships: [
          {
            foreignKeyName: "credit_transactions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "credit_transactions_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "sessions";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      session_cards: {
        Row: {
          id: string;
          type: SessionType;
          host_id: string;
          subject_id: number;
          title: string;
          description: string | null;
          tags: string[];
          mode: SessionMode;
          location: string | null;
          meeting_url: string | null;
          start_at: string;
          end_at: string;
          capacity: number;
          credit_cost: number;
          status: SessionStatus;
          created_at: string;
          subject_code: string;
          subject_name: string;
          subject_major: string;
          host_name: string;
          host_avatar_url: string | null;
          host_major: string | null;
          participant_count: number;
        };
        Relationships: [];
      };
    };
    Functions: {
      join_session: {
        Args: { p_session_id: string };
        Returns: JoinSessionResult;
      };
    };
    Enums: {
      session_type: SessionType;
      session_mode: SessionMode;
      session_status: SessionStatus;
      participant_status: ParticipantStatus;
      txn_type: TxnType;
    };
    CompositeTypes: Record<string, never>;
  };
};

/** Return value of the `join_session` RPC. */
export type JoinSessionResult = {
  session_id: string;
  credits_spent: number;
  new_balance: number;
};

type PublicSchema = Database["public"];

export type Tables<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Row"];
export type TablesInsert<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Update"];
export type Views<T extends keyof PublicSchema["Views"]> =
  PublicSchema["Views"][T]["Row"];

// Convenience aliases for application code.
export type Profile = Tables<"profiles">;
export type Subject = Tables<"subjects">;
export type Session = Tables<"sessions">;
export type SessionParticipant = Tables<"session_participants">;
export type CreditTransaction = Tables<"credit_transactions">;
export type SessionCard = Views<"session_cards">;
