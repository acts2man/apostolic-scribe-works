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
  public: {
    Tables: {
      adaptive_profiles: {
        Row: {
          confidence_scores: Json
          correction_preference_profile: Json
          created_at: string
          doctrinal_sensitivity_profile: Json
          formation_profile: Json
          id: string
          input_preference_profile: Json
          message_build_profile: Json
          preaching_mind_profile: Json
          profile_version: number
          role_profile: Json
          starter_template: string | null
          study_profile: Json
          total_interactions: number
          updated_at: string
          user_id: string
        }
        Insert: {
          confidence_scores?: Json
          correction_preference_profile?: Json
          created_at?: string
          doctrinal_sensitivity_profile?: Json
          formation_profile?: Json
          id?: string
          input_preference_profile?: Json
          message_build_profile?: Json
          preaching_mind_profile?: Json
          profile_version?: number
          role_profile?: Json
          starter_template?: string | null
          study_profile?: Json
          total_interactions?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          confidence_scores?: Json
          correction_preference_profile?: Json
          created_at?: string
          doctrinal_sensitivity_profile?: Json
          formation_profile?: Json
          id?: string
          input_preference_profile?: Json
          message_build_profile?: Json
          preaching_mind_profile?: Json
          profile_version?: number
          role_profile?: Json
          starter_template?: string | null
          study_profile?: Json
          total_interactions?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_job_sections: {
        Row: {
          content: Json | null
          created_at: string
          error_message: string | null
          id: string
          job_id: string
          section_name: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          content?: Json | null
          created_at?: string
          error_message?: string | null
          id?: string
          job_id: string
          section_name: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: Json | null
          created_at?: string
          error_message?: string | null
          id?: string
          job_id?: string
          section_name?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_job_sections_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "ai_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_jobs: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          input_payload: Json
          job_type: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          input_payload?: Json
          job_type: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          input_payload?: Json
          job_type?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      benchmark_library: {
        Row: {
          applies_to_engines: string[]
          category: string
          confidence_score: number
          content: string
          created_at: string
          id: string
          is_system: boolean
          scripture_refs: string[]
          sensitivity_level: string
          source_type: string
          tags: string[]
          title: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          applies_to_engines?: string[]
          category?: string
          confidence_score?: number
          content?: string
          created_at?: string
          id?: string
          is_system?: boolean
          scripture_refs?: string[]
          sensitivity_level?: string
          source_type?: string
          tags?: string[]
          title: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          applies_to_engines?: string[]
          category?: string
          confidence_score?: number
          content?: string
          created_at?: string
          id?: string
          is_system?: boolean
          scripture_refs?: string[]
          sensitivity_level?: string
          source_type?: string
          tags?: string[]
          title?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      context_usage_log: {
        Row: {
          context_summary: string | null
          created_at: string
          generation_type: string
          id: string
          influence_weight: string | null
          section_used_in: string | null
          source_id: string | null
          source_table: string
          user_id: string
          user_reaction: string | null
        }
        Insert: {
          context_summary?: string | null
          created_at?: string
          generation_type: string
          id?: string
          influence_weight?: string | null
          section_used_in?: string | null
          source_id?: string | null
          source_table: string
          user_id: string
          user_reaction?: string | null
        }
        Update: {
          context_summary?: string | null
          created_at?: string
          generation_type?: string
          id?: string
          influence_weight?: string | null
          section_used_in?: string | null
          source_id?: string | null
          source_table?: string
          user_id?: string
          user_reaction?: string | null
        }
        Relationships: []
      }
      contrastive_pairs: {
        Row: {
          applies_to_engines: string[]
          category: string
          confidence: number
          created_at: string
          id: string
          is_system: boolean
          key_difference_tags: string[]
          negative_example: string
          positive_example: string
          scripture_refs: string[]
          source_type: string
          title: string
          updated_at: string
          user_id: string | null
          why_negative_fails: string
          why_positive_is_better: string
        }
        Insert: {
          applies_to_engines?: string[]
          category?: string
          confidence?: number
          created_at?: string
          id?: string
          is_system?: boolean
          key_difference_tags?: string[]
          negative_example?: string
          positive_example?: string
          scripture_refs?: string[]
          source_type?: string
          title: string
          updated_at?: string
          user_id?: string | null
          why_negative_fails?: string
          why_positive_is_better?: string
        }
        Update: {
          applies_to_engines?: string[]
          category?: string
          confidence?: number
          created_at?: string
          id?: string
          is_system?: boolean
          key_difference_tags?: string[]
          negative_example?: string
          positive_example?: string
          scripture_refs?: string[]
          source_type?: string
          title?: string
          updated_at?: string
          user_id?: string | null
          why_negative_fails?: string
          why_positive_is_better?: string
        }
        Relationships: []
      }
      correction_memory: {
        Row: {
          active: boolean
          applicable_engines: string[]
          applied_count: number
          artifact_type: string
          benchmark_link: string | null
          confidence_level: number
          context: string | null
          correction_text: string
          correction_type: string
          created_at: string
          id: string
          is_approval: boolean
          original_output: string | null
          preferred_pattern: string | null
          related_scripture_refs: string[]
          revised_output: string | null
          source_feature: string | null
          source_output_id: string | null
          source_type: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          active?: boolean
          applicable_engines?: string[]
          applied_count?: number
          artifact_type?: string
          benchmark_link?: string | null
          confidence_level?: number
          context?: string | null
          correction_text: string
          correction_type?: string
          created_at?: string
          id?: string
          is_approval?: boolean
          original_output?: string | null
          preferred_pattern?: string | null
          related_scripture_refs?: string[]
          revised_output?: string | null
          source_feature?: string | null
          source_output_id?: string | null
          source_type?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          applicable_engines?: string[]
          applied_count?: number
          artifact_type?: string
          benchmark_link?: string | null
          confidence_level?: number
          context?: string | null
          correction_text?: string
          correction_type?: string
          created_at?: string
          id?: string
          is_approval?: boolean
          original_output?: string | null
          preferred_pattern?: string | null
          related_scripture_refs?: string[]
          revised_output?: string | null
          source_feature?: string | null
          source_output_id?: string | null
          source_type?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      cross_references: {
        Row: {
          id: string
          source_verse: string
          target_verse: string
        }
        Insert: {
          id?: string
          source_verse: string
          target_verse: string
        }
        Update: {
          id?: string
          source_verse?: string
          target_verse?: string
        }
        Relationships: []
      }
      daily_checkins: {
        Row: {
          checkin_date: string
          created_at: string
          id: string
          mood: string
          suggested_action: string | null
          user_id: string
        }
        Insert: {
          checkin_date?: string
          created_at?: string
          id?: string
          mood?: string
          suggested_action?: string | null
          user_id: string
        }
        Update: {
          checkin_date?: string
          created_at?: string
          id?: string
          mood?: string
          suggested_action?: string | null
          user_id?: string
        }
        Relationships: []
      }
      engagement_streaks: {
        Row: {
          created_at: string
          current_streak: number
          id: string
          last_active_date: string | null
          longest_streak: number
          total_active_days: number
          updated_at: string
          user_id: string
          weekly_focus: string | null
        }
        Insert: {
          created_at?: string
          current_streak?: number
          id?: string
          last_active_date?: string | null
          longest_streak?: number
          total_active_days?: number
          updated_at?: string
          user_id: string
          weekly_focus?: string | null
        }
        Update: {
          created_at?: string
          current_streak?: number
          id?: string
          last_active_date?: string | null
          longest_streak?: number
          total_active_days?: number
          updated_at?: string
          user_id?: string
          weekly_focus?: string | null
        }
        Relationships: []
      }
      entry_sections: {
        Row: {
          confidence: string
          created_at: string
          end_offset: number
          entry_id: string
          id: string
          section_type: string
          start_offset: number
        }
        Insert: {
          confidence?: string
          created_at?: string
          end_offset: number
          entry_id: string
          id?: string
          section_type: string
          start_offset: number
        }
        Update: {
          confidence?: string
          created_at?: string
          end_offset?: number
          entry_id?: string
          id?: string
          section_type?: string
          start_offset?: number
        }
        Relationships: [
          {
            foreignKeyName: "entry_sections_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "knowledge_base_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      formation_snapshots: {
        Row: {
          categories: Json
          created_at: string
          id: string
          insights: string[]
          signals: Json
          suggested_next_step: string | null
          summary_text: string | null
          updated_at: string
          user_id: string
          week_start: string
        }
        Insert: {
          categories?: Json
          created_at?: string
          id?: string
          insights?: string[]
          signals?: Json
          suggested_next_step?: string | null
          summary_text?: string | null
          updated_at?: string
          user_id: string
          week_start: string
        }
        Update: {
          categories?: Json
          created_at?: string
          id?: string
          insights?: string[]
          signals?: Json
          suggested_next_step?: string | null
          summary_text?: string | null
          updated_at?: string
          user_id?: string
          week_start?: string
        }
        Relationships: []
      }
      interlinear_cache: {
        Row: {
          book: string
          chapter: number
          created_at: string
          data: Json
          id: string
        }
        Insert: {
          book: string
          chapter: number
          created_at?: string
          data: Json
          id?: string
        }
        Update: {
          book?: string
          chapter?: number
          created_at?: string
          data?: Json
          id?: string
        }
        Relationships: []
      }
      kjv_strongs: {
        Row: {
          book: string
          chapter: number
          created_at: string
          id: number
          verse: number
          words: Json
        }
        Insert: {
          book: string
          chapter: number
          created_at?: string
          id?: number
          verse: number
          words: Json
        }
        Update: {
          book?: string
          chapter?: number
          created_at?: string
          id?: number
          verse?: number
          words?: Json
        }
        Relationships: []
      }
      knowledge_base_entries: {
        Row: {
          content: string | null
          created_at: string
          date_preached: string | null
          embedding: string | null
          id: string
          register: string | null
          scripture_refs: string[] | null
          tags: string[] | null
          title: string
          tone: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          content?: string | null
          created_at?: string
          date_preached?: string | null
          embedding?: string | null
          id?: string
          register?: string | null
          scripture_refs?: string[] | null
          tags?: string[] | null
          title: string
          tone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string | null
          created_at?: string
          date_preached?: string | null
          embedding?: string | null
          id?: string
          register?: string | null
          scripture_refs?: string[] | null
          tags?: string[] | null
          title?: string
          tone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      lexicon: {
        Row: {
          definition: string | null
          extended_definition: string | null
          strongs_number: string
          word: string | null
        }
        Insert: {
          definition?: string | null
          extended_definition?: string | null
          strongs_number: string
          word?: string | null
        }
        Update: {
          definition?: string | null
          extended_definition?: string | null
          strongs_number?: string
          word?: string | null
        }
        Relationships: []
      }
      live_sessions: {
        Row: {
          accepted_patterns: Json
          active: boolean
          active_burden: string | null
          active_scripture_refs: string[]
          checkpoint: Json | null
          correction_history: Json
          created_at: string
          current_goal: string | null
          current_message_direction: Json
          current_study_direction: Json
          drift_flags: Json
          established_doctrinal_center: string | null
          established_formation_goal: string | null
          established_governing_truth: string | null
          established_main_tension: string | null
          id: string
          rejected_patterns: Json
          sermon_id: string | null
          session_confidence: Json
          session_type: string
          study_entry_id: string | null
          turn_count: number
          updated_at: string
          user_id: string
        }
        Insert: {
          accepted_patterns?: Json
          active?: boolean
          active_burden?: string | null
          active_scripture_refs?: string[]
          checkpoint?: Json | null
          correction_history?: Json
          created_at?: string
          current_goal?: string | null
          current_message_direction?: Json
          current_study_direction?: Json
          drift_flags?: Json
          established_doctrinal_center?: string | null
          established_formation_goal?: string | null
          established_governing_truth?: string | null
          established_main_tension?: string | null
          id?: string
          rejected_patterns?: Json
          sermon_id?: string | null
          session_confidence?: Json
          session_type?: string
          study_entry_id?: string | null
          turn_count?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          accepted_patterns?: Json
          active?: boolean
          active_burden?: string | null
          active_scripture_refs?: string[]
          checkpoint?: Json | null
          correction_history?: Json
          created_at?: string
          current_goal?: string | null
          current_message_direction?: Json
          current_study_direction?: Json
          drift_flags?: Json
          established_doctrinal_center?: string | null
          established_formation_goal?: string | null
          established_governing_truth?: string | null
          established_main_tension?: string | null
          id?: string
          rejected_patterns?: Json
          sermon_id?: string | null
          session_confidence?: Json
          session_type?: string
          study_entry_id?: string | null
          turn_count?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      message_builder_guide_sections: {
        Row: {
          body_html: string
          display_order: number
          id: string
          is_published: boolean
          section_key: string
          title: string
          updated_at: string
        }
        Insert: {
          body_html?: string
          display_order?: number
          id?: string
          is_published?: boolean
          section_key: string
          title: string
          updated_at?: string
        }
        Update: {
          body_html?: string
          display_order?: number
          id?: string
          is_published?: boolean
          section_key?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      notes: {
        Row: {
          content: string | null
          created_at: string
          id: string
          scripture_ref: string | null
          sermon_id: string | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          content?: string | null
          created_at?: string
          id?: string
          scripture_ref?: string | null
          sermon_id?: string | null
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string | null
          created_at?: string
          id?: string
          scripture_ref?: string | null
          sermon_id?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notes_sermon_id_fkey"
            columns: ["sermon_id"]
            isOneToOne: false
            referencedRelation: "sermons"
            referencedColumns: ["id"]
          },
        ]
      }
      output_evaluations: {
        Row: {
          auto_evaluated: boolean
          created_at: string
          engine_versions: Json
          id: string
          output_id: string | null
          output_type: string
          overall_score: number
          scores: Json
          strengths: string[]
          user_id: string
          weaknesses: string[]
        }
        Insert: {
          auto_evaluated?: boolean
          created_at?: string
          engine_versions?: Json
          id?: string
          output_id?: string | null
          output_type?: string
          overall_score?: number
          scores?: Json
          strengths?: string[]
          user_id: string
          weaknesses?: string[]
        }
        Update: {
          auto_evaluated?: boolean
          created_at?: string
          engine_versions?: Json
          id?: string
          output_id?: string | null
          output_type?: string
          overall_score?: number
          scores?: Json
          strengths?: string[]
          user_id?: string
          weaknesses?: string[]
        }
        Relationships: []
      }
      phrasebook_v2: {
        Row: {
          confidence: string
          first_seen_at: string
          function_category: string
          id: string
          last_seen_at: string
          occurrence_count: number
          phrase_text: string
          source_entry_ids: string[] | null
          user_id: string
        }
        Insert: {
          confidence?: string
          first_seen_at?: string
          function_category: string
          id?: string
          last_seen_at?: string
          occurrence_count?: number
          phrase_text: string
          source_entry_ids?: string[] | null
          user_id: string
        }
        Update: {
          confidence?: string
          first_seen_at?: string
          function_category?: string
          id?: string
          last_seen_at?: string
          occurrence_count?: number
          phrase_text?: string
          source_entry_ids?: string[] | null
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          experience_level: string | null
          id: string
          intent: string
          onboarding_completed: boolean
          preaching_style: string | null
          role: string
          updated_at: string
          user_id: string
          victory_pin_hash: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          experience_level?: string | null
          id?: string
          intent?: string
          onboarding_completed?: boolean
          preaching_style?: string | null
          role?: string
          updated_at?: string
          user_id: string
          victory_pin_hash?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          experience_level?: string | null
          id?: string
          intent?: string
          onboarding_completed?: boolean
          preaching_style?: string | null
          role?: string
          updated_at?: string
          user_id?: string
          victory_pin_hash?: string | null
        }
        Relationships: []
      }
      sermon_results: {
        Row: {
          altar_call: string | null
          application: string | null
          context_section: string | null
          created_at: string
          full_manuscript: string | null
          id: string
          job_id: string
          opening: string | null
          prophetic_build: string | null
          revelation: string | null
          scripture: string | null
          source: string | null
          tension: string | null
          title: string | null
          topic: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          altar_call?: string | null
          application?: string | null
          context_section?: string | null
          created_at?: string
          full_manuscript?: string | null
          id?: string
          job_id: string
          opening?: string | null
          prophetic_build?: string | null
          revelation?: string | null
          scripture?: string | null
          source?: string | null
          tension?: string | null
          title?: string | null
          topic?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          altar_call?: string | null
          application?: string | null
          context_section?: string | null
          created_at?: string
          full_manuscript?: string | null
          id?: string
          job_id?: string
          opening?: string | null
          prophetic_build?: string | null
          revelation?: string | null
          scripture?: string | null
          source?: string | null
          tension?: string | null
          title?: string | null
          topic?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sermon_results_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "ai_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      sermon_versions: {
        Row: {
          content: Json
          created_at: string
          id: string
          notes: string | null
          sermon_id: string
          user_id: string
          version_label: string
        }
        Insert: {
          content?: Json
          created_at?: string
          id?: string
          notes?: string | null
          sermon_id: string
          user_id: string
          version_label?: string
        }
        Update: {
          content?: Json
          created_at?: string
          id?: string
          notes?: string | null
          sermon_id?: string
          user_id?: string
          version_label?: string
        }
        Relationships: [
          {
            foreignKeyName: "sermon_versions_sermon_id_fkey"
            columns: ["sermon_id"]
            isOneToOne: false
            referencedRelation: "sermons"
            referencedColumns: ["id"]
          },
        ]
      }
      sermons: {
        Row: {
          audience: string | null
          content: Json
          created_at: string
          goal: string | null
          id: string
          prep_stage: string
          scripture: string | null
          status: string
          title: string
          tone: string | null
          topic: string | null
          updated_at: string
          use_voice: boolean
          user_id: string
        }
        Insert: {
          audience?: string | null
          content?: Json
          created_at?: string
          goal?: string | null
          id?: string
          prep_stage?: string
          scripture?: string | null
          status?: string
          title?: string
          tone?: string | null
          topic?: string | null
          updated_at?: string
          use_voice?: boolean
          user_id: string
        }
        Update: {
          audience?: string | null
          content?: Json
          created_at?: string
          goal?: string | null
          id?: string
          prep_stage?: string
          scripture?: string | null
          status?: string
          title?: string
          tone?: string | null
          topic?: string | null
          updated_at?: string
          use_voice?: boolean
          user_id?: string
        }
        Relationships: []
      }
      spiritual_profiles: {
        Row: {
          battle_areas: string[]
          created_at: string
          disciplines: string[]
          growth_areas: string[]
          id: string
          identity_themes: string[]
          pain_points: string[]
          prayer_focuses: Json
          recurring_patterns: Json
          scripture_history: Json
          strengths: string[]
          trigger_patterns: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          battle_areas?: string[]
          created_at?: string
          disciplines?: string[]
          growth_areas?: string[]
          id?: string
          identity_themes?: string[]
          pain_points?: string[]
          prayer_focuses?: Json
          recurring_patterns?: Json
          scripture_history?: Json
          strengths?: string[]
          trigger_patterns?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          battle_areas?: string[]
          created_at?: string
          disciplines?: string[]
          growth_areas?: string[]
          id?: string
          identity_themes?: string[]
          pain_points?: string[]
          prayer_focuses?: Json
          recurring_patterns?: Json
          scripture_history?: Json
          strengths?: string[]
          trigger_patterns?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      study_entries: {
        Row: {
          created_at: string
          id: string
          input_text: string
          output_style: string
          results: Json
          scripture_refs: string[]
          study_mode: string
          tags: string[]
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          input_text: string
          output_style?: string
          results?: Json
          scripture_refs?: string[]
          study_mode?: string
          tags?: string[]
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          input_text?: string
          output_style?: string
          results?: Json
          scripture_refs?: string[]
          study_mode?: string
          tags?: string[]
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      study_notes: {
        Row: {
          content: string | null
          created_at: string
          highlight_color: string | null
          highlighted_text: string | null
          id: string
          metadata: Json
          note_type: string
          session_id: string | null
          source_study_id: string | null
          source_study_mode: string | null
          source_verse: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          content?: string | null
          created_at?: string
          highlight_color?: string | null
          highlighted_text?: string | null
          id?: string
          metadata?: Json
          note_type?: string
          session_id?: string | null
          source_study_id?: string | null
          source_study_mode?: string | null
          source_verse?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string | null
          created_at?: string
          highlight_color?: string | null
          highlighted_text?: string | null
          id?: string
          metadata?: Json
          note_type?: string
          session_id?: string | null
          source_study_id?: string | null
          source_study_mode?: string | null
          source_verse?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      study_notes_v2: {
        Row: {
          content: string | null
          created_at: string
          id: string
          source_reference: string | null
          source_study_id: string | null
          source_type: string
          title: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          content?: string | null
          created_at?: string
          id?: string
          source_reference?: string | null
          source_study_id?: string | null
          source_type?: string
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string | null
          created_at?: string
          id?: string
          source_reference?: string | null
          source_study_id?: string | null
          source_type?: string
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      study_results: {
        Row: {
          commentary: string | null
          created_at: string
          cross_references: Json | null
          doctrinal: Json | null
          governing_truth: string | null
          greek_hebrew: Json | null
          id: string
          job_id: string
          prior_analysis: Json | null
          scripture: string | null
          sensitivity: string | null
          study_mode: string | null
          title: string | null
          topical_chains: Json | null
          updated_at: string
          user_id: string
        }
        Insert: {
          commentary?: string | null
          created_at?: string
          cross_references?: Json | null
          doctrinal?: Json | null
          governing_truth?: string | null
          greek_hebrew?: Json | null
          id?: string
          job_id: string
          prior_analysis?: Json | null
          scripture?: string | null
          sensitivity?: string | null
          study_mode?: string | null
          title?: string | null
          topical_chains?: Json | null
          updated_at?: string
          user_id: string
        }
        Update: {
          commentary?: string | null
          created_at?: string
          cross_references?: Json | null
          doctrinal?: Json | null
          governing_truth?: string | null
          greek_hebrew?: Json | null
          id?: string
          job_id?: string
          prior_analysis?: Json | null
          scripture?: string | null
          sensitivity?: string | null
          study_mode?: string | null
          title?: string | null
          topical_chains?: Json | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "study_results_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "ai_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      study_to_message_queue: {
        Row: {
          consumed: boolean
          created_at: string
          id: string
          study_payload: Json
          user_id: string
        }
        Insert: {
          consumed?: boolean
          created_at?: string
          id?: string
          study_payload?: Json
          user_id: string
        }
        Update: {
          consumed?: boolean
          created_at?: string
          id?: string
          study_payload?: Json
          user_id?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          id: string
          plan: string
          sermon_generations_limit: number
          sermon_generations_used: number
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          plan?: string
          sermon_generations_limit?: number
          sermon_generations_used?: number
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          plan?: string
          sermon_generations_limit?: number
          sermon_generations_used?: number
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      system_audits: {
        Row: {
          audit_categories: Json
          created_at: string
          critical_failures: string[]
          engines_executed: string[]
          engines_skipped: string[]
          id: string
          output_id: string | null
          output_type: string
          raw_output_snapshot: string | null
          root_causes: Json
          user_id: string
          verdict: Json
        }
        Insert: {
          audit_categories?: Json
          created_at?: string
          critical_failures?: string[]
          engines_executed?: string[]
          engines_skipped?: string[]
          id?: string
          output_id?: string | null
          output_type?: string
          raw_output_snapshot?: string | null
          root_causes?: Json
          user_id: string
          verdict?: Json
        }
        Update: {
          audit_categories?: Json
          created_at?: string
          critical_failures?: string[]
          engines_executed?: string[]
          engines_skipped?: string[]
          id?: string
          output_id?: string | null
          output_type?: string
          raw_output_snapshot?: string | null
          root_causes?: Json
          user_id?: string
          verdict?: Json
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: string
          user_id: string
        }
        Insert: {
          id?: string
          role: string
          user_id: string
        }
        Update: {
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      verses: {
        Row: {
          book: string
          chapter: number
          id: string
          text_kjv: string
          verse: number
        }
        Insert: {
          book: string
          chapter: number
          id: string
          text_kjv: string
          verse: number
        }
        Update: {
          book?: string
          chapter?: number
          id?: string
          text_kjv?: string
          verse?: number
        }
        Relationships: []
      }
      victory_area_activity: {
        Row: {
          area_slug: string
          created_at: string
          detail: Json
          event_type: string
          id: string
          plan_id: string
          user_id: string
        }
        Insert: {
          area_slug: string
          created_at?: string
          detail?: Json
          event_type: string
          id?: string
          plan_id: string
          user_id: string
        }
        Update: {
          area_slug?: string
          created_at?: string
          detail?: Json
          event_type?: string
          id?: string
          plan_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "victory_area_activity_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "victory_area_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      victory_area_plans: {
        Row: {
          archetype: string
          area_slug: string
          created_at: string
          id: string
          last_activity_at: string | null
          progress: Json
          started_at: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          archetype: string
          area_slug: string
          created_at?: string
          id?: string
          last_activity_at?: string | null
          progress?: Json
          started_at?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          archetype?: string
          area_slug?: string
          created_at?: string
          id?: string
          last_activity_at?: string | null
          progress?: Json
          started_at?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "victory_area_plans_area_slug_fkey"
            columns: ["area_slug"]
            isOneToOne: false
            referencedRelation: "victory_area_teachings"
            referencedColumns: ["slug"]
          },
        ]
      }
      victory_area_teachings: {
        Row: {
          accountability_html: string | null
          archetype: string
          created_at: string
          display_order: number
          id: string
          is_keystone: boolean
          is_published: boolean
          practice: Json
          principle_html: string | null
          progression: Json
          scripture_anchor: Json
          slug: string
          tagline: string | null
          title: string
          updated_at: string
          why_html: string | null
        }
        Insert: {
          accountability_html?: string | null
          archetype: string
          created_at?: string
          display_order?: number
          id?: string
          is_keystone?: boolean
          is_published?: boolean
          practice?: Json
          principle_html?: string | null
          progression?: Json
          scripture_anchor?: Json
          slug: string
          tagline?: string | null
          title: string
          updated_at?: string
          why_html?: string | null
        }
        Update: {
          accountability_html?: string | null
          archetype?: string
          created_at?: string
          display_order?: number
          id?: string
          is_keystone?: boolean
          is_published?: boolean
          practice?: Json
          principle_html?: string | null
          progression?: Json
          scripture_anchor?: Json
          slug?: string
          tagline?: string | null
          title?: string
          updated_at?: string
          why_html?: string | null
        }
        Relationships: []
      }
      victory_battles: {
        Row: {
          battle_area: string | null
          battle_name: string | null
          breakthrough_notes: string | null
          category: string
          created_at: string
          description: string | null
          id: string
          intensity: number
          notes: string | null
          pathway_id: string | null
          resolved_at: string | null
          scripture_anchors: string[]
          scriptures: Json
          started_at: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          battle_area?: string | null
          battle_name?: string | null
          breakthrough_notes?: string | null
          category: string
          created_at?: string
          description?: string | null
          id?: string
          intensity?: number
          notes?: string | null
          pathway_id?: string | null
          resolved_at?: string | null
          scripture_anchors?: string[]
          scriptures?: Json
          started_at?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          battle_area?: string | null
          battle_name?: string | null
          breakthrough_notes?: string | null
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          intensity?: number
          notes?: string | null
          pathway_id?: string | null
          resolved_at?: string | null
          scripture_anchors?: string[]
          scriptures?: Json
          started_at?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      victory_checkins: {
        Row: {
          battle_category: string | null
          created_at: string
          embedding: string | null
          emotion_tags: string[]
          feeling: string | null
          freeform_text: string
          id: string
          prayer_need: string | null
          scripture_referenced: string[]
          self_reported_victory: boolean
          trigger_tags: string[]
          user_id: string
          victory_note: string | null
        }
        Insert: {
          battle_category?: string | null
          created_at?: string
          embedding?: string | null
          emotion_tags?: string[]
          feeling?: string | null
          freeform_text?: string
          id?: string
          prayer_need?: string | null
          scripture_referenced?: string[]
          self_reported_victory?: boolean
          trigger_tags?: string[]
          user_id: string
          victory_note?: string | null
        }
        Update: {
          battle_category?: string | null
          created_at?: string
          embedding?: string | null
          emotion_tags?: string[]
          feeling?: string | null
          freeform_text?: string
          id?: string
          prayer_need?: string | null
          scripture_referenced?: string[]
          self_reported_victory?: boolean
          trigger_tags?: string[]
          user_id?: string
          victory_note?: string | null
        }
        Relationships: []
      }
      victory_entries: {
        Row: {
          ai_response: string | null
          battle_area: string | null
          content: string
          created_at: string
          entry_type: string
          id: string
          profile_updated: boolean
          scriptures_given: Json
          sentiment: string | null
          user_id: string
        }
        Insert: {
          ai_response?: string | null
          battle_area?: string | null
          content: string
          created_at?: string
          entry_type: string
          id?: string
          profile_updated?: boolean
          scriptures_given?: Json
          sentiment?: string | null
          user_id: string
        }
        Update: {
          ai_response?: string | null
          battle_area?: string | null
          content?: string
          created_at?: string
          entry_type?: string
          id?: string
          profile_updated?: boolean
          scriptures_given?: Json
          sentiment?: string | null
          user_id?: string
        }
        Relationships: []
      }
      victory_guide_sections: {
        Row: {
          body_html: string
          display_order: number
          id: string
          is_published: boolean
          section_key: string
          title: string
          updated_at: string
        }
        Insert: {
          body_html?: string
          display_order?: number
          id?: string
          is_published?: boolean
          section_key: string
          title: string
          updated_at?: string
        }
        Update: {
          body_html?: string
          display_order?: number
          id?: string
          is_published?: boolean
          section_key?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      victory_journal: {
        Row: {
          content: string
          created_at: string
          id: string
          mood: string | null
          scripture_refs: string[]
          tags: string[]
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          content?: string
          created_at?: string
          id?: string
          mood?: string | null
          scripture_refs?: string[]
          tags?: string[]
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          mood?: string | null
          scripture_refs?: string[]
          tags?: string[]
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      victory_knowledge_base: {
        Row: {
          category: string
          content: string
          created_at: string
          embedding: string | null
          id: string
          tags: string[]
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string
          content?: string
          created_at?: string
          embedding?: string | null
          id?: string
          tags?: string[]
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          content?: string
          created_at?: string
          embedding?: string | null
          id?: string
          tags?: string[]
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      victory_pin_credentials: {
        Row: {
          created_at: string
          failed_attempts: number
          iterations: number
          locked_until: string | null
          pin_hash: string
          pin_salt: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          failed_attempts?: number
          iterations?: number
          locked_until?: string | null
          pin_hash: string
          pin_salt: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          failed_attempts?: number
          iterations?: number
          locked_until?: string | null
          pin_hash?: string
          pin_salt?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      victory_prayers: {
        Row: {
          battle_category: string | null
          created_at: string
          id: string
          prayer_text: string
          prayer_type: string
          saved: boolean
          scripture_basis: string[]
          title: string
          user_id: string
        }
        Insert: {
          battle_category?: string | null
          created_at?: string
          id?: string
          prayer_text: string
          prayer_type: string
          saved?: boolean
          scripture_basis?: string[]
          title: string
          user_id: string
        }
        Update: {
          battle_category?: string | null
          created_at?: string
          id?: string
          prayer_text?: string
          prayer_type?: string
          saved?: boolean
          scripture_basis?: string[]
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      victory_profiles: {
        Row: {
          background_summary: string | null
          baptized_in_jesus_name: boolean | null
          battle_areas: string[]
          church_connected: boolean | null
          church_name: string | null
          created_at: string
          current_season: string | null
          disciplines: string[]
          filled_with_holy_ghost: boolean | null
          growth_areas: string[]
          id: string
          identity_themes: string[]
          life_themes: Json
          pain_points: string[]
          prayer_focuses: string[]
          profile_depth: number
          raw_context: string | null
          recurring_patterns: string[]
          scripture_history: string[]
          spiritual_journey: string | null
          strengths: Json
          trigger_patterns: string[]
          updated_at: string
          user_id: string
          weakness_areas: Json
        }
        Insert: {
          background_summary?: string | null
          baptized_in_jesus_name?: boolean | null
          battle_areas?: string[]
          church_connected?: boolean | null
          church_name?: string | null
          created_at?: string
          current_season?: string | null
          disciplines?: string[]
          filled_with_holy_ghost?: boolean | null
          growth_areas?: string[]
          id?: string
          identity_themes?: string[]
          life_themes?: Json
          pain_points?: string[]
          prayer_focuses?: string[]
          profile_depth?: number
          raw_context?: string | null
          recurring_patterns?: string[]
          scripture_history?: string[]
          spiritual_journey?: string | null
          strengths?: Json
          trigger_patterns?: string[]
          updated_at?: string
          user_id: string
          weakness_areas?: Json
        }
        Update: {
          background_summary?: string | null
          baptized_in_jesus_name?: boolean | null
          battle_areas?: string[]
          church_connected?: boolean | null
          church_name?: string | null
          created_at?: string
          current_season?: string | null
          disciplines?: string[]
          filled_with_holy_ghost?: boolean | null
          growth_areas?: string[]
          id?: string
          identity_themes?: string[]
          life_themes?: Json
          pain_points?: string[]
          prayer_focuses?: string[]
          profile_depth?: number
          raw_context?: string | null
          recurring_patterns?: string[]
          scripture_history?: string[]
          spiritual_journey?: string | null
          strengths?: Json
          trigger_patterns?: string[]
          updated_at?: string
          user_id?: string
          weakness_areas?: Json
        }
        Relationships: []
      }
      victory_responses: {
        Row: {
          battle_id: string | null
          beneath_surface: string
          checkin_id: string | null
          created_at: string
          facing: string
          id: string
          identity_reminder: string
          next_steps: string[]
          prayer_focus: string
          saved: boolean
          scripture_reveals: Json
          user_id: string
          victory_looks_like: string
        }
        Insert: {
          battle_id?: string | null
          beneath_surface?: string
          checkin_id?: string | null
          created_at?: string
          facing?: string
          id?: string
          identity_reminder?: string
          next_steps?: string[]
          prayer_focus?: string
          saved?: boolean
          scripture_reveals?: Json
          user_id: string
          victory_looks_like?: string
        }
        Update: {
          battle_id?: string | null
          beneath_surface?: string
          checkin_id?: string | null
          created_at?: string
          facing?: string
          id?: string
          identity_reminder?: string
          next_steps?: string[]
          prayer_focus?: string
          saved?: boolean
          scripture_reveals?: Json
          user_id?: string
          victory_looks_like?: string
        }
        Relationships: [
          {
            foreignKeyName: "victory_responses_battle_id_fkey"
            columns: ["battle_id"]
            isOneToOne: false
            referencedRelation: "victory_battles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "victory_responses_checkin_id_fkey"
            columns: ["checkin_id"]
            isOneToOne: false
            referencedRelation: "victory_checkins"
            referencedColumns: ["id"]
          },
        ]
      }
      victory_teachings: {
        Row: {
          application: string | null
          created_at: string
          doctrine_notes: string | null
          id: string
          scriptures: Json
          teaching_area: string | null
          trigger_phrase: string | null
          user_id: string
        }
        Insert: {
          application?: string | null
          created_at?: string
          doctrine_notes?: string | null
          id?: string
          scriptures?: Json
          teaching_area?: string | null
          trigger_phrase?: string | null
          user_id: string
        }
        Update: {
          application?: string | null
          created_at?: string
          doctrine_notes?: string | null
          id?: string
          scriptures?: Json
          teaching_area?: string | null
          trigger_phrase?: string | null
          user_id?: string
        }
        Relationships: []
      }
      voice_directions: {
        Row: {
          created_at: string
          direction_text: string
          extracted_constraints: Json | null
          id: string
          is_active: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          direction_text: string
          extracted_constraints?: Json | null
          id?: string
          is_active?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          direction_text?: string
          extracted_constraints?: Json | null
          id?: string
          is_active?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      voice_evaluations: {
        Row: {
          confidence_warnings: string[] | null
          created_at: string
          evaluation_type: string
          id: string
          metadata: Json
          non_native_phrases: string[] | null
          overall_scores: Json
          section_scores: Json
          sermon_id: string | null
          traits_missing: string[] | null
          traits_used: string[] | null
          user_id: string
        }
        Insert: {
          confidence_warnings?: string[] | null
          created_at?: string
          evaluation_type?: string
          id?: string
          metadata?: Json
          non_native_phrases?: string[] | null
          overall_scores?: Json
          section_scores?: Json
          sermon_id?: string | null
          traits_missing?: string[] | null
          traits_used?: string[] | null
          user_id: string
        }
        Update: {
          confidence_warnings?: string[] | null
          created_at?: string
          evaluation_type?: string
          id?: string
          metadata?: Json
          non_native_phrases?: string[] | null
          overall_scores?: Json
          section_scores?: Json
          sermon_id?: string | null
          traits_missing?: string[] | null
          traits_used?: string[] | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "voice_evaluations_sermon_id_fkey"
            columns: ["sermon_id"]
            isOneToOne: false
            referencedRelation: "sermons"
            referencedColumns: ["id"]
          },
        ]
      }
      voice_feedback: {
        Row: {
          altar_score: number | null
          cadence_score: number | null
          created_at: string
          feedback_type: string
          id: string
          notes: string | null
          overall_score: number | null
          phrase_score: number | null
          processed: boolean
          selected_text: string | null
          sermon_id: string | null
          structure_score: number | null
          target_section: string | null
          tone_score: number | null
          user_id: string
        }
        Insert: {
          altar_score?: number | null
          cadence_score?: number | null
          created_at?: string
          feedback_type: string
          id?: string
          notes?: string | null
          overall_score?: number | null
          phrase_score?: number | null
          processed?: boolean
          selected_text?: string | null
          sermon_id?: string | null
          structure_score?: number | null
          target_section?: string | null
          tone_score?: number | null
          user_id: string
        }
        Update: {
          altar_score?: number | null
          cadence_score?: number | null
          created_at?: string
          feedback_type?: string
          id?: string
          notes?: string | null
          overall_score?: number | null
          phrase_score?: number | null
          processed?: boolean
          selected_text?: string | null
          sermon_id?: string | null
          structure_score?: number | null
          target_section?: string | null
          tone_score?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "voice_feedback_sermon_id_fkey"
            columns: ["sermon_id"]
            isOneToOne: false
            referencedRelation: "sermons"
            referencedColumns: ["id"]
          },
        ]
      }
      voice_gap_profiles: {
        Row: {
          application_gap: string
          cadence_gap: string
          concept_dwelling_gap: string
          confrontation_gap: string
          contrast_gap: string
          created_at: string
          development_mode: string
          development_priority_order: string[]
          doctrinal_articulation_gap: string
          enhancement_history: Json
          gap_confidence_scores: Json
          gap_signals: Json
          id: string
          pressure_build_gap: string
          revelation_gap: string
          structure_gap: string
          total_samples_analyzed: number
          updated_at: string
          user_id: string
        }
        Insert: {
          application_gap?: string
          cadence_gap?: string
          concept_dwelling_gap?: string
          confrontation_gap?: string
          contrast_gap?: string
          created_at?: string
          development_mode?: string
          development_priority_order?: string[]
          doctrinal_articulation_gap?: string
          enhancement_history?: Json
          gap_confidence_scores?: Json
          gap_signals?: Json
          id?: string
          pressure_build_gap?: string
          revelation_gap?: string
          structure_gap?: string
          total_samples_analyzed?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          application_gap?: string
          cadence_gap?: string
          concept_dwelling_gap?: string
          confrontation_gap?: string
          contrast_gap?: string
          created_at?: string
          development_mode?: string
          development_priority_order?: string[]
          doctrinal_articulation_gap?: string
          enhancement_history?: Json
          gap_confidence_scores?: Json
          gap_signals?: Json
          id?: string
          pressure_build_gap?: string
          revelation_gap?: string
          structure_gap?: string
          total_samples_analyzed?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      voice_preferences: {
        Row: {
          content: string
          context: string | null
          created_at: string
          id: string
          is_preferred: boolean
          preference_type: string
          source_feedback_ids: string[] | null
          strength: number
          updated_at: string
          user_id: string
        }
        Insert: {
          content: string
          context?: string | null
          created_at?: string
          id?: string
          is_preferred?: boolean
          preference_type: string
          source_feedback_ids?: string[] | null
          strength?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          context?: string | null
          created_at?: string
          id?: string
          is_preferred?: boolean
          preference_type?: string
          source_feedback_ids?: string[] | null
          strength?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      voice_profiles: {
        Row: {
          altar_call_profile: Json
          analysis_log: Json
          application_style: Json
          cadence_profile: Json
          category_confidence: Json
          confidence_stage: string
          context_coverage: Json
          core_identity: Json
          created_at: string
          delivery_variation: Json
          emotional_arc: Json
          id: string
          overall_confidence: number
          phrasebook: Json
          phrasebook_v2_confidence: string | null
          preaching_mind: Json
          structural_profile: Json
          theme_map: Json
          tone_profile: Json
          total_uploads_analyzed: number
          total_words_analyzed: number
          updated_at: string
          upload_guidance: Json
          use_direct_generation: boolean
          user_id: string
        }
        Insert: {
          altar_call_profile?: Json
          analysis_log?: Json
          application_style?: Json
          cadence_profile?: Json
          category_confidence?: Json
          confidence_stage?: string
          context_coverage?: Json
          core_identity?: Json
          created_at?: string
          delivery_variation?: Json
          emotional_arc?: Json
          id?: string
          overall_confidence?: number
          phrasebook?: Json
          phrasebook_v2_confidence?: string | null
          preaching_mind?: Json
          structural_profile?: Json
          theme_map?: Json
          tone_profile?: Json
          total_uploads_analyzed?: number
          total_words_analyzed?: number
          updated_at?: string
          upload_guidance?: Json
          use_direct_generation?: boolean
          user_id: string
        }
        Update: {
          altar_call_profile?: Json
          analysis_log?: Json
          application_style?: Json
          cadence_profile?: Json
          category_confidence?: Json
          confidence_stage?: string
          context_coverage?: Json
          core_identity?: Json
          created_at?: string
          delivery_variation?: Json
          emotional_arc?: Json
          id?: string
          overall_confidence?: number
          phrasebook?: Json
          phrasebook_v2_confidence?: string | null
          preaching_mind?: Json
          structural_profile?: Json
          theme_map?: Json
          tone_profile?: Json
          total_uploads_analyzed?: number
          total_words_analyzed?: number
          updated_at?: string
          upload_guidance?: Json
          use_direct_generation?: boolean
          user_id?: string
        }
        Relationships: []
      }
      weekly_focus: {
        Row: {
          created_at: string
          focus_area: string
          id: string
          user_id: string
          week_start: string
        }
        Insert: {
          created_at?: string
          focus_area?: string
          id?: string
          user_id: string
          week_start?: string
        }
        Update: {
          created_at?: string
          focus_area?: string
          id?: string
          user_id?: string
          week_start?: string
        }
        Relationships: []
      }
      words: {
        Row: {
          english_word: string | null
          greek_word: string | null
          id: string
          position: number
          strongs_number: string | null
          transliteration: string | null
          verse_id: string
        }
        Insert: {
          english_word?: string | null
          greek_word?: string | null
          id?: string
          position: number
          strongs_number?: string | null
          transliteration?: string | null
          verse_id: string
        }
        Update: {
          english_word?: string | null
          greek_word?: string | null
          id?: string
          position?: number
          strongs_number?: string | null
          transliteration?: string | null
          verse_id?: string
        }
        Relationships: []
      }
      workspace_sessions: {
        Row: {
          active_payload: Json
          archived_at: string | null
          conversation_history: Json
          created_at: string
          current_focus: string | null
          generated_artifacts: Json
          id: string
          last_active_at: string
          session_type: string
          status: string
          title: string
          ui_state: Json
          updated_at: string
          user_id: string
          workspace_key: string
        }
        Insert: {
          active_payload?: Json
          archived_at?: string | null
          conversation_history?: Json
          created_at?: string
          current_focus?: string | null
          generated_artifacts?: Json
          id?: string
          last_active_at?: string
          session_type?: string
          status?: string
          title?: string
          ui_state?: Json
          updated_at?: string
          user_id: string
          workspace_key?: string
        }
        Update: {
          active_payload?: Json
          archived_at?: string | null
          conversation_history?: Json
          created_at?: string
          current_focus?: string | null
          generated_artifacts?: Json
          id?: string
          last_active_at?: string
          session_type?: string
          status?: string
          title?: string
          ui_state?: Json
          updated_at?: string
          user_id?: string
          workspace_key?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: { Args: { _role: string; _user_id: string }; Returns: boolean }
      match_knowledge_base: {
        Args: {
          match_count?: number
          match_threshold?: number
          p_user_id?: string
          query_embedding: string
        }
        Returns: {
          content: string
          id: string
          scripture_refs: string[]
          similarity: number
          tags: string[]
          title: string
          tone: string
        }[]
      }
      match_victory_checkins: {
        Args: {
          match_count?: number
          match_threshold?: number
          p_user_id?: string
          query_embedding: string
        }
        Returns: {
          battle_category: string
          created_at: string
          emotion_tags: string[]
          feeling: string
          freeform_text: string
          id: string
          self_reported_victory: boolean
          similarity: number
          trigger_tags: string[]
        }[]
      }
      match_victory_knowledge_base: {
        Args: {
          match_count?: number
          match_threshold?: number
          p_user_id?: string
          query_embedding: string
        }
        Returns: {
          category: string
          content: string
          id: string
          similarity: number
          tags: string[]
          title: string
        }[]
      }
    }
    Enums: {
      [_ in never]: never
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
  public: {
    Enums: {},
  },
} as const
