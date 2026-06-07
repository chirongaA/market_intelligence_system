/**
 * lib/database.types.ts
 * TypeScript types for the Supabase database schema.
 *
 * Regenerate from Supabase CLI at any time:
 *   npx supabase gen types typescript --project-id YOUR_PROJECT_ID > lib/database.types.ts
 */

import { ZodNullDef } from "zod";

export type Database = {
  public: {
    Tables: {
      // ─────────────────────────────────────────────────────────────
      // Existing tables
      // ─────────────────────────────────────────────────────────────

      chat_sessions: {
        Row: {
          id:         string;
          user_id:    string;
          title:      string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?:         string;
          user_id:     string;
          title?:      string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["chat_sessions"]["Insert"]>;
      };

      chat_messages: {
        Row: {
          id:         string;
          session_id: string;
          user_id:    string;
          role:       "user" | "assistant";
          content:    string;
          source:     string | null;
          created_at: string;
        };
        Insert: {
          id?:         string;
          session_id:  string;
          user_id:     string;
          role:        "user" | "assistant";
          content:     string;
          source?:     string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["chat_messages"]["Insert"]>;
      };

      bond_analyses: {
        Row: {
          id:           string;
          user_id:      string;
          file_name:    string;
          doc_type:     "PROSPECTUS" | "RESULTS" | "UNKNOWN";
          bond_name:    string | null;
          summary:      string;
          positives:    string[];
          negatives:    string[];
          raw_response: string;
          created_at:   string;
        };
        Insert: {
          id?:           string;
          user_id:       string;
          file_name:     string;
          doc_type:      "PROSPECTUS" | "RESULTS" | "UNKNOWN";
          bond_name?:    string | null;
          summary?:      string;
          positives?:    string[];
          negatives?:    string[];
          raw_response?: string;
          created_at?:   string;
        };
        Update: Partial<Database["public"]["Tables"]["bond_analyses"]["Insert"]>;
      };

      sentiment_articles: {
        Row: {
          id:                 string;
          title:              string;
          content:            string | null;
          url:                string;
          source:             string | null;
          article_date:       string | null;
          scraped_at:         string | null;
          sentiment:          "positive" | "neutral" | "negative";
          confidence:         number;
          prob_positive:      number;
          prob_negative:      number;
          prob_neutral:       number;
          company:            string | null;
          category:           string | null;
          company_confidence: number;
          created_at:         string;
        };
        Insert: {
          id?:                string;
          title:              string;
          content?:           string | null;
          url:                string;
          source?:            string | null;
          article_date?:      string | null;
          scraped_at?:        string | null;
          sentiment:          "positive" | "neutral" | "negative";
          confidence?:        number;
          prob_positive:      number;
          prob_negative:      number;
          prob_neutral:       number;
          company:            string | null;
          category:           string | null;
          company_confidence: number;
          created_at:         string;
        };
        Update: Partial<Database["public"]["Tables"]["sentiment_articles"]["Insert"]>;
      };

      user_profiles: {
        Row: {
          id:         string;
          email:      string;
          full_name:  string | null;
          role:       "user" | "admin";
          created_at: string;
        };
        Insert: {
          id:          string;
          email:       string;
          full_name?:  string | null;
          role?:       "user" | "admin";
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["user_profiles"]["Insert"]>;
      };

      /* One row per stock. Updated after each model training run.*/
      nse_predictions_for_frontend: {
        Row: {
          id:             number;
          code:           string;
          name:           string | null;
          current_price:  number | null;
          rf_accuracy:    number | null;
          lgb_accuracy:   number | null;
          best_accuracy:  number | null;
          best_model:     "RF" | "LGB" | null;
          recommendation: "TRADE" | "TRADE WITH CAUTION" | "RISKY" | null;
          explanation:    string | null;
          updated_at:     string | null;
        };
        Insert: {
          id?:             number;
          code:            string;
          name?:           string | null;
          current_price?:  number | null;
          rf_accuracy?:    number | null;
          lgb_accuracy?:   number | null;
          best_accuracy?:  number | null;
          best_model?:     "RF" | "LGB" | null;
          recommendation?: "TRADE" | "TRADE WITH CAUTION" | "RISKY" | null;
          explanation?:    string | null;
          updated_at?:     string | null;
        };
        Update: Partial<Database["public"]["Tables"]["nse_predictions_for_frontend"]["Insert"]>;
      };

      nse_raw_data_for_charts: {
        Row: {
          id:         number;
          date:       string;
          code:       string;
          name:       string | null;
          close:      number | null;
          volume:     number | null;
          day_low:    number | null;
          day_high:   number | null;
          low_12m:    number | null;
          high_12m:   number | null;
          created_at: string | null;
        };
        Insert: {
          id?:         number;
          date:        string;
          code:        string;
          name?:       string | null;
          close?:      number | null;
          volume?:     number | null;
          day_low?:    number | null;
          day_high?:   number | null;
          low_12m?:    number | null;
          high_12m?:   number | null;
          created_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["nse_raw_data_for_charts"]["Insert"]>;
      };

      nse_cleaned_for_models: {
        Row: {
          id:               number;
          date:             string;
          code:             string;
          close:            number | null;
          volume:           number | null;
          target_direction: 0 | 1 | null;
          return_1d:        number | null;
          volatility_20d:   number | null;
          rsi_14:           number | null;
          rel_volume:       number | null;
          day_of_week:      number | null;
          month:            number | null;
          created_at:       string | null;
        };
        Insert: {
          id?:               number;
          date:              string;
          code:              string;
          close?:            number | null;
          volume?:           number | null;
          target_direction?: 0 | 1 | null;
          return_1d?:        number | null;
          volatility_20d?:   number | null;
          rsi_14?:           number | null;
          rel_volume?:       number | null;
          day_of_week?:      number | null;
          month?:            number | null;
          created_at?:       string | null;
        };
        Update: Partial<Database["public"]["Tables"]["nse_cleaned_for_models"]["Insert"]>;
      };
    };

    Views:     Record<string, never>;
    Functions: Record<string, never>;
    Enums:     Record<string, never>;
  };
};