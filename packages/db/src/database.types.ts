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
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
