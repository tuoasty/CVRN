export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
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
      article_media: {
        Row: {
          article_id: string
          created_at: string
          handle: string
          id: string
          media_post_id: string
          placement: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          article_id: string
          created_at?: string
          handle: string
          id?: string
          media_post_id: string
          placement?: string
          sort_order?: number
        }
        Update: {
          article_id?: string
          created_at?: string
          handle?: string
          id?: string
          media_post_id?: string
          placement?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "article_media_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_media_media_post_id_fkey"
            columns: ["media_post_id"]
            isOneToOne: false
            referencedRelation: "media_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      articles: {
        Row: {
          author_id: string | null
          body: string
          created_at: string
          created_by: string | null
          id: string
          match_id: string | null
          published_at: string | null
          season_id: string | null
          slug: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          body: string
          created_at?: string
          created_by?: string | null
          id?: string
          match_id?: string | null
          published_at?: string | null
          season_id?: string | null
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          author_id?: string | null
          body?: string
          created_at?: string
          created_by?: string | null
          id?: string
          match_id?: string | null
          published_at?: string | null
          season_id?: string | null
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "articles_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "articles_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "v_leaderboard_identity"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "articles_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "articles_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "articles_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "standings"
            referencedColumns: ["season_id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          avatar_url: string | null
          created_at: string
          discord_user_id: string | null
          display_name: string | null
          groups: Database["public"]["Enums"]["access_group"][]
          id: number
          kind: string
          outcome: string
          target: Json | null
          user_id: string | null
          username: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          avatar_url?: string | null
          created_at?: string
          discord_user_id?: string | null
          display_name?: string | null
          groups?: Database["public"]["Enums"]["access_group"][]
          id?: never
          kind: string
          outcome: string
          target?: Json | null
          user_id?: string | null
          username?: string | null
        }
        Update: {
          action?: string
          avatar_url?: string | null
          created_at?: string
          discord_user_id?: string | null
          display_name?: string | null
          groups?: Database["public"]["Enums"]["access_group"][]
          id?: never
          kind?: string
          outcome?: string
          target?: Json | null
          user_id?: string | null
          username?: string | null
        }
        Relationships: []
      }
      award_names: {
        Row: {
          created_at: string
          created_by: string | null
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          name: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      bracket_contest_picks: {
        Row: {
          contest_id: string
          playoff_bracket_id: string
          team_id: string
        }
        ComputedFields: never
        Insert: {
          contest_id: string
          playoff_bracket_id: string
          team_id: string
        }
        Update: {
          contest_id?: string
          playoff_bracket_id?: string
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bracket_contest_picks_contest_id_fkey"
            columns: ["contest_id"]
            isOneToOne: false
            referencedRelation: "bracket_contests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bracket_contest_picks_playoff_bracket_id_fkey"
            columns: ["playoff_bracket_id"]
            isOneToOne: false
            referencedRelation: "playoff_brackets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bracket_contest_picks_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "standings"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "bracket_contest_picks_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bracket_contest_picks_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "v_player_leaderboard"
            referencedColumns: ["team_id"]
          },
        ]
      }
      bracket_contests: {
        Row: {
          created_at: string
          id: string
          season_id: string
          status: Database["public"]["Enums"]["bracket_contest_entry_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          season_id: string
          status?: Database["public"]["Enums"]["bracket_contest_entry_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          season_id?: string
          status?: Database["public"]["Enums"]["bracket_contest_entry_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bracket_contests_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bracket_contests_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "standings"
            referencedColumns: ["season_id"]
          },
        ]
      }
      cache_versions: {
        Row: {
          tag: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          tag: string
          updated_at?: string
          version?: number
        }
        Update: {
          tag?: string
          updated_at?: string
          version?: number
        }
        Relationships: []
      }
      card_bulk_jobs: {
        Row: {
          current_username: string | null
          done: number
          failed: number
          failures: NonNullable<Json>
          finished_at: string | null
          group_id: string
          heartbeat_at: string
          id: string
          mode: string
          region_code: string
          season_number: number
          started_at: string
          started_by: string | null
          status: string
          stop_reason: string | null
          stop_requested: boolean
          total: number
        }
        ComputedFields: never
        Insert: {
          current_username?: string | null
          done?: number
          failed?: number
          failures?: NonNullable<Json>
          finished_at?: string | null
          group_id: string
          heartbeat_at?: string
          id?: string
          mode: string
          region_code: string
          season_number: number
          started_at?: string
          started_by?: string | null
          status?: string
          stop_reason?: string | null
          stop_requested?: boolean
          total: number
        }
        Update: {
          current_username?: string | null
          done?: number
          failed?: number
          failures?: NonNullable<Json>
          finished_at?: string | null
          group_id?: string
          heartbeat_at?: string
          id?: string
          mode?: string
          region_code?: string
          season_number?: number
          started_at?: string
          started_by?: string | null
          status?: string
          stop_reason?: string | null
          stop_requested?: boolean
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "card_bulk_jobs_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "card_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      card_groups: {
        Row: {
          canvas_height: number
          canvas_width: number
          created_at: string
          id: string
          is_active: boolean
          layers: NonNullable<Json>
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          canvas_height?: number
          canvas_width?: number
          created_at?: string
          id?: string
          is_active?: boolean
          layers?: NonNullable<Json>
          name: string
          sort_order?: number
        }
        Update: {
          canvas_height?: number
          canvas_width?: number
          created_at?: string
          id?: string
          is_active?: boolean
          layers?: NonNullable<Json>
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      card_templates: {
        Row: {
          created_at: string
          group_id: string
          id: string
          min_ovr: number
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_id: string
          id?: string
          min_ovr: number
          name: string
        }
        Update: {
          created_at?: string
          group_id?: string
          id?: string
          min_ovr?: number
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "card_templates_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "card_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      discord_boosters: {
        Row: {
          discord_user_id: string
          premium_since: string | null
          resolved_at: string | null
          roblox_user_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          discord_user_id: string
          premium_since?: string | null
          resolved_at?: string | null
          roblox_user_id?: string | null
          updated_at?: string
        }
        Update: {
          discord_user_id?: string
          premium_since?: string | null
          resolved_at?: string | null
          roblox_user_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      discord_role_groups: {
        Row: {
          group_name: Database["public"]["Enums"]["access_group"]
          role_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          group_name: Database["public"]["Enums"]["access_group"]
          role_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          group_name?: Database["public"]["Enums"]["access_group"]
          role_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      game_ability_settings: {
        Row: {
          ability_key: string
          description_source: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          ability_key: string
          description_source?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          ability_key?: string
          description_source?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      game_datasets: {
        Row: {
          imported_at: string
          imported_by: string | null
          kind: string
          payload: NonNullable<Json>
          source_text: string
        }
        ComputedFields: never
        Insert: {
          imported_at?: string
          imported_by?: string | null
          kind: string
          payload: NonNullable<Json>
          source_text: string
        }
        Update: {
          imported_at?: string
          imported_by?: string | null
          kind?: string
          payload?: NonNullable<Json>
          source_text?: string
        }
        Relationships: []
      }
      game_spec_skips: {
        Row: {
          game_key: string
          skipped_at: string
          skipped_by: string | null
        }
        ComputedFields: never
        Insert: {
          game_key: string
          skipped_at?: string
          skipped_by?: string | null
        }
        Update: {
          game_key?: string
          skipped_at?: string
          skipped_by?: string | null
        }
        Relationships: []
      }
      game_terms: {
        Row: {
          category: string
          grants: string | null
          kind: string
          label: string | null
          tag: string
          template: string | null
          unit: string | null
          updated_at: string
          updated_by: string | null
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          category: string
          grants?: string | null
          kind: string
          label?: string | null
          tag: string
          template?: string | null
          unit?: string | null
          updated_at?: string
          updated_by?: string | null
          verified?: boolean
        }
        Update: {
          category?: string
          grants?: string | null
          kind?: string
          label?: string | null
          tag?: string
          template?: string | null
          unit?: string | null
          updated_at?: string
          updated_by?: string | null
          verified?: boolean
        }
        Relationships: []
      }
      match_mvps: {
        Row: {
          match_id: string
          player_id: string
          team_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          match_id: string
          player_id: string
          team_id: string
          updated_at?: string
        }
        Update: {
          match_id?: string
          player_id?: string
          team_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_mvps_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: true
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_mvps_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_mvps_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "v_leaderboard_identity"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_mvps_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "standings"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "match_mvps_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_mvps_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "v_player_leaderboard"
            referencedColumns: ["team_id"]
          },
        ]
      }
      match_officials: {
        Row: {
          created_at: string
          id: string
          match_id: string
          official_type: string
          player_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          match_id: string
          official_type: string
          player_id: string
        }
        Update: {
          created_at?: string
          id?: string
          match_id?: string
          official_type?: string
          player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_officials_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_officials_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_officials_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "v_leaderboard_identity"
            referencedColumns: ["id"]
          },
        ]
      }
      match_sets: {
        Row: {
          away_score: number
          created_at: string
          home_score: number
          id: string
          match_id: string
          set_number: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          away_score?: number
          created_at?: string
          home_score?: number
          id?: string
          match_id: string
          set_number: number
          updated_at?: string
        }
        Update: {
          away_score?: number
          created_at?: string
          home_score?: number
          id?: string
          match_id?: string
          set_number?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_sets_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      match_sheet_config: {
        Row: {
          created_at: string
          id: string
          match_id: string
          sheet_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          match_id: string
          sheet_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          match_id?: string
          sheet_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_sheet_config_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: true
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      matches: {
        Row: {
          away_sets_won: number | null
          away_team_bonus: number | null
          away_team_id: string | null
          away_team_lvr: number | null
          away_team_points: number | null
          best_of: number
          created_at: string
          home_sets_won: number | null
          home_team_bonus: number | null
          home_team_id: string | null
          home_team_lvr: number | null
          home_team_points: number | null
          id: string
          is_forfeit: boolean | null
          match_code: string | null
          match_type: Database["public"]["Enums"]["match_type"]
          point_diff: number | null
          scheduled_at: string | null
          season_id: string
          status: Database["public"]["Enums"]["match_status"]
          updated_at: string
          week: number | null
        }
        ComputedFields: never
        Insert: {
          away_sets_won?: number | null
          away_team_bonus?: number | null
          away_team_id?: string | null
          away_team_lvr?: number | null
          away_team_points?: number | null
          best_of?: number
          created_at?: string
          home_sets_won?: number | null
          home_team_bonus?: number | null
          home_team_id?: string | null
          home_team_lvr?: number | null
          home_team_points?: number | null
          id?: string
          is_forfeit?: boolean | null
          match_code?: string | null
          match_type?: Database["public"]["Enums"]["match_type"]
          point_diff?: number | null
          scheduled_at?: string | null
          season_id: string
          status?: Database["public"]["Enums"]["match_status"]
          updated_at?: string
          week?: number | null
        }
        Update: {
          away_sets_won?: number | null
          away_team_bonus?: number | null
          away_team_id?: string | null
          away_team_lvr?: number | null
          away_team_points?: number | null
          best_of?: number
          created_at?: string
          home_sets_won?: number | null
          home_team_bonus?: number | null
          home_team_id?: string | null
          home_team_lvr?: number | null
          home_team_points?: number | null
          id?: string
          is_forfeit?: boolean | null
          match_code?: string | null
          match_type?: Database["public"]["Enums"]["match_type"]
          point_diff?: number | null
          scheduled_at?: string | null
          season_id?: string
          status?: Database["public"]["Enums"]["match_status"]
          updated_at?: string
          week?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "matches_away_team_id_fkey"
            columns: ["away_team_id"]
            isOneToOne: false
            referencedRelation: "standings"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "matches_away_team_id_fkey"
            columns: ["away_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_away_team_id_fkey"
            columns: ["away_team_id"]
            isOneToOne: false
            referencedRelation: "v_player_leaderboard"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "matches_home_team_id_fkey"
            columns: ["home_team_id"]
            isOneToOne: false
            referencedRelation: "standings"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "matches_home_team_id_fkey"
            columns: ["home_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_home_team_id_fkey"
            columns: ["home_team_id"]
            isOneToOne: false
            referencedRelation: "v_player_leaderboard"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "matches_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "standings"
            referencedColumns: ["season_id"]
          },
        ]
      }
      media_posts: {
        Row: {
          article_id: string | null
          author_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          image_height: number | null
          image_url: string | null
          image_width: number | null
          is_pinned: boolean
          match_id: string | null
          pinned_at: string | null
          player_id: string | null
          published_at: string
          round_key: string | null
          season_id: string | null
          team_id: string | null
          title: string
          type: string
          updated_at: string | null
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          article_id?: string | null
          author_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          image_height?: number | null
          image_url?: string | null
          image_width?: number | null
          is_pinned?: boolean
          match_id?: string | null
          pinned_at?: string | null
          player_id?: string | null
          published_at?: string
          round_key?: string | null
          season_id?: string | null
          team_id?: string | null
          title: string
          type: string
          updated_at?: string | null
          video_url?: string | null
        }
        Update: {
          article_id?: string | null
          author_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          image_height?: number | null
          image_url?: string | null
          image_width?: number | null
          is_pinned?: boolean
          match_id?: string | null
          pinned_at?: string | null
          player_id?: string | null
          published_at?: string
          round_key?: string | null
          season_id?: string | null
          team_id?: string | null
          title?: string
          type?: string
          updated_at?: string | null
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "media_posts_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_posts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_posts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "v_leaderboard_identity"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_posts_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_posts_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_posts_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "v_leaderboard_identity"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_posts_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_posts_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "standings"
            referencedColumns: ["season_id"]
          },
          {
            foreignKeyName: "media_posts_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "standings"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "media_posts_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_posts_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "v_player_leaderboard"
            referencedColumns: ["team_id"]
          },
        ]
      }
      overall_scalings: {
        Row: {
          ceil: number
          created_at: string
          curve: number
          floor: number
          id: string
          position: string
          season_number: number
          updated_at: string
          w_blocking: number
          w_receiving: number
          w_scoring: number
          w_serving: number
          w_setting: number
          w_spiking: number
        }
        ComputedFields: never
        Insert: {
          ceil?: number
          created_at?: string
          curve?: number
          floor?: number
          id?: string
          position: string
          season_number: number
          updated_at?: string
          w_blocking?: number
          w_receiving?: number
          w_scoring?: number
          w_serving?: number
          w_setting?: number
          w_spiking?: number
        }
        Update: {
          ceil?: number
          created_at?: string
          curve?: number
          floor?: number
          id?: string
          position?: string
          season_number?: number
          updated_at?: string
          w_blocking?: number
          w_receiving?: number
          w_scoring?: number
          w_serving?: number
          w_setting?: number
          w_spiking?: number
        }
        Relationships: []
      }
      pickem_markets: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          kind: Database["public"]["Enums"]["pickem_market_kind"]
          match_id: string
          odds_floor: number
          rake: number
          result_outcome: string | null
          seed: number
          settled_at: string | null
          settled_by: string | null
          status: Database["public"]["Enums"]["pickem_market_status"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          kind: Database["public"]["Enums"]["pickem_market_kind"]
          match_id: string
          odds_floor: number
          rake: number
          result_outcome?: string | null
          seed: number
          settled_at?: string | null
          settled_by?: string | null
          status?: Database["public"]["Enums"]["pickem_market_status"]
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["pickem_market_kind"]
          match_id?: string
          odds_floor?: number
          rake?: number
          result_outcome?: string | null
          seed?: number
          settled_at?: string | null
          settled_by?: string | null
          status?: Database["public"]["Enums"]["pickem_market_status"]
        }
        Relationships: [
          {
            foreignKeyName: "pickem_markets_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      pickem_outcomes: {
        Row: {
          final_odds: number | null
          key: string
          label: string
          market_id: string
          sort_order: number
          start_prob: number
        }
        ComputedFields: never
        Insert: {
          final_odds?: number | null
          key: string
          label: string
          market_id: string
          sort_order: number
          start_prob: number
        }
        Update: {
          final_odds?: number | null
          key?: string
          label?: string
          market_id?: string
          sort_order?: number
          start_prob?: number
        }
        Relationships: [
          {
            foreignKeyName: "pickem_outcomes_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "pickem_markets"
            referencedColumns: ["id"]
          },
        ]
      }
      pickem_pick_events: {
        Row: {
          charged: number | null
          created_at: string
          id: number
          kind: Database["public"]["Enums"]["pickem_pick_event_kind"]
          market_id: string
          outcome_key: string
          payout: number | null
          pick_id: string
          previous_outcome_key: string | null
          previous_stake: number | null
          request_id: string | null
          roblox_user_id: string
          stake: number
        }
        ComputedFields: never
        Insert: {
          charged?: number | null
          created_at?: string
          id?: never
          kind: Database["public"]["Enums"]["pickem_pick_event_kind"]
          market_id: string
          outcome_key: string
          payout?: number | null
          pick_id: string
          previous_outcome_key?: string | null
          previous_stake?: number | null
          request_id?: string | null
          roblox_user_id: string
          stake: number
        }
        Update: {
          charged?: number | null
          created_at?: string
          id?: never
          kind?: Database["public"]["Enums"]["pickem_pick_event_kind"]
          market_id?: string
          outcome_key?: string
          payout?: number | null
          pick_id?: string
          previous_outcome_key?: string | null
          previous_stake?: number | null
          request_id?: string | null
          roblox_user_id?: string
          stake?: number
        }
        Relationships: [
          {
            foreignKeyName: "pickem_pick_events_pick_id_fkey"
            columns: ["pick_id"]
            isOneToOne: false
            referencedRelation: "pickem_picks"
            referencedColumns: ["id"]
          },
        ]
      }
      pickem_picks: {
        Row: {
          claimed_at: string | null
          created_at: string
          id: string
          last_charged: number | null
          last_request_id: string | null
          market_id: string
          outcome_key: string
          payout: number | null
          roblox_user_id: string
          stake: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string | null
          created_at?: string
          id?: string
          last_charged?: number | null
          last_request_id?: string | null
          market_id: string
          outcome_key: string
          payout?: number | null
          roblox_user_id: string
          stake: number
          updated_at?: string
        }
        Update: {
          claimed_at?: string | null
          created_at?: string
          id?: string
          last_charged?: number | null
          last_request_id?: string | null
          market_id?: string
          outcome_key?: string
          payout?: number | null
          roblox_user_id?: string
          stake?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pickem_picks_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "pickem_markets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pickem_picks_market_id_outcome_key_fkey"
            columns: ["market_id", "outcome_key"]
            isOneToOne: false
            referencedRelation: "pickem_outcomes"
            referencedColumns: ["market_id", "key"]
          },
        ]
      }
      pickem_settings: {
        Row: {
          id: boolean
          odds_floor: number
          prob_clamp: number
          rake: number
          seed: number
          shrink_sets: number
          sigma: number
          stake_max: number
          stake_min: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          odds_floor?: number
          prob_clamp?: number
          rake?: number
          seed?: number
          shrink_sets?: number
          sigma?: number
          stake_max?: number
          stake_min?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: boolean
          odds_floor?: number
          prob_clamp?: number
          rake?: number
          seed?: number
          shrink_sets?: number
          sigma?: number
          stake_max?: number
          stake_min?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      player_card_overlays: {
        Row: {
          group_id: string
          height: number
          id: string
          image_path: string
          image_url: string
          image_w: number | null
          image_x: number | null
          image_y: number | null
          player_id: string
          season_number: number
          slot: string
          uploaded_at: string
          uploaded_by: string | null
          width: number
        }
        ComputedFields: never
        Insert: {
          group_id: string
          height: number
          id?: string
          image_path: string
          image_url: string
          image_w?: number | null
          image_x?: number | null
          image_y?: number | null
          player_id: string
          season_number: number
          slot: string
          uploaded_at?: string
          uploaded_by?: string | null
          width: number
        }
        Update: {
          group_id?: string
          height?: number
          id?: string
          image_path?: string
          image_url?: string
          image_w?: number | null
          image_x?: number | null
          image_y?: number | null
          player_id?: string
          season_number?: number
          slot?: string
          uploaded_at?: string
          uploaded_by?: string | null
          width?: number
        }
        Relationships: [
          {
            foreignKeyName: "player_card_overlays_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "card_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_card_overlays_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_card_overlays_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "v_leaderboard_identity"
            referencedColumns: ["id"]
          },
        ]
      }
      player_cards: {
        Row: {
          blocking: number
          generated_at: string
          generated_by: string | null
          group_id: string
          id: string
          image_path: string
          image_url: string
          ovr: number
          player_id: string
          position: string | null
          receiving: number
          scoring: number
          season_number: number
          serving: number
          setting: number
          spiking: number
          team_id: string | null
          template_id: string
        }
        ComputedFields: never
        Insert: {
          blocking: number
          generated_at?: string
          generated_by?: string | null
          group_id: string
          id?: string
          image_path: string
          image_url: string
          ovr: number
          player_id: string
          position?: string | null
          receiving: number
          scoring: number
          season_number: number
          serving: number
          setting: number
          spiking: number
          team_id?: string | null
          template_id: string
        }
        Update: {
          blocking?: number
          generated_at?: string
          generated_by?: string | null
          group_id?: string
          id?: string
          image_path?: string
          image_url?: string
          ovr?: number
          player_id?: string
          position?: string | null
          receiving?: number
          scoring?: number
          season_number?: number
          serving?: number
          setting?: number
          spiking?: number
          team_id?: string | null
          template_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_cards_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "card_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_cards_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_cards_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "v_leaderboard_identity"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_cards_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "standings"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "player_cards_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_cards_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "v_player_leaderboard"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "player_cards_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "card_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      player_match_stats: {
        Row: {
          aces: number
          ape_attempts: number
          ape_kills: number
          assists: number
          block_errors: number
          block_follows: number
          block_touches: number
          created_at: string
          delay_kills: number
          digs: number
          dives: number
          float_aces: number
          id: string
          jump_serve_aces: number
          kill_attempts: number
          kill_blocks: number
          match_id: string
          misc_errors: number
          player_id: string
          position: string | null
          quick_kills: number
          receive_errors: number
          serve_receives: number
          service_errors: number
          set_number: number
          setting_errors: number
          spiking_errors: number
          team_id: string
          wipes_tools: number
        }
        ComputedFields: never
        Insert: {
          aces: number
          ape_attempts: number
          ape_kills: number
          assists: number
          block_errors?: number
          block_follows: number
          block_touches: number
          created_at?: string
          delay_kills: number
          digs: number
          dives: number
          float_aces?: number
          id?: string
          jump_serve_aces?: number
          kill_attempts: number
          kill_blocks: number
          match_id: string
          misc_errors: number
          player_id: string
          position?: string | null
          quick_kills: number
          receive_errors?: number
          serve_receives?: number
          service_errors: number
          set_number: number
          setting_errors: number
          spiking_errors: number
          team_id: string
          wipes_tools: number
        }
        Update: {
          aces?: number
          ape_attempts?: number
          ape_kills?: number
          assists?: number
          block_errors?: number
          block_follows?: number
          block_touches?: number
          created_at?: string
          delay_kills?: number
          digs?: number
          dives?: number
          float_aces?: number
          id?: string
          jump_serve_aces?: number
          kill_attempts?: number
          kill_blocks?: number
          match_id?: string
          misc_errors?: number
          player_id?: string
          position?: string | null
          quick_kills?: number
          receive_errors?: number
          serve_receives?: number
          service_errors?: number
          set_number?: number
          setting_errors?: number
          spiking_errors?: number
          team_id?: string
          wipes_tools?: number
        }
        Relationships: [
          {
            foreignKeyName: "player_stats_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_stats_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_stats_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "v_leaderboard_identity"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_stats_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "standings"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "player_stats_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_stats_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "v_player_leaderboard"
            referencedColumns: ["team_id"]
          },
        ]
      }
      player_overalls: {
        Row: {
          created_at: string
          id: string
          overall: number
          player_id: string
          season_number: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          overall: number
          player_id: string
          season_number: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          overall?: number
          player_id?: string
          season_number?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "player_overalls_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_overalls_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "v_leaderboard_identity"
            referencedColumns: ["id"]
          },
        ]
      }
      player_team_seasons: {
        Row: {
          created_at: string
          height: string | null
          id: string
          joined_at: string
          left_at: string | null
          player_id: string
          position: string | null
          role: string | null
          season_id: string
          team_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          height?: string | null
          id?: string
          joined_at?: string
          left_at?: string | null
          player_id: string
          position?: string | null
          role?: string | null
          season_id: string
          team_id: string
        }
        Update: {
          created_at?: string
          height?: string | null
          id?: string
          joined_at?: string
          left_at?: string | null
          player_id?: string
          position?: string | null
          role?: string | null
          season_id?: string
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_team_seasons_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_team_seasons_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "v_leaderboard_identity"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_team_seasons_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_team_seasons_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "standings"
            referencedColumns: ["season_id"]
          },
          {
            foreignKeyName: "player_team_seasons_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "standings"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "player_team_seasons_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_team_seasons_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "v_player_leaderboard"
            referencedColumns: ["team_id"]
          },
        ]
      }
      players: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          id: string
          jersey_number: number | null
          last_synced_at: string
          roblox_user_id: number
          updated_at: string
          username: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          jersey_number?: number | null
          last_synced_at?: string
          roblox_user_id: number
          updated_at?: string
          username: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          jersey_number?: number | null
          last_synced_at?: string
          roblox_user_id?: number
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      playoff_brackets: {
        Row: {
          created_at: string
          display_order: number | null
          id: string
          loser_next_bracket_id: string | null
          loser_position: string | null
          match_id: string
          next_bracket_id: string | null
          playoff_group: string
          round: string
          season_id: string
          seed_away: number | null
          seed_home: number | null
          winner_position: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number | null
          id?: string
          loser_next_bracket_id?: string | null
          loser_position?: string | null
          match_id: string
          next_bracket_id?: string | null
          playoff_group?: string
          round: string
          season_id: string
          seed_away?: number | null
          seed_home?: number | null
          winner_position?: string | null
        }
        Update: {
          created_at?: string
          display_order?: number | null
          id?: string
          loser_next_bracket_id?: string | null
          loser_position?: string | null
          match_id?: string
          next_bracket_id?: string | null
          playoff_group?: string
          round?: string
          season_id?: string
          seed_away?: number | null
          seed_home?: number | null
          winner_position?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "playoff_brackets_loser_next_bracket_id_fkey"
            columns: ["loser_next_bracket_id"]
            isOneToOne: false
            referencedRelation: "playoff_brackets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playoff_brackets_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: true
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playoff_brackets_next_bracket_id_fkey"
            columns: ["next_bracket_id"]
            isOneToOne: false
            referencedRelation: "playoff_brackets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playoff_brackets_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playoff_brackets_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "standings"
            referencedColumns: ["season_id"]
          },
        ]
      }
      playoff_configs: {
        Row: {
          created_at: string
          elimination_type: string
          id: string
          name: string
          playin_teams: number
          qualified_teams: number
          template: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          elimination_type: string
          id?: string
          name: string
          playin_teams: number
          qualified_teams: number
          template?: string | null
        }
        Update: {
          created_at?: string
          elimination_type?: string
          id?: string
          name?: string
          playin_teams?: number
          qualified_teams?: number
          template?: string | null
        }
        Relationships: []
      }
      public_spec_snapshot: {
        Row: {
          generated_at: string
          payload: NonNullable<Json>
          pool_size: number
          region_id: string
        }
        ComputedFields: never
        Insert: {
          generated_at?: string
          payload: NonNullable<Json>
          pool_size?: number
          region_id: string
        }
        Update: {
          generated_at?: string
          payload?: NonNullable<Json>
          pool_size?: number
          region_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "public_spec_snapshot_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: true
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "public_spec_snapshot_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: true
            referencedRelation: "v_player_leaderboard"
            referencedColumns: ["region_id"]
          },
        ]
      }
      regions: {
        Row: {
          code: string
          id: string
          name: string
          standing_method: string
        }
        ComputedFields: never
        Insert: {
          code: string
          id?: string
          name: string
          standing_method?: string
        }
        Update: {
          code?: string
          id?: string
          name?: string
          standing_method?: string
        }
        Relationships: []
      }
      roblox_user_cache: {
        Row: {
          display_name: string | null
          fetched_at: string
          roblox_user_id: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          display_name?: string | null
          fetched_at?: string
          roblox_user_id: string
          username?: string | null
        }
        Update: {
          display_name?: string | null
          fetched_at?: string
          roblox_user_id?: string
          username?: string | null
        }
        Relationships: []
      }
      season_all_star_teams: {
        Row: {
          code: string
          name: string
          season_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          name: string
          season_id: string
          updated_at?: string
        }
        Update: {
          code?: string
          name?: string
          season_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "season_all_star_teams_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "season_all_star_teams_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "standings"
            referencedColumns: ["season_id"]
          },
        ]
      }
      season_awards: {
        Row: {
          all_star_captain: boolean
          all_star_slot: string | null
          all_star_team: string | null
          avatar_bucket_path: string | null
          award_name: string
          awarded_at: string
          category: Database["public"]["Enums"]["award_category"]
          created_at: string
          created_by: string | null
          full_avatar_url: string | null
          id: string
          player_id: string
          season_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          all_star_captain?: boolean
          all_star_slot?: string | null
          all_star_team?: string | null
          avatar_bucket_path?: string | null
          award_name: string
          awarded_at?: string
          category?: Database["public"]["Enums"]["award_category"]
          created_at?: string
          created_by?: string | null
          full_avatar_url?: string | null
          id?: string
          player_id: string
          season_id: string
          sort_order?: number
        }
        Update: {
          all_star_captain?: boolean
          all_star_slot?: string | null
          all_star_team?: string | null
          avatar_bucket_path?: string | null
          award_name?: string
          awarded_at?: string
          category?: Database["public"]["Enums"]["award_category"]
          created_at?: string
          created_by?: string | null
          full_avatar_url?: string | null
          id?: string
          player_id?: string
          season_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "season_awards_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "season_awards_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "v_leaderboard_identity"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "season_awards_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "season_awards_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "standings"
            referencedColumns: ["season_id"]
          },
        ]
      }
      season_podium: {
        Row: {
          created_at: string
          id: string
          is_override: boolean
          notes: string | null
          place: number
          season_id: string
          team_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_override?: boolean
          notes?: string | null
          place: number
          season_id: string
          team_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_override?: boolean
          notes?: string | null
          place?: number
          season_id?: string
          team_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "season_podium_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "season_podium_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "standings"
            referencedColumns: ["season_id"]
          },
          {
            foreignKeyName: "season_podium_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "standings"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "season_podium_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "season_podium_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "v_player_leaderboard"
            referencedColumns: ["team_id"]
          },
        ]
      }
      seasons: {
        Row: {
          bracket_contest_closes_at: string | null
          created_at: string
          end_date: string | null
          id: string
          league_type: string
          max_players: number
          name: string
          playoff_completed: boolean
          playoff_config_id: string | null
          playoff_started: boolean
          region_id: string
          season_number: number
          slug: string
          standings_hidden: boolean
          start_date: string
          theme: string | null
          updated_at: string
          weeks: number | null
        }
        ComputedFields: never
        Insert: {
          bracket_contest_closes_at?: string | null
          created_at?: string
          end_date?: string | null
          id?: string
          league_type?: string
          max_players?: number
          name: string
          playoff_completed?: boolean
          playoff_config_id?: string | null
          playoff_started?: boolean
          region_id: string
          season_number: number
          slug: string
          standings_hidden?: boolean
          start_date: string
          theme?: string | null
          updated_at?: string
          weeks?: number | null
        }
        Update: {
          bracket_contest_closes_at?: string | null
          created_at?: string
          end_date?: string | null
          id?: string
          league_type?: string
          max_players?: number
          name?: string
          playoff_completed?: boolean
          playoff_config_id?: string | null
          playoff_started?: boolean
          region_id?: string
          season_number?: number
          slug?: string
          standings_hidden?: boolean
          start_date?: string
          theme?: string | null
          updated_at?: string
          weeks?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "seasons_playoff_config_id_fkey"
            columns: ["playoff_config_id"]
            isOneToOne: false
            referencedRelation: "playoff_configs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seasons_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seasons_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "v_player_leaderboard"
            referencedColumns: ["region_id"]
          },
        ]
      }
      sheet_configs: {
        Row: {
          block_height: number
          block_stride: number
          created_at: string | null
          cron_enabled: boolean
          header_row: number
          id: string
          season_id: string
          sheet_id: string
          sheet_type: string
          tab_name: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          block_height?: number
          block_stride?: number
          created_at?: string | null
          cron_enabled?: boolean
          header_row?: number
          id?: string
          season_id: string
          sheet_id: string
          sheet_type: string
          tab_name: string
          updated_at?: string | null
        }
        Update: {
          block_height?: number
          block_stride?: number
          created_at?: string | null
          cron_enabled?: boolean
          header_row?: number
          id?: string
          season_id?: string
          sheet_id?: string
          sheet_type?: string
          tab_name?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sheet_configs_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sheet_configs_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "standings"
            referencedColumns: ["season_id"]
          },
        ]
      }
      sheet_sync_logs: {
        Row: {
          changes: NonNullable<Json>
          errors: NonNullable<Json>
          id: string
          rows_errored: number
          rows_processed: number
          sheet_config_id: string
          status: string
          synced_at: string
          triggered_by: string
        }
        ComputedFields: never
        Insert: {
          changes?: NonNullable<Json>
          errors?: NonNullable<Json>
          id?: string
          rows_errored?: number
          rows_processed?: number
          sheet_config_id: string
          status: string
          synced_at?: string
          triggered_by: string
        }
        Update: {
          changes?: NonNullable<Json>
          errors?: NonNullable<Json>
          id?: string
          rows_errored?: number
          rows_processed?: number
          sheet_config_id?: string
          status?: string
          synced_at?: string
          triggered_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "sheet_sync_logs_sheet_config_id_fkey"
            columns: ["sheet_config_id"]
            isOneToOne: false
            referencedRelation: "sheet_configs"
            referencedColumns: ["id"]
          },
        ]
      }
      spec_bonuses: {
        Row: {
          height_range_by_star: NonNullable<Json>
          ladder: number[]
          outside: number
          region_id: string
          scope_count: boolean
          scope_pct: boolean
          scope_per_set: boolean
          updated_at: string
          upper_finalist: number
        }
        ComputedFields: never
        Insert: {
          height_range_by_star?: NonNullable<Json>
          ladder?: number[]
          outside?: number
          region_id: string
          scope_count?: boolean
          scope_pct?: boolean
          scope_per_set?: boolean
          updated_at?: string
          upper_finalist?: number
        }
        Update: {
          height_range_by_star?: NonNullable<Json>
          ladder?: number[]
          outside?: number
          region_id?: string
          scope_count?: boolean
          scope_pct?: boolean
          scope_per_set?: boolean
          updated_at?: string
          upper_finalist?: number
        }
        Relationships: [
          {
            foreignKeyName: "spec_bonuses_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: true
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spec_bonuses_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: true
            referencedRelation: "v_player_leaderboard"
            referencedColumns: ["region_id"]
          },
        ]
      }
      spec_region_rules: {
        Row: {
          region_id: string
          secondary_required: number
          spec_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          region_id: string
          secondary_required?: number
          spec_id: string
          updated_at?: string
        }
        Update: {
          region_id?: string
          secondary_required?: number
          spec_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "spec_region_rules_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spec_region_rules_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "v_player_leaderboard"
            referencedColumns: ["region_id"]
          },
          {
            foreignKeyName: "spec_region_rules_spec_id_fkey"
            columns: ["spec_id"]
            isOneToOne: false
            referencedRelation: "specs"
            referencedColumns: ["id"]
          },
        ]
      }
      spec_requirements: {
        Row: {
          created_at: string
          id: string
          min_value: number | null
          region_id: string
          spec_id: string
          stat_key: string
          tier: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          min_value?: number | null
          region_id: string
          spec_id: string
          stat_key: string
          tier: string
        }
        Update: {
          created_at?: string
          id?: string
          min_value?: number | null
          region_id?: string
          spec_id?: string
          stat_key?: string
          tier?: string
        }
        Relationships: [
          {
            foreignKeyName: "spec_requirements_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spec_requirements_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "v_player_leaderboard"
            referencedColumns: ["region_id"]
          },
          {
            foreignKeyName: "spec_requirements_spec_id_fkey"
            columns: ["spec_id"]
            isOneToOne: false
            referencedRelation: "specs"
            referencedColumns: ["id"]
          },
        ]
      }
      spec_winners: {
        Row: {
          created_at: string
          id: string
          player_id: string
          season_id: string
          spec_id: string
          stars_awarded: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          player_id: string
          season_id: string
          spec_id: string
          stars_awarded: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          player_id?: string
          season_id?: string
          spec_id?: string
          stars_awarded?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "spec_winners_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spec_winners_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "v_leaderboard_identity"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spec_winners_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spec_winners_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "standings"
            referencedColumns: ["season_id"]
          },
          {
            foreignKeyName: "spec_winners_spec_id_fkey"
            columns: ["spec_id"]
            isOneToOne: false
            referencedRelation: "specs"
            referencedColumns: ["id"]
          },
        ]
      }
      specs: {
        Row: {
          created_at: string
          game_key: string | null
          height: number
          id: string
          is_custom: boolean
          is_vaulted: boolean
          name: string
          photo_url: string | null
          position: string | null
          secondary_required: number
          stars: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          game_key?: string | null
          height?: number
          id?: string
          is_custom?: boolean
          is_vaulted?: boolean
          name: string
          photo_url?: string | null
          position?: string | null
          secondary_required?: number
          stars?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          game_key?: string | null
          height?: number
          id?: string
          is_custom?: boolean
          is_vaulted?: boolean
          name?: string
          photo_url?: string | null
          position?: string | null
          secondary_required?: number
          stars?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      team_name_history: {
        Row: {
          changed_at: string
          id: string
          new_name: string
          old_name: string
          team_id: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          id?: string
          new_name: string
          old_name: string
          team_id: string
        }
        Update: {
          changed_at?: string
          id?: string
          new_name?: string
          old_name?: string
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_name_history_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "standings"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "team_name_history_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_name_history_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "v_player_leaderboard"
            referencedColumns: ["team_id"]
          },
        ]
      }
      teams: {
        Row: {
          brick_color: string | null
          brick_number: number | null
          created_at: string
          deleted_at: string | null
          id: string
          is_bye: boolean
          logo_bg_removed: boolean
          logo_url: string | null
          name: string
          previous_team_id: string | null
          season_id: string
          slug: string
          starting_lvr: number
          starting_points: number
          team_number: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          brick_color?: string | null
          brick_number?: number | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_bye?: boolean
          logo_bg_removed?: boolean
          logo_url?: string | null
          name: string
          previous_team_id?: string | null
          season_id: string
          slug: string
          starting_lvr?: number
          starting_points?: number
          team_number?: number | null
          updated_at?: string
        }
        Update: {
          brick_color?: string | null
          brick_number?: number | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_bye?: boolean
          logo_bg_removed?: boolean
          logo_url?: string | null
          name?: string
          previous_team_id?: string | null
          season_id?: string
          slug?: string
          starting_lvr?: number
          starting_points?: number
          team_number?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teams_previous_team_id_fkey"
            columns: ["previous_team_id"]
            isOneToOne: false
            referencedRelation: "standings"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "teams_previous_team_id_fkey"
            columns: ["previous_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teams_previous_team_id_fkey"
            columns: ["previous_team_id"]
            isOneToOne: false
            referencedRelation: "v_player_leaderboard"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "teams_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teams_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "standings"
            referencedColumns: ["season_id"]
          },
        ]
      }
      update_log_images: {
        Row: {
          caption: string | null
          created_at: string
          handle: string
          id: string
          storage_path: string
          update_log_id: string
          url: string
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          created_at?: string
          handle: string
          id?: string
          storage_path: string
          update_log_id: string
          url: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          handle?: string
          id?: string
          storage_path?: string
          update_log_id?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "update_log_images_update_log_id_fkey"
            columns: ["update_log_id"]
            isOneToOne: false
            referencedRelation: "update_logs"
            referencedColumns: ["id"]
          },
        ]
      }
      update_logs: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          id: string
          published_at: string | null
          released_at: string
          title: string | null
          updated_at: string
          version: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          created_by?: string | null
          id?: string
          published_at?: string | null
          released_at: string
          title?: string | null
          updated_at?: string
          version: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          id?: string
          published_at?: string | null
          released_at?: string
          title?: string | null
          updated_at?: string
          version?: string
        }
        Relationships: []
      }
      user_accounts: {
        Row: {
          created_at: string
          discord_avatar_url: string | null
          discord_display_name: string | null
          discord_user_id: string
          discord_username: string | null
          role_ids: string[]
          roles_valid_until: string | null
          roles_verified_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discord_avatar_url?: string | null
          discord_display_name?: string | null
          discord_user_id: string
          discord_username?: string | null
          role_ids?: string[]
          roles_valid_until?: string | null
          roles_verified_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          discord_avatar_url?: string | null
          discord_display_name?: string | null
          discord_user_id?: string
          discord_username?: string | null
          role_ids?: string[]
          roles_valid_until?: string | null
          roles_verified_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_group_blocks: {
        Row: {
          blocked_at: string
          blocked_by: string | null
          group_name: Database["public"]["Enums"]["access_group"] | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          blocked_at?: string
          blocked_by?: string | null
          group_name?: Database["public"]["Enums"]["access_group"] | null
          user_id: string
        }
        Update: {
          blocked_at?: string
          blocked_by?: string | null
          group_name?: Database["public"]["Enums"]["access_group"] | null
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      mv_records: {
        Row: {
          category: string | null
          grain: string | null
          match_id: string | null
          matches_played: number | null
          opponent_team_id: string | null
          played_at: string | null
          player_id: string | null
          position_counts: Json | null
          rank: number | null
          record_region_id: string | null
          record_season_id: string | null
          row_num: number | null
          scope_key: string | null
          scope_kind: string | null
          scope_region_id: string | null
          scope_season_id: string | null
          scope_season_number: number | null
          set_number: number | null
          sets_played: number | null
          subject: string | null
          team_id: string | null
          tied_beyond: number | null
          value: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      standings: {
        Row: {
          last_round_point_diff: number | null
          losses: number | null
          rank: number | null
          region_id: string | null
          season_id: string | null
          sets_lost: number | null
          sets_won: number | null
          starting_lvr: number | null
          starting_points: number | null
          team_id: string | null
          team_logo_bg_removed: boolean | null
          team_logo_url: string | null
          team_name: string | null
          team_slug: string | null
          total_bonus: number | null
          total_lvr: number | null
          total_points: number | null
          wins: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "seasons_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seasons_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "v_player_leaderboard"
            referencedColumns: ["region_id"]
          },
        ]
      }
      v_leaderboard_identity: {
        Row: {
          avatar_url: string | null
          display_name: string | null
          id: string | null
          username: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_matches_with_stats: {
        Row: {
          match_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "player_stats_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      v_player_leaderboard: {
        Row: {
          aces_per_set: number | null
          aces_total: number | null
          ape_attempts_per_set: number | null
          ape_attempts_total: number | null
          ape_kills_per_set: number | null
          ape_kills_total: number | null
          assists_per_set: number | null
          assists_total: number | null
          avatar_url: string | null
          block_follows_per_set: number | null
          block_follows_total: number | null
          block_touches_per_set: number | null
          block_touches_total: number | null
          blocks_per_set: number | null
          blocks_total: number | null
          delay_kills_per_set: number | null
          delay_kills_total: number | null
          digs_per_set: number | null
          digs_total: number | null
          display_name: string | null
          dives_per_set: number | null
          dives_total: number | null
          errors_per_set: number | null
          errors_total: number | null
          float_aces_per_set: number | null
          float_aces_total: number | null
          hit_eff: number | null
          jump_serve_aces_per_set: number | null
          jump_serve_aces_total: number | null
          kb_pct: number | null
          kill_attempts_per_set: number | null
          kill_attempts_total: number | null
          kill_blocks_per_set: number | null
          kill_blocks_total: number | null
          kills_per_set: number | null
          kills_total: number | null
          matches_played: number | null
          misc_errors_per_set: number | null
          misc_errors_total: number | null
          player_id: string | null
          points_per_set: number | null
          points_total: number | null
          position_counts: Json | null
          quick_kills_per_set: number | null
          quick_kills_total: number | null
          rec_eff: number | null
          receive_errors_total: number | null
          receives_per_set: number | null
          receives_total: number | null
          region_code: string | null
          region_id: string | null
          season_id: string | null
          season_name: string | null
          season_slug: string | null
          season_start_date: string | null
          serve_receives_per_set: number | null
          serve_receives_total: number | null
          service_errors_per_set: number | null
          service_errors_total: number | null
          service_score: number | null
          set_eff: number | null
          sets_played: number | null
          setting_errors_per_set: number | null
          setting_errors_total: number | null
          spiking_errors_per_set: number | null
          spiking_errors_total: number | null
          team_id: string | null
          team_logo_bg_removed: boolean | null
          team_logo_url: string | null
          team_name: string | null
          team_slug: string | null
          username: string | null
          wipes_tools_per_set: number | null
          wipes_tools_total: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_player_match_stat_sets: {
        Row: {
          aces: number | null
          ape_attempts: number | null
          ape_kills: number | null
          assists: number | null
          avatar_url: string | null
          block_errors: number | null
          block_follows: number | null
          block_touches: number | null
          contributions: number | null
          delay_kills: number | null
          digs: number | null
          display_name: string | null
          dives: number | null
          float_aces: number | null
          hit_eff: number | null
          jump_serve_aces: number | null
          kb_pct: number | null
          kill_attempts: number | null
          kill_blocks: number | null
          match_id: string | null
          misc_errors: number | null
          player_id: string | null
          points: number | null
          position: string | null
          quick_kills: number | null
          receive_errors: number | null
          serve_receives: number | null
          service_errors: number | null
          service_score: number | null
          set_eff: number | null
          set_number: number | null
          setting_errors: number | null
          spiking_errors: number | null
          team_id: string | null
          team_name: string | null
          total_aces: number | null
          total_attempts: number | null
          total_blocks: number | null
          total_errors: number | null
          total_kills: number | null
          total_receives: number | null
          username: string | null
          wipes_tools: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "player_stats_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_stats_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_stats_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "v_leaderboard_identity"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_stats_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "standings"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "player_stats_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_stats_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "v_player_leaderboard"
            referencedColumns: ["team_id"]
          },
        ]
      }
      v_player_match_stat_totals: {
        Row: {
          aces: number | null
          ape_attempts: number | null
          ape_kills: number | null
          assists: number | null
          avatar_url: string | null
          block_errors: number | null
          block_follows: number | null
          block_touches: number | null
          contributions: number | null
          delay_kills: number | null
          digs: number | null
          display_name: string | null
          dives: number | null
          float_aces: number | null
          hit_eff: number | null
          jump_serve_aces: number | null
          kb_pct: number | null
          kill_attempts: number | null
          kill_blocks: number | null
          match_id: string | null
          misc_errors: number | null
          player_id: string | null
          points: number | null
          quick_kills: number | null
          receive_errors: number | null
          serve_receives: number | null
          service_errors: number | null
          service_score: number | null
          set_eff: number | null
          sets_played: number | null
          setting_errors: number | null
          spiking_errors: number | null
          team_id: string | null
          team_name: string | null
          total_aces: number | null
          total_attempts: number | null
          total_blocks: number | null
          total_errors: number | null
          total_kills: number | null
          total_receives: number | null
          username: string | null
          wipes_tools: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "player_stats_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_stats_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_stats_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "v_leaderboard_identity"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_stats_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "standings"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "player_stats_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_stats_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "v_player_leaderboard"
            referencedColumns: ["team_id"]
          },
        ]
      }
      v_player_season_stats: {
        Row: {
          aces_per_set: number | null
          aces_total: number | null
          ape_attempts_per_set: number | null
          ape_attempts_total: number | null
          ape_kills_per_set: number | null
          ape_kills_total: number | null
          assists_per_set: number | null
          assists_total: number | null
          block_follows_per_set: number | null
          block_follows_total: number | null
          block_touches_per_set: number | null
          block_touches_total: number | null
          blocks_per_set: number | null
          blocks_total: number | null
          delay_kills_per_set: number | null
          delay_kills_total: number | null
          digs_per_set: number | null
          digs_total: number | null
          dives_per_set: number | null
          dives_total: number | null
          errors_per_set: number | null
          errors_total: number | null
          float_aces_per_set: number | null
          float_aces_total: number | null
          hit_eff: number | null
          jump_serve_aces_per_set: number | null
          jump_serve_aces_total: number | null
          kb_pct: number | null
          kill_attempts_per_set: number | null
          kill_attempts_total: number | null
          kill_blocks_per_set: number | null
          kill_blocks_total: number | null
          kills_per_set: number | null
          kills_total: number | null
          matches_played: number | null
          misc_errors_per_set: number | null
          misc_errors_total: number | null
          player_id: string | null
          points_per_set: number | null
          points_total: number | null
          quick_kills_per_set: number | null
          quick_kills_total: number | null
          rec_eff: number | null
          receive_errors_total: number | null
          receives_per_set: number | null
          receives_total: number | null
          season_id: string | null
          serve_receives_per_set: number | null
          serve_receives_total: number | null
          service_errors_per_set: number | null
          service_errors_total: number | null
          service_score: number | null
          set_eff: number | null
          sets_played: number | null
          setting_errors_per_set: number | null
          setting_errors_total: number | null
          spiking_errors_per_set: number | null
          spiking_errors_total: number | null
          wipes_tools_per_set: number | null
          wipes_tools_total: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_records: {
        Row: {
          category: string | null
          grain: string | null
          match_code: string | null
          match_id: string | null
          match_round: string | null
          matches_played: number | null
          opponent_team_id: string | null
          opponent_team_name: string | null
          opponent_team_slug: string | null
          played_at: string | null
          player_avatar_url: string | null
          player_display_name: string | null
          player_id: string | null
          player_username: string | null
          position_counts: Json | null
          rank: number | null
          record_region_id: string | null
          record_season_id: string | null
          region_code: string | null
          row_num: number | null
          scope_key: string | null
          scope_kind: string | null
          scope_region_id: string | null
          scope_season_id: string | null
          scope_season_number: number | null
          season_active: boolean | null
          season_name: string | null
          season_number: number | null
          season_slug: string | null
          set_number: number | null
          sets_played: number | null
          subject: string | null
          team_id: string | null
          team_logo_bg_removed: boolean | null
          team_logo_url: string | null
          team_name: string | null
          team_slug: string | null
          tied_beyond: number | null
          value: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      advance_playoff_winner: {
        Args: { p_match_id: string }
        Returns: undefined
      }
      audit_people: {
        Args: Record<PropertyKey, never>
        Returns: {
          discord_display_name: string
          discord_username: string
          user_id: string
        }[]
      }
      bracket_contest_entrants: {
        Args: { p_season_id: string }
        Returns: {
          avatar_url: string
          default_avatar_index: number
          display_name: string
          entry_id: string
          username: string
        }[]
      }
      bracket_contest_status: { Args: { p_season_id: string }; Returns: string }
      bump_cache_version: { Args: { p_tag: string }; Returns: undefined }
      can_write_media_type: { Args: { t: string }; Returns: boolean }
      clear_playoff_downstream: {
        Args: { p_bracket_id: string }
        Returns: undefined
      }
      complete_match: {
        Args: {
          p_away_bonus?: number
          p_away_lvr?: number
          p_away_points?: number
          p_away_sets_won: number
          p_home_bonus?: number
          p_home_lvr?: number
          p_home_points?: number
          p_home_sets_won: number
          p_is_forfeit?: boolean
          p_match_id: string
          p_point_diff?: number
          p_scheduled_at?: string
          p_sets: Json
        }
        Returns: {
          away_sets_won: number | null
          away_team_bonus: number | null
          away_team_id: string | null
          away_team_lvr: number | null
          away_team_points: number | null
          best_of: number
          created_at: string
          home_sets_won: number | null
          home_team_bonus: number | null
          home_team_id: string | null
          home_team_lvr: number | null
          home_team_points: number | null
          id: string
          is_forfeit: boolean | null
          match_code: string | null
          match_type: Database["public"]["Enums"]["match_type"]
          point_diff: number | null
          scheduled_at: string | null
          season_id: string
          status: Database["public"]["Enums"]["match_status"]
          updated_at: string
          week: number | null
        }
        SetofOptions: {
          from: "*"
          to: "matches"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      current_groups: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["access_group"][]
      }
      get_overall_inputs: {
        Args: { p_season_number: number }
        Returns: {
          avatar_url: string
          blocking_rank: number
          display_name: string
          player_id: string
          position: string
          receiving_rank: number
          region_code: string
          roblox_user_id: string
          scoring_rank: number
          serving_rank: number
          sets_played: number
          setting_rank: number
          spiking_rank: number
          team_id: string
          team_logo_url: string
          team_name: string
          username: string
        }[]
      }
      get_player_position_counts_ranged: {
        Args: { p_from?: string; p_season_id?: string; p_to?: string }
        Returns: {
          player_id: string
          position_counts: Json
        }[]
      }
      get_player_raw_stat_totals: {
        Args: { p_roblox_user_id: string; p_season_number?: number }
        Returns: {
          ape_attempts: number
          ape_kills: number
          assists: number
          block_follows: number
          block_touches: number
          delay_kills: number
          digs: number
          dives: number
          float_aces: number
          jump_serve_aces: number
          kill_attempts: number
          kill_blocks: number
          quick_kills: number
          receive_errors: number
          receives: number
          service_errors: number
          sets_played: number
          setting_errors: number
          spiking_errors: number
          wipes_tools: number
        }[]
      }
      get_player_season_stats_ranged: {
        Args: { p_from?: string; p_season_id?: string; p_to?: string }
        Returns: {
          aces_per_set: number
          aces_total: number
          ape_attempts_per_set: number
          ape_attempts_total: number
          ape_kills_per_set: number
          ape_kills_total: number
          assists_per_set: number
          assists_total: number
          block_follows_per_set: number
          block_follows_total: number
          block_touches_per_set: number
          block_touches_total: number
          blocks_per_set: number
          blocks_total: number
          delay_kills_per_set: number
          delay_kills_total: number
          digs_per_set: number
          digs_total: number
          dives_per_set: number
          dives_total: number
          errors_per_set: number
          errors_total: number
          float_aces_per_set: number
          float_aces_total: number
          hit_eff: number
          jump_serve_aces_per_set: number
          jump_serve_aces_total: number
          kb_pct: number
          kill_attempts_per_set: number
          kill_attempts_total: number
          kill_blocks_per_set: number
          kill_blocks_total: number
          kills_per_set: number
          kills_total: number
          matches_played: number
          misc_errors_per_set: number
          misc_errors_total: number
          player_id: string
          points_per_set: number
          points_total: number
          quick_kills_per_set: number
          quick_kills_total: number
          rec_eff: number
          receive_errors_total: number
          receives_per_set: number
          receives_total: number
          season_id: string
          serve_receives_per_set: number
          serve_receives_total: number
          service_errors_per_set: number
          service_errors_total: number
          service_score: number
          set_eff: number
          sets_played: number
          setting_errors_per_set: number
          setting_errors_total: number
          spiking_errors_per_set: number
          spiking_errors_total: number
          wipes_tools_per_set: number
          wipes_tools_total: number
        }[]
      }
      get_player_season_stats_scoped: {
        Args: {
          p_from?: string
          p_position?: string
          p_season_id?: string
          p_to?: string
        }
        Returns: {
          aces_per_set: number
          aces_total: number
          ape_attempts_per_set: number
          ape_attempts_total: number
          ape_kills_per_set: number
          ape_kills_total: number
          assists_per_set: number
          assists_total: number
          block_follows_per_set: number
          block_follows_total: number
          block_touches_per_set: number
          block_touches_total: number
          blocks_per_set: number
          blocks_total: number
          delay_kills_per_set: number
          delay_kills_total: number
          digs_per_set: number
          digs_total: number
          dives_per_set: number
          dives_total: number
          errors_per_set: number
          errors_total: number
          float_aces_per_set: number
          float_aces_total: number
          hit_eff: number
          jump_serve_aces_per_set: number
          jump_serve_aces_total: number
          kb_pct: number
          kill_attempts_per_set: number
          kill_attempts_total: number
          kill_blocks_per_set: number
          kill_blocks_total: number
          kills_per_set: number
          kills_total: number
          matches_played: number
          misc_errors_per_set: number
          misc_errors_total: number
          player_id: string
          points_per_set: number
          points_total: number
          quick_kills_per_set: number
          quick_kills_total: number
          rec_eff: number
          receive_errors_total: number
          receives_per_set: number
          receives_total: number
          season_id: string
          serve_receives_per_set: number
          serve_receives_total: number
          service_errors_per_set: number
          service_errors_total: number
          service_score: number
          set_eff: number
          sets_played: number
          setting_errors_per_set: number
          setting_errors_total: number
          spiking_errors_per_set: number
          spiking_errors_total: number
          wipes_tools_per_set: number
          wipes_tools_total: number
        }[]
      }
      get_player_stat_ranks: {
        Args: { p_roblox_user_id: string; p_season_number?: number }
        Returns: {
          aces_per_set: number
          assists_per_set: number
          blocking_rank: number
          blocks_per_set: number
          digs_per_set: number
          kills_per_set: number
          net_serve_per_set: number
          points_per_set: number
          receives_per_set: number
          receiving_rank: number
          scoring_rank: number
          serving_rank: number
          setting_rank: number
          spiking_rank: number
        }[]
      }
      get_raw_stat_summary: {
        Args: { p_season_number?: number }
        Returns: {
          aces_per_set_max: number
          aces_per_set_mean: number
          aces_per_set_min: number
          ape_attempts_max: number
          ape_attempts_mean: number
          ape_attempts_min: number
          ape_kills_max: number
          ape_kills_mean: number
          ape_kills_min: number
          assists_max: number
          assists_mean: number
          assists_min: number
          assists_per_set_max: number
          assists_per_set_mean: number
          assists_per_set_min: number
          block_follows_max: number
          block_follows_mean: number
          block_follows_min: number
          block_touches_max: number
          block_touches_mean: number
          block_touches_min: number
          blocks_per_set_max: number
          blocks_per_set_mean: number
          blocks_per_set_min: number
          delay_kills_max: number
          delay_kills_mean: number
          delay_kills_min: number
          digs_max: number
          digs_mean: number
          digs_min: number
          dives_max: number
          dives_mean: number
          dives_min: number
          float_aces_max: number
          float_aces_mean: number
          float_aces_min: number
          hit_pct_max: number
          hit_pct_mean: number
          hit_pct_min: number
          jump_serve_aces_max: number
          jump_serve_aces_mean: number
          jump_serve_aces_min: number
          kb_pct_max: number
          kb_pct_mean: number
          kb_pct_min: number
          kill_attempts_max: number
          kill_attempts_mean: number
          kill_attempts_min: number
          kill_blocks_max: number
          kill_blocks_mean: number
          kill_blocks_min: number
          kills_per_set_max: number
          kills_per_set_mean: number
          kills_per_set_min: number
          points_per_set_max: number
          points_per_set_mean: number
          points_per_set_min: number
          quick_kills_max: number
          quick_kills_mean: number
          quick_kills_min: number
          rec_pct_max: number
          rec_pct_mean: number
          rec_pct_min: number
          receive_errors_max: number
          receive_errors_mean: number
          receive_errors_min: number
          receives_max: number
          receives_mean: number
          receives_min: number
          receives_per_set_max: number
          receives_per_set_mean: number
          receives_per_set_min: number
          service_errors_max: number
          service_errors_mean: number
          service_errors_min: number
          set_pct_max: number
          set_pct_mean: number
          set_pct_min: number
          sets_played_max: number
          sets_played_mean: number
          sets_played_min: number
          setting_errors_max: number
          setting_errors_mean: number
          setting_errors_min: number
          spiking_errors_max: number
          spiking_errors_mean: number
          spiking_errors_min: number
          wipes_tools_max: number
          wipes_tools_mean: number
          wipes_tools_min: number
        }[]
      }
      has_any_group: {
        Args: { gs: Database["public"]["Enums"]["access_group"][] }
        Returns: boolean
      }
      has_group: {
        Args: { g: Database["public"]["Enums"]["access_group"] }
        Returns: boolean
      }
      pickem_activity: {
        Args: {
          p_before_at?: string
          p_before_id?: number
          p_before_source?: string
          p_limit: number
          p_season_id: string
          p_source: string
        }
        Returns: {
          action: string
          action_outcome: string
          actor_name: string
          charged: number
          created_at: string
          event_kind: Database["public"]["Enums"]["pickem_pick_event_kind"]
          id: number
          market_kind: Database["public"]["Enums"]["pickem_market_kind"]
          match_id: string
          outcome_key: string
          payout: number
          previous_outcome_key: string
          previous_stake: number
          roblox_user_id: string
          source: string
          stake: number
          target: Json
        }[]
      }
      pickem_market_odds: {
        Args: { p_market_ids: string[] }
        Returns: {
          market_id: string
          odds: number
          outcome_key: string
          pool: number
          staked: number
        }[]
      }
      place_pickem_pick: {
        Args: {
          p_market_id: string
          p_outcome_key: string
          p_request_id: string
          p_roblox_user_id: string
          p_stake: number
        }
        Returns: {
          charged: number
          outcome_key: string
          pick_id: string
          replayed: boolean
          stake: number
        }[]
      }
      player_category_ranks: {
        Args: { p_season_number?: number }
        Returns: {
          aces_per_set: number
          assists_per_set: number
          blocking_rank: number
          blocks_per_set: number
          digs_per_set: number
          kills_per_set: number
          net_serve_per_set: number
          player_id: string
          points_per_set: number
          receives_per_set: number
          receiving_rank: number
          roblox_user_id: number
          scoring_rank: number
          serving_rank: number
          sets_played: number
          setting_rank: number
          spiking_rank: number
        }[]
      }
      publish_bracket_contest: {
        Args: { p_season_id: string; p_user_id: string }
        Returns: {
          created_at: string
          id: string
          season_id: string
          status: Database["public"]["Enums"]["bracket_contest_entry_status"]
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "bracket_contests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      publish_game_data: {
        Args: { p_datasets: Json; p_spec_ops: Json }
        Returns: undefined
      }
      publish_pickem_markets: { Args: { p_markets: Json }; Returns: string[] }
      readvance_playoff_match: {
        Args: { p_match_id: string }
        Returns: {
          away_sets_won: number | null
          away_team_bonus: number | null
          away_team_id: string | null
          away_team_lvr: number | null
          away_team_points: number | null
          best_of: number
          created_at: string
          home_sets_won: number | null
          home_team_bonus: number | null
          home_team_id: string | null
          home_team_lvr: number | null
          home_team_points: number | null
          id: string
          is_forfeit: boolean | null
          match_code: string | null
          match_type: Database["public"]["Enums"]["match_type"]
          point_diff: number | null
          scheduled_at: string | null
          season_id: string
          status: Database["public"]["Enums"]["match_status"]
          updated_at: string
          week: number | null
        }
        SetofOptions: {
          from: "*"
          to: "matches"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      reapply_match_result: {
        Args: {
          p_away_bonus?: number
          p_away_lvr?: number
          p_away_points?: number
          p_away_sets_won: number
          p_home_bonus?: number
          p_home_lvr?: number
          p_home_points?: number
          p_home_sets_won: number
          p_is_forfeit?: boolean
          p_match_id: string
          p_point_diff?: number
          p_sets: Json
        }
        Returns: {
          away_sets_won: number | null
          away_team_bonus: number | null
          away_team_id: string | null
          away_team_lvr: number | null
          away_team_points: number | null
          best_of: number
          created_at: string
          home_sets_won: number | null
          home_team_bonus: number | null
          home_team_id: string | null
          home_team_lvr: number | null
          home_team_points: number | null
          id: string
          is_forfeit: boolean | null
          match_code: string | null
          match_type: Database["public"]["Enums"]["match_type"]
          point_diff: number | null
          scheduled_at: string | null
          season_id: string
          status: Database["public"]["Enums"]["match_status"]
          updated_at: string
          week: number | null
        }
        SetofOptions: {
          from: "*"
          to: "matches"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      refresh_records: { Args: Record<PropertyKey, never>; Returns: undefined }
      refund_pickem_markets: {
        Args: { p_market_ids: string[] }
        Returns: {
          market_id: string
          picks: number
          refunded: number
        }[]
      }
      replace_match_player_stats: {
        Args: { p_match_id: string; p_rows: Json }
        Returns: undefined
      }
      replace_region_spec_requirements: {
        Args: { p_region_id: string; p_specs: Json }
        Returns: undefined
      }
      reset_playoff_brackets: { Args: { p_season_id: string }; Returns: number }
      save_bracket_contest: {
        Args: {
          p_picks: Json
          p_season_id: string
          p_status: Database["public"]["Enums"]["bracket_contest_entry_status"]
          p_user_id: string
        }
        Returns: {
          created_at: string
          id: string
          season_id: string
          status: Database["public"]["Enums"]["bracket_contest_entry_status"]
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "bracket_contests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      save_spec_facts: {
        Args: { p_position: string; p_spec_id: string; p_stars: number }
        Returns: {
          created_at: string
          game_key: string | null
          height: number
          id: string
          is_custom: boolean
          is_vaulted: boolean
          name: string
          photo_url: string | null
          position: string | null
          secondary_required: number
          stars: number | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "specs"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      search_players_with_similarity: {
        Args: { search_term: string }
        Returns: {
          avatar_url: string
          display_name: string
          id: string
          roblox_user_id: string
          similarity_score: number
          username: string
        }[]
      }
      settle_pickem_matches: {
        Args: { p_dry_run: boolean; p_match_ids: string[] }
        Returns: {
          final_odds: number
          forfeit: boolean
          kind: Database["public"]["Enums"]["pickem_market_kind"]
          market_id: string
          match_id: string
          outcome_key: string
          payout: number
          picks: number
          result: string
          staked: number
        }[]
      }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      team_strength_ratings: {
        Args: { p_season_number?: number }
        Returns: {
          rating: number
          season_id: string
          sets: number
          spread: number
          team_id: string
        }[]
      }
      void_match: {
        Args: { p_match_id: string }
        Returns: {
          away_sets_won: number | null
          away_team_bonus: number | null
          away_team_id: string | null
          away_team_lvr: number | null
          away_team_points: number | null
          best_of: number
          created_at: string
          home_sets_won: number | null
          home_team_bonus: number | null
          home_team_id: string | null
          home_team_lvr: number | null
          home_team_points: number | null
          id: string
          is_forfeit: boolean | null
          match_code: string | null
          match_type: Database["public"]["Enums"]["match_type"]
          point_diff: number | null
          scheduled_at: string | null
          season_id: string
          status: Database["public"]["Enums"]["match_status"]
          updated_at: string
          week: number | null
        }
        SetofOptions: {
          from: "*"
          to: "matches"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      access_group:
        | "super_admin"
        | "admin"
        | "transaction"
        | "graphics"
        | "media"
        | "articles"
        | "information"
        | "statistics"
        | "specs"
        | "player_cards"
        | "awards"
      award_category:
        | "individual_winners"
        | "first_team"
        | "staff_team"
        | "champion_roster"
        | "all_star"
      bracket_contest_entry_status: "draft" | "published"
      match_status: "pending" | "scheduled" | "completed"
      match_type: "season" | "playoffs"
      pickem_market_kind: "winner" | "match_length"
      pickem_market_status: "open" | "settled" | "refunded"
      pickem_pick_event_kind: "placed" | "changed" | "claimed"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      access_group: [
        "super_admin",
        "admin",
        "transaction",
        "graphics",
        "media",
        "articles",
        "information",
        "statistics",
        "specs",
        "player_cards",
        "awards",
      ],
      award_category: [
        "individual_winners",
        "first_team",
        "staff_team",
        "champion_roster",
        "all_star",
      ],
      bracket_contest_entry_status: ["draft", "published"],
      match_status: ["pending", "scheduled", "completed"],
      match_type: ["season", "playoffs"],
      pickem_market_kind: ["winner", "match_length"],
      pickem_market_status: ["open", "settled", "refunded"],
      pickem_pick_event_kind: ["placed", "changed", "claimed"],
    },
  },
} as const
