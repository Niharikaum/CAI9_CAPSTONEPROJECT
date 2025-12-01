// Clean, minimal supabase types placeholder. Replace with
// `supabase gen types typescript` output when available.

export type Json = string | number | boolean | null | { [k: string]: Json } | Json[];

export interface Database {
  public: {
    Tables: {
      locations: {
        Row: {
          id: number;
          created_at: string | null;
          updated_at: string | null;
          name: string;
          lat: number;
          lng: number;
          type: string | null;
          description: string | null;
        };
        Insert: {
          id?: number;
          created_at?: string | null;
          updated_at?: string | null;
          name: string;
          lat: number;
          lng: number;
          type?: string | null;
          description?: string | null;
        };
        Update: {
          id?: number;
          created_at?: string | null;
          updated_at?: string | null;
          name?: string;
          lat?: number;
          lng?: number;
          type?: string | null;
          description?: string | null;
        };
      };
      profiles: {
        Row: {
          id: string;
          username: string | null;
          bio: string | null;
          mobile_number: string | null;
          location: Json | null;
          notification_settings: Json | null;
          last_active: string | null;
          created_at: string | null;
          updated_at: string | null;
        };
        Insert: {
          id: string;
          username?: string | null;
          bio?: string | null;
          mobile_number?: string | null;
          location?: Json | null;
          notification_settings?: Json | null;
          last_active?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Update: {
          id?: string;
          username?: string | null;
          bio?: string | null;
          mobile_number?: string | null;
          location?: Json | null;
          notification_settings?: Json | null;
          last_active?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in string]: { Args: any; Returns: any } };
  };
}
