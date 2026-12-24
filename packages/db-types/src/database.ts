export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: number
          new_data: Json | null
          old_data: Json | null
          row_id: string | null
          table_name: string
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: never
          new_data?: Json | null
          old_data?: Json | null
          row_id?: string | null
          table_name: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: never
          new_data?: Json | null
          old_data?: Json | null
          row_id?: string | null
          table_name?: string
        }
        Relationships: []
      }
      check_in_attempts: {
        Row: {
          created_at: string
          id: number
          result: string
          target_id: string | null
          target_kind: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: never
          result: string
          target_id?: string | null
          target_kind: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: never
          result?: string
          target_id?: string | null
          target_kind?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "check_in_attempts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      check_ins: {
        Row: {
          accuracy_m: number
          created_at: string
          distance_m: number
          event_id: string | null
          id: string
          tokens_earned: number
          user_id: string
          venue_id: string
          xp_earned: number
        }
        Insert: {
          accuracy_m: number
          created_at?: string
          distance_m: number
          event_id?: string | null
          id?: string
          tokens_earned?: number
          user_id: string
          venue_id: string
          xp_earned?: number
        }
        Update: {
          accuracy_m?: number
          created_at?: string
          distance_m?: number
          event_id?: string | null
          id?: string
          tokens_earned?: number
          user_id?: string
          venue_id?: string
          xp_earned?: number
        }
        Relationships: [
          {
            foreignKeyName: "check_ins_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "check_ins_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "check_ins_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      cities: {
        Row: {
          country_code: string
          created_at: string
          id: string
          is_active: boolean
          name: string
          timezone: string
        }
        Insert: {
          country_code: string
          created_at?: string
          id: string
          is_active?: boolean
          name: string
          timezone?: string
        }
        Update: {
          country_code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          timezone?: string
        }
        Relationships: []
      }
      event_rsvps: {
        Row: {
          created_at: string
          event_id: string
          status: Database["public"]["Enums"]["rsvp_status"]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          event_id: string
          status: Database["public"]["Enums"]["rsvp_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          event_id?: string
          status?: Database["public"]["Enums"]["rsvp_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_rsvps_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_rsvps_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      event_secrets: {
        Row: {
          created_at: string
          event_id: string
          secret: string
        }
        Insert: {
          created_at?: string
          event_id: string
          secret?: string
        }
        Update: {
          created_at?: string
          event_id?: string
          secret?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_secrets_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: true
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          category: Database["public"]["Enums"]["event_category"]
          created_at: string
          created_by: string | null
          description: string | null
          ends_at: string
          going_count: number
          id: string
          image_blurhash: string | null
          image_url: string | null
          interested_count: number
          is_free: boolean
          languages: string[]
          organization_id: string
          price_pln: number | null
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          starts_at: string
          status: Database["public"]["Enums"]["content_status"]
          title: string
          token_reward: number
          updated_at: string
          venue_id: string
          xp_reward: number
        }
        Insert: {
          category: Database["public"]["Enums"]["event_category"]
          created_at?: string
          created_by?: string | null
          description?: string | null
          ends_at: string
          going_count?: number
          id?: string
          image_blurhash?: string | null
          image_url?: string | null
          interested_count?: number
          is_free?: boolean
          languages?: string[]
          organization_id: string
          price_pln?: number | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          starts_at: string
          status?: Database["public"]["Enums"]["content_status"]
          title: string
          token_reward?: number
          updated_at?: string
          venue_id: string
          xp_reward?: number
        }
        Update: {
          category?: Database["public"]["Enums"]["event_category"]
          created_at?: string
          created_by?: string | null
          description?: string | null
          ends_at?: string
          going_count?: number
          id?: string
          image_blurhash?: string | null
          image_url?: string | null
          interested_count?: number
          is_free?: boolean
          languages?: string[]
          organization_id?: string
          price_pln?: number | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          starts_at?: string
          status?: Database["public"]["Enums"]["content_status"]
          title?: string
          token_reward?: number
          updated_at?: string
          venue_id?: string
          xp_reward?: number
        }
        Relationships: [
          {
            foreignKeyName: "events_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_follows: {
        Row: {
          created_at: string
          organization_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          organization_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          organization_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_follows_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_follows_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_members: {
        Row: {
          created_at: string
          organization_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          organization_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          organization_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          address: string | null
          city_id: string
          created_at: string
          description: string | null
          id: string
          kind: Database["public"]["Enums"]["organization_kind"]
          logo_url: string | null
          name: string
          updated_at: string
          website_url: string | null
        }
        Insert: {
          address?: string | null
          city_id: string
          created_at?: string
          description?: string | null
          id?: string
          kind: Database["public"]["Enums"]["organization_kind"]
          logo_url?: string | null
          name: string
          updated_at?: string
          website_url?: string | null
        }
        Update: {
          address?: string | null
          city_id?: string
          created_at?: string
          description?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["organization_kind"]
          logo_url?: string | null
          name?: string
          updated_at?: string
          website_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organizations_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          age_confirmed_at: string | null
          avatar_url: string | null
          city_id: string
          created_at: string
          first_name: string | null
          id: string
          last_name: string | null
          locale: string
          onboarding_completed_at: string | null
          tokens: number
          updated_at: string
          xp: number
        }
        Insert: {
          age_confirmed_at?: string | null
          avatar_url?: string | null
          city_id?: string
          created_at?: string
          first_name?: string | null
          id: string
          last_name?: string | null
          locale?: string
          onboarding_completed_at?: string | null
          tokens?: number
          updated_at?: string
          xp?: number
        }
        Update: {
          age_confirmed_at?: string | null
          avatar_url?: string | null
          city_id?: string
          created_at?: string
          first_name?: string | null
          id?: string
          last_name?: string | null
          locale?: string
          onboarding_completed_at?: string | null
          tokens?: number
          updated_at?: string
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "profiles_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
        ]
      }
      quest_completions: {
        Row: {
          completed_at: string
          quest_id: string
          tokens_earned: number
          user_id: string
          xp_earned: number
        }
        Insert: {
          completed_at?: string
          quest_id: string
          tokens_earned?: number
          user_id: string
          xp_earned?: number
        }
        Update: {
          completed_at?: string
          quest_id?: string
          tokens_earned?: number
          user_id?: string
          xp_earned?: number
        }
        Relationships: [
          {
            foreignKeyName: "quest_completions_quest_id_fkey"
            columns: ["quest_id"]
            isOneToOne: false
            referencedRelation: "quests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quest_completions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      quest_stop_completions: {
        Row: {
          check_in_id: string | null
          completed_at: string
          quest_stop_id: string
          user_id: string
        }
        Insert: {
          check_in_id?: string | null
          completed_at?: string
          quest_stop_id: string
          user_id: string
        }
        Update: {
          check_in_id?: string | null
          completed_at?: string
          quest_stop_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quest_stop_completions_check_in_id_fkey"
            columns: ["check_in_id"]
            isOneToOne: false
            referencedRelation: "check_ins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quest_stop_completions_quest_stop_id_fkey"
            columns: ["quest_stop_id"]
            isOneToOne: false
            referencedRelation: "quest_stops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quest_stop_completions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      quest_stops: {
        Row: {
          created_at: string
          description: string | null
          id: string
          position: number
          quest_id: string
          venue_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          position: number
          quest_id: string
          venue_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          position?: number
          quest_id?: string
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quest_stops_quest_id_fkey"
            columns: ["quest_id"]
            isOneToOne: false
            referencedRelation: "quests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quest_stops_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      quests: {
        Row: {
          available_from: string | null
          available_until: string | null
          city_id: string
          created_at: string
          created_by: string | null
          description: string | null
          duration_minutes: number
          id: string
          image_blurhash: string | null
          image_url: string | null
          organization_id: string | null
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["content_status"]
          title: string
          token_reward: number
          updated_at: string
          xp_reward: number
        }
        Insert: {
          available_from?: string | null
          available_until?: string | null
          city_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration_minutes?: number
          id?: string
          image_blurhash?: string | null
          image_url?: string | null
          organization_id?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          title: string
          token_reward?: number
          updated_at?: string
          xp_reward?: number
        }
        Update: {
          available_from?: string | null
          available_until?: string | null
          city_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration_minutes?: number
          id?: string
          image_blurhash?: string | null
          image_url?: string | null
          organization_id?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          title?: string
          token_reward?: number
          updated_at?: string
          xp_reward?: number
        }
        Relationships: [
          {
            foreignKeyName: "quests_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quests_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_limits: {
        Row: {
          bucket: string
          hits: number
          user_id: string
          window_start: string
        }
        Insert: {
          bucket: string
          hits?: number
          user_id: string
          window_start: string
        }
        Update: {
          bucket?: string
          hits?: number
          user_id?: string
          window_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "rate_limits_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reward_redemptions: {
        Row: {
          code: string
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string
          expires_at: string
          id: string
          organization_id: string
          reward_id: string
          status: Database["public"]["Enums"]["redemption_status"]
          token_cost: number
          user_id: string
        }
        Insert: {
          code: string
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          expires_at: string
          id?: string
          organization_id: string
          reward_id: string
          status?: Database["public"]["Enums"]["redemption_status"]
          token_cost: number
          user_id: string
        }
        Update: {
          code?: string
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          organization_id?: string
          reward_id?: string
          status?: Database["public"]["Enums"]["redemption_status"]
          token_cost?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reward_redemptions_confirmed_by_fkey"
            columns: ["confirmed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reward_redemptions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reward_redemptions_reward_id_fkey"
            columns: ["reward_id"]
            isOneToOne: false
            referencedRelation: "rewards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reward_redemptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      rewards: {
        Row: {
          available_days: number[] | null
          available_end_time: string | null
          available_from: string | null
          available_start_time: string | null
          available_until: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          image_blurhash: string | null
          image_url: string | null
          organization_id: string
          redeem_cooldown_days: number
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["content_status"]
          stock: number | null
          title: string
          token_cost: number
          updated_at: string
        }
        Insert: {
          available_days?: number[] | null
          available_end_time?: string | null
          available_from?: string | null
          available_start_time?: string | null
          available_until?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          image_blurhash?: string | null
          image_url?: string | null
          organization_id: string
          redeem_cooldown_days?: number
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          stock?: number | null
          title: string
          token_cost: number
          updated_at?: string
        }
        Update: {
          available_days?: number[] | null
          available_end_time?: string | null
          available_from?: string | null
          available_start_time?: string | null
          available_until?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          image_blurhash?: string | null
          image_url?: string | null
          organization_id?: string
          redeem_cooldown_days?: number
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          stock?: number | null
          title?: string
          token_cost?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rewards_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rewards_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rewards_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      student_email_verifications: {
        Row: {
          attempts: number
          code_hash: string
          created_at: string
          expires_at: string
          student_email: string
          university_id: string
          user_id: string
        }
        Insert: {
          attempts?: number
          code_hash: string
          created_at?: string
          expires_at: string
          student_email: string
          university_id: string
          user_id: string
        }
        Update: {
          attempts?: number
          code_hash?: string
          created_at?: string
          expires_at?: string
          student_email?: string
          university_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_email_verifications_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_email_verifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      token_transactions: {
        Row: {
          amount: number
          balance_after: number
          created_at: string
          id: string
          reason: string
          source_id: string | null
          source_key: string
          source_type: string
          user_id: string
        }
        Insert: {
          amount: number
          balance_after: number
          created_at?: string
          id?: string
          reason: string
          source_id?: string | null
          source_key: string
          source_type: string
          user_id: string
        }
        Update: {
          amount?: number
          balance_after?: number
          created_at?: string
          id?: string
          reason?: string
          source_id?: string | null
          source_key?: string
          source_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "token_transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      universities: {
        Row: {
          city_id: string
          created_at: string
          id: string
          name: string
          short_name: string
        }
        Insert: {
          city_id: string
          created_at?: string
          id: string
          name: string
          short_name: string
        }
        Update: {
          city_id?: string
          created_at?: string
          id?: string
          name?: string
          short_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "universities_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
        ]
      }
      university_email_domains: {
        Row: {
          created_at: string
          domain: string
          id: string
          university_id: string
        }
        Insert: {
          created_at?: string
          domain: string
          id?: string
          university_id: string
        }
        Update: {
          created_at?: string
          domain?: string
          id?: string
          university_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "university_email_domains_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      user_notifications: {
        Row: {
          created_at: string
          event_id: string | null
          id: string
          organization_id: string | null
          payload: Json
          read_at: string | null
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Insert: {
          created_at?: string
          event_id?: string | null
          id?: string
          organization_id?: string | null
          payload?: Json
          read_at?: string | null
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Update: {
          created_at?: string
          event_id?: string | null
          id?: string
          organization_id?: string | null
          payload?: Json
          read_at?: string | null
          type?: Database["public"]["Enums"]["notification_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_notifications_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_notifications_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_university_memberships: {
        Row: {
          created_at: string
          status: Database["public"]["Enums"]["membership_status"]
          student_email: string | null
          university_id: string
          updated_at: string
          user_id: string
          verified_at: string | null
        }
        Insert: {
          created_at?: string
          status?: Database["public"]["Enums"]["membership_status"]
          student_email?: string | null
          university_id: string
          updated_at?: string
          user_id: string
          verified_at?: string | null
        }
        Update: {
          created_at?: string
          status?: Database["public"]["Enums"]["membership_status"]
          student_email?: string | null
          university_id?: string
          updated_at?: string
          user_id?: string
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_university_memberships_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_university_memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      venue_secrets: {
        Row: {
          created_at: string
          secret: string
          venue_id: string
        }
        Insert: {
          created_at?: string
          secret?: string
          venue_id: string
        }
        Update: {
          created_at?: string
          secret?: string
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "venue_secrets_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: true
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      venues: {
        Row: {
          address: string | null
          city_id: string
          created_at: string
          id: string
          image_blurhash: string | null
          image_url: string | null
          latitude: number
          longitude: number
          name: string
          organization_id: string | null
          short_name: string
          updated_at: string
        }
        Insert: {
          address?: string | null
          city_id: string
          created_at?: string
          id?: string
          image_blurhash?: string | null
          image_url?: string | null
          latitude: number
          longitude: number
          name: string
          organization_id?: string | null
          short_name: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          city_id?: string
          created_at?: string
          id?: string
          image_blurhash?: string | null
          image_url?: string | null
          latitude?: number
          longitude?: number
          name?: string
          organization_id?: string | null
          short_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "venues_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "venues_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      xp_transactions: {
        Row: {
          amount: number
          balance_after: number
          created_at: string
          id: string
          reason: string
          source_id: string | null
          source_key: string
          source_type: string
          user_id: string
        }
        Insert: {
          amount: number
          balance_after: number
          created_at?: string
          id?: string
          reason: string
          source_id?: string | null
          source_key: string
          source_type: string
          user_id: string
        }
        Update: {
          amount?: number
          balance_after?: number
          created_at?: string
          id?: string
          reason?: string
          source_id?: string | null
          source_key?: string
          source_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "xp_transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      check_in: {
        Args: {
          p_accuracy: number
          p_event_id: string
          p_lat: number
          p_lng: number
          p_qr_payload: string
        }
        Returns: Json
      }
      check_in_venue: {
        Args: {
          p_accuracy: number
          p_lat: number
          p_lng: number
          p_qr_payload: string
          p_venue_id: string
        }
        Returns: Json
      }
      claim_university_from_login_email: { Args: never; Returns: Json }
      complete_onboarding: { Args: never; Returns: Json }
      confirm_age: { Args: never; Returns: Json }
      consume_places_search_quota: { Args: never; Returns: boolean }
      delete_my_account: { Args: never; Returns: Json }
      export_my_data: { Args: never; Returns: Json }
      get_event: {
        Args: { p_event_id: string }
        Returns: {
          category: Database["public"]["Enums"]["event_category"]
          description: string
          ends_at: string
          going_count: number
          has_checked_in: boolean
          id: string
          image_blurhash: string
          image_url: string
          is_free: boolean
          is_going: boolean
          languages: string[]
          organization_id: string
          organization_name: string
          price_pln: number
          starts_at: string
          title: string
          token_reward: number
          venue_address: string
          venue_id: string
          venue_latitude: number
          venue_longitude: number
          venue_name: string
          venue_short_name: string
          xp_reward: number
        }[]
      }
      get_event_qr_payload: { Args: { p_event_id: string }; Returns: Json }
      get_my_profile: {
        Args: never
        Returns: {
          avatar_url: string
          first_name: string
          id: string
          last_name: string
          level: number
          level_xp_start: number
          locale: string
          membership_status: Database["public"]["Enums"]["membership_status"]
          next_level_xp: number
          tokens: number
          tokens_available: number
          total_xp: number
          university_id: string
          university_name: string
        }[]
      }
      get_venue_qr_payload: { Args: { p_venue_id: string }; Returns: Json }
      issue_student_email_code: {
        Args: { p_student_email: string; p_user_id: string }
        Returns: Json
      }
      my_passport: {
        Args: never
        Returns: {
          collected_at: string
          short_name: string
          venue_id: string
          venue_name: string
        }[]
      }
      my_quests: {
        Args: never
        Returns: {
          duration_minutes: number
          id: string
          image_blurhash: string
          image_url: string
          status: string
          stops_completed: number
          stops_total: number
          title: string
          token_reward: number
          xp_reward: number
        }[]
      }
      my_redemption: {
        Args: { p_redemption_id: string }
        Returns: {
          confirmed_at: string
          expires_at: string
          id: string
          reward_id: string
          reward_title: string
          server_now: string
          status: Database["public"]["Enums"]["redemption_status"]
          token_cost: number
        }[]
      }
      my_rewards: {
        Args: never
        Returns: {
          active_expires_at: string
          active_redemption_id: string
          available_days: number[]
          available_end_time: string
          available_from: string
          available_start_time: string
          available_until: string
          cooldown_until: string
          description: string
          id: string
          image_blurhash: string
          image_url: string
          open_now: boolean
          partner_address: string
          partner_id: string
          partner_name: string
          redeem_cooldown_days: number
          stock_left: number
          title: string
          token_cost: number
        }[]
      }
      redeem_reward_cancel: { Args: { p_redemption_id: string }; Returns: Json }
      redeem_reward_confirm: { Args: { p_code: string }; Returns: Json }
      redeem_reward_start: { Args: { p_reward_id: string }; Returns: Json }
      search_events: {
        Args: {
          p_after_id?: string
          p_after_starts_at?: string
          p_categories?: Database["public"]["Enums"]["event_category"][]
          p_free_only?: boolean
          p_from?: string
          p_language?: string
          p_limit?: number
          p_query?: string
          p_to?: string
        }
        Returns: {
          category: Database["public"]["Enums"]["event_category"]
          ends_at: string
          going_count: number
          id: string
          image_blurhash: string
          image_url: string
          is_free: boolean
          is_going: boolean
          languages: string[]
          organization_id: string
          organization_name: string
          price_pln: number
          starts_at: string
          title: string
          token_reward: number
          venue_address: string
          venue_id: string
          venue_latitude: number
          venue_longitude: number
          venue_name: string
          venue_short_name: string
          xp_reward: number
        }[]
      }
      set_my_university: { Args: { p_university_id: string }; Returns: Json }
      university_ranking: {
        Args: { p_period: string }
        Returns: {
          active_students: number
          avg_xp: number
          is_mine: boolean
          name: string
          rank: number
          short_name: string
          university_id: string
        }[]
      }
      verify_student_email_code: { Args: { p_code: string }; Returns: Json }
    }
    Enums: {
      app_role: "student" | "organizer" | "partner" | "admin"
      content_status: "draft" | "pending" | "approved" | "rejected"
      event_category:
        | "music"
        | "theatre"
        | "exhibition"
        | "film"
        | "walk"
        | "workshop"
      membership_status: "pending" | "verified" | "rejected"
      notification_type: "followed_organization_event"
      organization_kind: "institution" | "partner"
      redemption_status: "pending" | "confirmed" | "expired" | "cancelled"
      rsvp_status: "interested" | "going"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      app_role: ["student", "organizer", "partner", "admin"],
      content_status: ["draft", "pending", "approved", "rejected"],
      event_category: [
        "music",
        "theatre",
        "exhibition",
        "film",
        "walk",
        "workshop",
      ],
      membership_status: ["pending", "verified", "rejected"],
      notification_type: ["followed_organization_event"],
      organization_kind: ["institution", "partner"],
      redemption_status: ["pending", "confirmed", "expired", "cancelled"],
      rsvp_status: ["interested", "going"],
    },
  },
} as const

