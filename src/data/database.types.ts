export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      achievements: {
        Row: {
          color: string | null
          description: string | null
          emoji: string | null
          icon: string | null
          id: string
          label: string
        }
        Insert: {
          color?: string | null
          description?: string | null
          emoji?: string | null
          icon?: string | null
          id: string
          label: string
        }
        Update: {
          color?: string | null
          description?: string | null
          emoji?: string | null
          icon?: string | null
          id?: string
          label?: string
        }
        Relationships: []
      }
      bookmarks: {
        Row: {
          created_at: string
          feed_event_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          feed_event_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          feed_event_id?: string
          user_id?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          color: string
          icon: string
          id: string
          label: string
          sort_order: number
        }
        Insert: {
          color: string
          icon: string
          id: string
          label: string
          sort_order?: number
        }
        Update: {
          color?: string
          icon?: string
          id?: string
          label?: string
          sort_order?: number
        }
        Relationships: []
      }
      challenges: {
        Row: {
          active_today_count: number
          benefits: string[]
          cadence_days_of_week: number[] | null
          cadence_kind: Database["public"]["Enums"]["cadence_kind"]
          cadence_target: number
          category_id: string
          collective_about: string | null
          collective_milestones: number[] | null
          collective_progress: number
          collective_target: number | null
          collective_unit: string | null
          created_at: string
          created_by: string | null
          description: string | null
          duration_days: number | null
          emoji: string
          icon: string
          id: string
          kind: Database["public"]["Enums"]["challenge_kind"]
          metric_kind: Database["public"]["Enums"]["metric_kind"]
          metric_step: number
          metric_unit: string
          participants_count: number
          timing: string | null
          title: string
          visibility: Database["public"]["Enums"]["challenge_visibility"]
        }
        Insert: {
          active_today_count?: number
          benefits?: string[]
          cadence_days_of_week?: number[] | null
          cadence_kind: Database["public"]["Enums"]["cadence_kind"]
          cadence_target: number
          category_id: string
          collective_about?: string | null
          collective_milestones?: number[] | null
          collective_progress?: number
          collective_target?: number | null
          collective_unit?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration_days?: number | null
          emoji?: string
          icon?: string
          id?: string
          kind: Database["public"]["Enums"]["challenge_kind"]
          metric_kind: Database["public"]["Enums"]["metric_kind"]
          metric_step?: number
          metric_unit: string
          participants_count?: number
          timing?: string | null
          title: string
          visibility?: Database["public"]["Enums"]["challenge_visibility"]
        }
        Update: {
          active_today_count?: number
          benefits?: string[]
          cadence_days_of_week?: number[] | null
          cadence_kind?: Database["public"]["Enums"]["cadence_kind"]
          cadence_target?: number
          category_id?: string
          collective_about?: string | null
          collective_milestones?: number[] | null
          collective_progress?: number
          collective_target?: number | null
          collective_unit?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration_days?: number | null
          emoji?: string
          icon?: string
          id?: string
          kind?: Database["public"]["Enums"]["challenge_kind"]
          metric_kind?: Database["public"]["Enums"]["metric_kind"]
          metric_step?: number
          metric_unit?: string
          participants_count?: number
          timing?: string | null
          title?: string
          visibility?: Database["public"]["Enums"]["challenge_visibility"]
        }
        Relationships: []
      }
      comments: {
        Row: {
          body: string
          created_at: string
          feed_event_id: string
          id: string
          user_id: string
        }
        Insert: {
          body: string
          created_at?: string
          feed_event_id: string
          id?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          feed_event_id?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      feed_events: {
        Row: {
          actor_id: string
          challenge_id: string | null
          comment_count: number
          created_at: string
          data: Json
          friends_only: boolean
          id: string
          kind: Database["public"]["Enums"]["feed_event_kind"]
          reactions_count: number
        }
        Insert: {
          actor_id: string
          challenge_id?: string | null
          comment_count?: number
          created_at?: string
          data?: Json
          friends_only?: boolean
          id?: string
          kind: Database["public"]["Enums"]["feed_event_kind"]
          reactions_count?: number
        }
        Update: {
          actor_id?: string
          challenge_id?: string | null
          comment_count?: number
          created_at?: string
          data?: Json
          friends_only?: boolean
          id?: string
          kind?: Database["public"]["Enums"]["feed_event_kind"]
          reactions_count?: number
        }
        Relationships: []
      }
      follows: {
        Row: {
          created_at: string
          followee_id: string
          follower_id: string
        }
        Insert: {
          created_at?: string
          followee_id: string
          follower_id: string
        }
        Update: {
          created_at?: string
          followee_id?: string
          follower_id?: string
        }
        Relationships: []
      }
      live_sessions: {
        Row: {
          challenge_id: string | null
          ended_at: string | null
          host_id: string
          id: string
          peak_viewers: number
          provider: string | null
          provider_room: string | null
          reactions_count: number
          started_at: string
          status: string
          title: string | null
          viewer_count: number
        }
        Insert: {
          challenge_id?: string | null
          ended_at?: string | null
          host_id: string
          id?: string
          peak_viewers?: number
          provider?: string | null
          provider_room?: string | null
          reactions_count?: number
          started_at?: string
          status?: string
          title?: string | null
          viewer_count?: number
        }
        Update: {
          challenge_id?: string | null
          ended_at?: string | null
          host_id?: string
          id?: string
          peak_viewers?: number
          provider?: string | null
          provider_room?: string | null
          reactions_count?: number
          started_at?: string
          status?: string
          title?: string | null
          viewer_count?: number
        }
        Relationships: []
      }
      live_viewers: {
        Row: { last_seen: string; session_id: string; user_id: string }
        Insert: { last_seen?: string; session_id: string; user_id: string }
        Update: { last_seen?: string; session_id?: string; user_id?: string }
        Relationships: []
      }
      live_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          session_id: string
          user_id: string
        }
        Insert: {
          body: string
          created_at?: string
          id?: string
          session_id: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          session_id?: string
          user_id?: string
        }
        Relationships: []
      }
      push_tokens: {
        Row: {
          created_at: string
          platform: string
          token: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          platform: string
          token: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          platform?: string
          token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          read: boolean
          route: string | null
          title: string
          user_id: string
        }
        Insert: {
          body: string
          created_at?: string
          id?: string
          read?: boolean
          route?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          read?: boolean
          route?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      participations: {
        Row: {
          best_streak: number
          challenge_id: string
          completed_at: string | null
          id: string
          joined_at: string
          personal_cadence_kind: Database["public"]["Enums"]["cadence_kind"]
          personal_cadence_target: number
          status: Database["public"]["Enums"]["participation_status"]
          streak: number
          user_id: string
        }
        Insert: {
          best_streak?: number
          challenge_id: string
          completed_at?: string | null
          id?: string
          joined_at?: string
          personal_cadence_kind: Database["public"]["Enums"]["cadence_kind"]
          personal_cadence_target: number
          status?: Database["public"]["Enums"]["participation_status"]
          streak?: number
          user_id: string
        }
        Update: {
          best_streak?: number
          challenge_id?: string
          completed_at?: string | null
          id?: string
          joined_at?: string
          personal_cadence_kind?: Database["public"]["Enums"]["cadence_kind"]
          personal_cadence_target?: number
          status?: Database["public"]["Enums"]["participation_status"]
          streak?: number
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_emoji: string
          avatar_url: string | null
          bio: string | null
          category_counts: Json
          created_at: string
          display_name: string
          handle: string
          id: string
          interests: string[]
          member_since: string
          points: number
          totals: Json
        }
        Insert: {
          avatar_emoji?: string
          avatar_url?: string | null
          bio?: string | null
          category_counts?: Json
          created_at?: string
          display_name: string
          handle: string
          id: string
          interests?: string[]
          member_since?: string
          points?: number
          totals?: Json
        }
        Update: {
          avatar_emoji?: string
          avatar_url?: string | null
          bio?: string | null
          category_counts?: Json
          created_at?: string
          display_name?: string
          handle?: string
          id?: string
          interests?: string[]
          member_since?: string
          points?: number
          totals?: Json
        }
        Relationships: []
      }
      progress_entries: {
        Row: {
          amount: number
          challenge_id: string
          created_at: string
          entry_date: string
          id: string
          mood: Database["public"]["Enums"]["mood"] | null
          note: string | null
          participation_id: string
          user_id: string
        }
        Insert: {
          amount: number
          challenge_id: string
          created_at?: string
          entry_date?: string
          id?: string
          mood?: Database["public"]["Enums"]["mood"] | null
          note?: string | null
          participation_id: string
          user_id: string
        }
        Update: {
          amount?: number
          challenge_id?: string
          created_at?: string
          entry_date?: string
          id?: string
          mood?: Database["public"]["Enums"]["mood"] | null
          note?: string | null
          participation_id?: string
          user_id?: string
        }
        Relationships: []
      }
      reactions: {
        Row: {
          created_at: string
          feed_event_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          feed_event_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          feed_event_id?: string
          user_id?: string
        }
        Relationships: []
      }
      user_achievements: {
        Row: {
          achievement_id: string
          unlocked_at: string
          user_id: string
        }
        Insert: {
          achievement_id: string
          unlocked_at?: string
          user_id: string
        }
        Update: {
          achievement_id?: string
          unlocked_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      contribute_to_collective: {
        Args: { p_amount: number; p_challenge_id: string }
        Returns: Json
      }
      end_live: { Args: { p_session_id: string }; Returns: undefined }
      live_heartbeat: { Args: { p_session_id: string }; Returns: number }
    }
    Enums: {
      cadence_kind: "daily" | "weekly" | "specific_days" | "total"
      challenge_kind: "personal" | "collective"
      challenge_visibility: "public" | "unlisted" | "private"
      feed_event_kind:
        | "progress_logged"
        | "streak_milestone"
        | "joined"
        | "collective_milestone"
        | "challenge_completed"
        | "community_post"
      metric_kind: "check" | "quantity" | "duration" | "distance" | "money" | "percent"
      mood: "great" | "good" | "ok" | "hard" | "very_hard"
      participation_status: "active" | "completed" | "abandoned"
      post_media: "text" | "photo" | "audio" | "feeling"
    }
    CompositeTypes: Record<string, never>
  }
}

export type Row<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"]
export type InsertRow<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"]
