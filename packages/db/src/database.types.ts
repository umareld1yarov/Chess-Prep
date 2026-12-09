// Сгенерировано Supabase по схеме проекта (generate_typescript_types), сокращено до Database.
// После изменения схемы пересоздать.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '17.1';
  };
  public: {
    Tables: {
      game_fetches: {
        Row: {
          fetched_at: string;
          newest_played_at: string | null;
          platform: string;
          username: string;
        };
        Insert: {
          fetched_at: string;
          newest_played_at?: string | null;
          platform: string;
          username: string;
        };
        Update: {
          fetched_at?: string;
          newest_played_at?: string | null;
          platform?: string;
          username?: string;
        };
        Relationships: [];
      };
      games: {
        Row: {
          black: string;
          created_at: string;
          data: NonNullable<Json>;
          id: string;
          platform: string;
          played_at: string;
          white: string;
        };
        Insert: {
          black: string;
          created_at?: string;
          data: NonNullable<Json>;
          id: string;
          platform: string;
          played_at: string;
          white: string;
        };
        Update: {
          black?: string;
          created_at?: string;
          data?: NonNullable<Json>;
          id?: string;
          platform?: string;
          played_at?: string;
          white?: string;
        };
        Relationships: [];
      };
      player_accounts: {
        Row: {
          created_at: string;
          id: string;
          platform: string;
          user_id: string;
          username: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          platform: string;
          user_id?: string;
          username: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          platform?: string;
          user_id?: string;
          username?: string;
        };
        Relationships: [];
      };
      training_cards: {
        Row: {
          due_at: string;
          interval_days: number;
          lapses: number;
          position_id: string;
          reps: number;
          reviewed_at: string;
          user_id: string;
        };
        Insert: {
          due_at: string;
          interval_days?: number;
          lapses?: number;
          position_id: string;
          reps?: number;
          reviewed_at?: string;
          user_id?: string;
        };
        Update: {
          due_at?: string;
          interval_days?: number;
          lapses?: number;
          position_id?: string;
          reps?: number;
          reviewed_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      training_attempts: {
        Row: {
          correct: boolean;
          created_at: string;
          daily: boolean;
          day: string;
          id: number;
          position_id: string;
          themes: string[];
          user_id: string;
        };
        Insert: {
          correct: boolean;
          created_at?: string;
          daily?: boolean;
          day: string;
          id?: never;
          position_id: string;
          themes?: string[];
          user_id?: string;
        };
        Update: {
          correct?: boolean;
          created_at?: string;
          daily?: boolean;
          day?: string;
          id?: never;
          position_id?: string;
          themes?: string[];
          user_id?: string;
        };
        Relationships: [];
      };
      rating_goals: {
        Row: {
          created_at: string;
          platform: string;
          start_rating: number;
          target: number;
          time_class: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          platform: string;
          start_rating: number;
          target: number;
          time_class: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          platform?: string;
          start_rating?: number;
          target?: number;
          time_class?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      position_evals: {
        Row: {
          best: string | null;
          cp: number | null;
          depth: number;
          evaluated_at: string;
          fen: string;
          mate: number | null;
          pv: string | null;
        };
        Insert: {
          best?: string | null;
          cp?: number | null;
          depth: number;
          evaluated_at?: string;
          fen: string;
          mate?: number | null;
          pv?: string | null;
        };
        Update: {
          best?: string | null;
          cp?: number | null;
          depth?: number;
          evaluated_at?: string;
          fen?: string;
          mate?: number | null;
          pv?: string | null;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
