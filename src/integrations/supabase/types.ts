export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18";
  };
  public: {
    Tables: {
      app_user_connections: {
        Row: {
          connection_key_ciphertext: string;
          connector_id: string;
          created_at: string;
          email: string;
          id: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          connection_key_ciphertext: string;
          connector_id: string;
          created_at?: string;
          email: string;
          id?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          connection_key_ciphertext?: string;
          connector_id?: string;
          created_at?: string;
          email?: string;
          id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "app_user_connections_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      gmail_processed_messages: {
        Row: {
          message_id: string;
          processed_at: string;
          user_id: string;
        };
        Insert: {
          message_id: string;
          processed_at?: string;
          user_id: string;
        };
        Update: {
          message_id?: string;
          processed_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "gmail_processed_messages_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      gmail_sync_state: {
        Row: {
          error: string | null;
          last_synced_at: string | null;
          locked_until: string | null;
          pending_ids: Json;
          phase: string;
          processed: number;
          reconnect_required: boolean;
          total: number;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          error?: string | null;
          last_synced_at?: string | null;
          locked_until?: string | null;
          pending_ids?: Json;
          phase?: string;
          processed?: number;
          reconnect_required?: boolean;
          total?: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          error?: string | null;
          last_synced_at?: string | null;
          locked_until?: string | null;
          pending_ids?: Json;
          phase?: string;
          processed?: number;
          reconnect_required?: boolean;
          total?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "gmail_sync_state_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      mail_oauth_attempts: {
        Row: {
          connector_id: string;
          expected_email: string;
          expires_at: string;
          state: string;
          user_id: string;
        };
        Insert: {
          connector_id: string;
          expected_email: string;
          expires_at?: string;
          state?: string;
          user_id: string;
        };
        Update: {
          connector_id?: string;
          expected_email?: string;
          expires_at?: string;
          state?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "mail_oauth_attempts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      mail_processed_messages: {
        Row: {
          connection_id: string;
          connector_id: string;
          message_id: string;
          processed_at: string;
          user_id: string;
        };
        Insert: {
          connection_id: string;
          connector_id: string;
          message_id: string;
          processed_at?: string;
          user_id: string;
        };
        Update: {
          connection_id?: string;
          connector_id?: string;
          message_id?: string;
          processed_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "mail_processed_messages_connection_id_fkey";
            columns: ["connection_id"];
            isOneToOne: false;
            referencedRelation: "app_user_connections";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "mail_processed_messages_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      mail_sync_state: {
        Row: {
          connection_id: string;
          connector_id: string;
          error: string | null;
          last_synced_at: string | null;
          locked_until: string | null;
          pending_ids: Json;
          phase: string;
          processed: number;
          reconnect_required: boolean;
          total: number;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          connection_id: string;
          connector_id: string;
          error?: string | null;
          last_synced_at?: string | null;
          locked_until?: string | null;
          pending_ids?: Json;
          phase?: string;
          processed?: number;
          reconnect_required?: boolean;
          total?: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          connection_id?: string;
          connector_id?: string;
          error?: string | null;
          last_synced_at?: string | null;
          locked_until?: string | null;
          pending_ids?: Json;
          phase?: string;
          processed?: number;
          reconnect_required?: boolean;
          total?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "mail_sync_state_connection_id_fkey";
            columns: ["connection_id"];
            isOneToOne: true;
            referencedRelation: "app_user_connections";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "mail_sync_state_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      plan_prices: {
        Row: {
          amount: number;
          billing_period: string;
          checked_at: string;
          currency: string;
          id: string;
          merchant: string;
          plan_name: string;
          region: string;
          source_url: string;
        };
        Insert: {
          amount: number;
          billing_period?: string;
          checked_at?: string;
          currency: string;
          id?: string;
          merchant: string;
          plan_name: string;
          region?: string;
          source_url: string;
        };
        Update: {
          amount?: number;
          billing_period?: string;
          checked_at?: string;
          currency?: string;
          id?: string;
          merchant?: string;
          plan_name?: string;
          region?: string;
          source_url?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          birthday: string | null;
          completed: boolean;
          created_at: string;
          email: string | null;
          id: string;
          provider: string | null;
          username: string | null;
        };
        Insert: {
          birthday?: string | null;
          completed?: boolean;
          created_at?: string;
          email?: string | null;
          id: string;
          provider?: string | null;
          username?: string | null;
        };
        Update: {
          birthday?: string | null;
          completed?: boolean;
          created_at?: string;
          email?: string | null;
          id?: string;
          provider?: string | null;
          username?: string | null;
        };
        Relationships: [];
      };
      subscription_actions: {
        Row: {
          access_end_date: string | null;
          confirmation_year: number | null;
          effective_date: string | null;
          history: Json;
          id: string;
          kind: string;
          new_amount: number | null;
          new_billing_period: string | null;
          new_next_charge_date: string | null;
          new_period_days: number | null;
          original_amount: number | null;
          original_billing_period: string | null;
          original_charge_date: string | null;
          original_currency: string | null;
          original_next_charge_date: string | null;
          original_period_days: number | null;
          pause_end_date: string | null;
          reported_at: string | null;
          resumed_date: string | null;
          started_at: string;
          state: string;
          subscription_id: string;
          user_id: string;
        };
        Insert: {
          access_end_date?: string | null;
          confirmation_year?: number | null;
          effective_date?: string | null;
          history?: Json;
          id?: string;
          kind: string;
          new_amount?: number | null;
          new_billing_period?: string | null;
          new_next_charge_date?: string | null;
          new_period_days?: number | null;
          original_amount?: number | null;
          original_billing_period?: string | null;
          original_charge_date?: string | null;
          original_currency?: string | null;
          original_next_charge_date?: string | null;
          original_period_days?: number | null;
          pause_end_date?: string | null;
          reported_at?: string | null;
          resumed_date?: string | null;
          started_at?: string;
          state?: string;
          subscription_id: string;
          user_id: string;
        };
        Update: {
          access_end_date?: string | null;
          confirmation_year?: number | null;
          effective_date?: string | null;
          history?: Json;
          id?: string;
          kind?: string;
          new_amount?: number | null;
          new_billing_period?: string | null;
          new_next_charge_date?: string | null;
          new_period_days?: number | null;
          original_amount?: number | null;
          original_billing_period?: string | null;
          original_charge_date?: string | null;
          original_currency?: string | null;
          original_next_charge_date?: string | null;
          original_period_days?: number | null;
          pause_end_date?: string | null;
          reported_at?: string | null;
          resumed_date?: string | null;
          started_at?: string;
          state?: string;
          subscription_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "subscription_actions_subscription_id_fkey";
            columns: ["subscription_id"];
            isOneToOne: false;
            referencedRelation: "subscriptions";
            referencedColumns: ["id"];
          },
        ];
      };
      subscription_cancellations: {
        Row: {
          access_end_date: string | null;
          confirmation_source: string | null;
          history: Json;
          id: string;
          reported_at: string | null;
          started_at: string;
          state: string;
          subscription_id: string;
          user_id: string;
        };
        Insert: {
          access_end_date?: string | null;
          confirmation_source?: string | null;
          history?: Json;
          id?: string;
          reported_at?: string | null;
          started_at?: string;
          state: string;
          subscription_id: string;
          user_id: string;
        };
        Update: {
          access_end_date?: string | null;
          confirmation_source?: string | null;
          history?: Json;
          id?: string;
          reported_at?: string | null;
          started_at?: string;
          state?: string;
          subscription_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "subscription_cancellations_subscription_id_fkey";
            columns: ["subscription_id"];
            isOneToOne: false;
            referencedRelation: "subscriptions";
            referencedColumns: ["id"];
          },
        ];
      };
      subscription_evidence: {
        Row: {
          account_email: string | null;
          connector_id: string | null;
          email_date: string;
          email_subject: string;
          extracted_at: string;
          id: string;
          message_id: string;
          receipt_amount: number | null;
          receipt_currency: string | null;
          receipt_date: string | null;
          snippet: string;
          subscription_id: string;
          user_id: string;
        };
        Insert: {
          account_email?: string | null;
          connector_id?: string | null;
          email_date: string;
          email_subject: string;
          extracted_at?: string;
          id?: string;
          message_id: string;
          receipt_amount?: number | null;
          receipt_currency?: string | null;
          receipt_date?: string | null;
          snippet: string;
          subscription_id: string;
          user_id: string;
        };
        Update: {
          account_email?: string | null;
          connector_id?: string | null;
          email_date?: string;
          email_subject?: string;
          extracted_at?: string;
          id?: string;
          message_id?: string;
          receipt_amount?: number | null;
          receipt_currency?: string | null;
          receipt_date?: string | null;
          snippet?: string;
          subscription_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "subscription_evidence_subscription_id_fkey";
            columns: ["subscription_id"];
            isOneToOne: false;
            referencedRelation: "subscriptions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "subscription_evidence_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      subscriptions: {
        Row: {
          account_email: string;
          amount: number | null;
          billing_period: string;
          billing_source: string;
          category: string | null;
          charge_date: string | null;
          confidence: number;
          context_purposes: string[];
          currency: string | null;
          decision_at: string | null;
          duplicate_confidence: number | null;
          group_key: string;
          id: string;
          last_seen_at: string;
          merchant: string;
          merged_into: string | null;
          must_keep: boolean;
          next_renewal_date: string | null;
          payment_method: string | null;
          period_days: number | null;
          pinned_to_home: boolean;
          plan_name: string | null;
          possible_duplicate: boolean;
          previous_amount: number | null;
          receipt_number: string | null;
          recommendation_updated_at: string | null;
          record_kind: string;
          remaining_balance: number | null;
          renewal_estimated: boolean;
          reviewed: boolean;
          status: string;
          user_decision: string | null;
          user_id: string;
        };
        Insert: {
          account_email: string;
          amount?: number | null;
          billing_period?: string;
          billing_source?: string;
          category?: string | null;
          charge_date?: string | null;
          confidence?: number;
          context_purposes?: string[];
          currency?: string | null;
          decision_at?: string | null;
          duplicate_confidence?: number | null;
          group_key: string;
          id?: string;
          last_seen_at: string;
          merchant: string;
          merged_into?: string | null;
          must_keep?: boolean;
          next_renewal_date?: string | null;
          payment_method?: string | null;
          period_days?: number | null;
          pinned_to_home?: boolean;
          plan_name?: string | null;
          possible_duplicate?: boolean;
          previous_amount?: number | null;
          receipt_number?: string | null;
          recommendation_updated_at?: string | null;
          record_kind?: string;
          remaining_balance?: number | null;
          renewal_estimated?: boolean;
          reviewed?: boolean;
          status?: string;
          user_decision?: string | null;
          user_id: string;
        };
        Update: {
          account_email?: string;
          amount?: number | null;
          billing_period?: string;
          billing_source?: string;
          category?: string | null;
          charge_date?: string | null;
          confidence?: number;
          context_purposes?: string[];
          currency?: string | null;
          decision_at?: string | null;
          duplicate_confidence?: number | null;
          group_key?: string;
          id?: string;
          last_seen_at?: string;
          merchant?: string;
          merged_into?: string | null;
          must_keep?: boolean;
          next_renewal_date?: string | null;
          payment_method?: string | null;
          period_days?: number | null;
          pinned_to_home?: boolean;
          plan_name?: string | null;
          possible_duplicate?: boolean;
          previous_amount?: number | null;
          receipt_number?: string | null;
          recommendation_updated_at?: string | null;
          record_kind?: string;
          remaining_balance?: number | null;
          renewal_estimated?: boolean;
          reviewed?: boolean;
          status?: string;
          user_decision?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "subscriptions_merged_into_fkey";
            columns: ["merged_into"];
            isOneToOne: false;
            referencedRelation: "subscriptions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "subscriptions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      claim_gmail_sync: { Args: { p_user_id: string }; Returns: boolean };
      claim_mail_sync: {
        Args: { p_connection_id: string; p_connector_id: string; p_user_id: string };
        Returns: boolean;
      };
      consolidate_subscriptions: {
        Args: { p_owner: string };
        Returns: undefined;
      };
      record_cancellation: {
        Args: {
          p_access_end?: string;
          p_action: string;
          p_subscription: string;
        };
        Returns: undefined;
      };
      record_subscription_action: {
        Args: {
          p_attempt?: string;
          p_inputs?: Json;
          p_kind: string;
          p_operation: string;
          p_subscription: string;
        };
        Returns: string;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
