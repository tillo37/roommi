// Generated to match supabase/migrations (same shape as `supabase gen types typescript --local`).
// Regenerate with: pnpm supabase gen types typescript --local > src/lib/data/supabase/database.types.ts

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          role: Database["public"]["Enums"]["user_role"];
          display_name: string;
          preferred_language: Database["public"]["Enums"]["language_code"];
          speaks: Database["public"]["Enums"]["language_code"][];
          avatar_color: string;
          phone_verified: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          role?: Database["public"]["Enums"]["user_role"];
          display_name: string;
          preferred_language?: Database["public"]["Enums"]["language_code"];
          speaks?: Database["public"]["Enums"]["language_code"][];
          avatar_color?: string;
          phone_verified?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          role?: Database["public"]["Enums"]["user_role"];
          display_name?: string;
          preferred_language?: Database["public"]["Enums"]["language_code"];
          speaks?: Database["public"]["Enums"]["language_code"][];
          avatar_color?: string;
          phone_verified?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      listings: {
        Row: {
          id: string;
          owner_id: string;
          status: Database["public"]["Enums"]["listing_status"];
          title: string;
          description: string;
          room_type: Database["public"]["Enums"]["room_type"];
          address_ko: string;
          area_label: string;
          district: string;
          lat: number;
          lng: number;
          deposit: number;
          monthly_rent: number;
          maintenance_fee: number;
          maintenance_includes: string[];
          size_m2: number;
          floor: number;
          total_floors: number;
          is_semi_basement: boolean;
          available_from: string;
          min_lease_months: number;
          video_url: string | null;
          options: string[];
          pets_allowed: boolean;
          smoking_allowed: boolean;
          flags: string[];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          status?: Database["public"]["Enums"]["listing_status"];
          title: string;
          description: string;
          room_type: Database["public"]["Enums"]["room_type"];
          address_ko: string;
          area_label: string;
          district: string;
          lat: number;
          lng: number;
          deposit: number;
          monthly_rent: number;
          maintenance_fee?: number;
          maintenance_includes?: string[];
          size_m2: number;
          floor: number;
          total_floors: number;
          is_semi_basement?: never;
          available_from: string;
          min_lease_months?: number;
          video_url?: string | null;
          options?: string[];
          pets_allowed?: boolean;
          smoking_allowed?: boolean;
          flags?: string[];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string;
          status?: Database["public"]["Enums"]["listing_status"];
          title?: string;
          description?: string;
          room_type?: Database["public"]["Enums"]["room_type"];
          address_ko?: string;
          area_label?: string;
          district?: string;
          lat?: number;
          lng?: number;
          deposit?: number;
          monthly_rent?: number;
          maintenance_fee?: number;
          maintenance_includes?: string[];
          size_m2?: number;
          floor?: number;
          total_floors?: number;
          is_semi_basement?: never;
          available_from?: string;
          min_lease_months?: number;
          video_url?: string | null;
          options?: string[];
          pets_allowed?: boolean;
          smoking_allowed?: boolean;
          flags?: string[];
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      listing_photos: {
        Row: {
          id: string;
          listing_id: string;
          storage_path: string;
          caption: string | null;
          position: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          listing_id: string;
          storage_path: string;
          caption?: string | null;
          position?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          listing_id?: string;
          storage_path?: string;
          caption?: string | null;
          position?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      viewing_checklists: {
        Row: {
          listing_id: string;
          sunlight_direction: Database["public"]["Enums"]["direction"];
          water_pressure: Database["public"]["Enums"]["level3"];
          mold_humidity: Database["public"]["Enums"]["mold_level"];
          noise_level: Database["public"]["Enums"]["level3"];
          nearest_station: string;
          walk_minutes_to_station: number;
          nearest_bus_stop_minutes: number;
          heating_type: Database["public"]["Enums"]["heating_type"];
          internet: Database["public"]["Enums"]["internet_type"];
          security: Json;
          notes: string | null;
          updated_at: string;
        };
        Insert: {
          listing_id: string;
          sunlight_direction: Database["public"]["Enums"]["direction"];
          water_pressure: Database["public"]["Enums"]["level3"];
          mold_humidity: Database["public"]["Enums"]["mold_level"];
          noise_level: Database["public"]["Enums"]["level3"];
          nearest_station: string;
          walk_minutes_to_station: number;
          nearest_bus_stop_minutes: number;
          heating_type: Database["public"]["Enums"]["heating_type"];
          internet: Database["public"]["Enums"]["internet_type"];
          security?: Json;
          notes?: string | null;
          updated_at?: string;
        };
        Update: {
          listing_id?: string;
          sunlight_direction?: Database["public"]["Enums"]["direction"];
          water_pressure?: Database["public"]["Enums"]["level3"];
          mold_humidity?: Database["public"]["Enums"]["mold_level"];
          noise_level?: Database["public"]["Enums"]["level3"];
          nearest_station?: string;
          walk_minutes_to_station?: number;
          nearest_bus_stop_minutes?: number;
          heating_type?: Database["public"]["Enums"]["heating_type"];
          internet?: Database["public"]["Enums"]["internet_type"];
          security?: Json;
          notes?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      favorites: {
        Row: {
          user_id: string;
          listing_id: string;
          created_at: string;
        };
        Insert: {
          user_id: string;
          listing_id: string;
          created_at?: string;
        };
        Update: {
          user_id?: string;
          listing_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      viewing_requests: {
        Row: {
          id: string;
          listing_id: string;
          tenant_id: string;
          landlord_id: string;
          mode: Database["public"]["Enums"]["viewing_mode"];
          slots: string[];
          accepted_slot: string | null;
          status: Database["public"]["Enums"]["viewing_status"];
          note: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          listing_id: string;
          tenant_id: string;
          landlord_id: string;
          mode: Database["public"]["Enums"]["viewing_mode"];
          slots: string[];
          accepted_slot?: string | null;
          status?: Database["public"]["Enums"]["viewing_status"];
          note?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          listing_id?: string;
          tenant_id?: string;
          landlord_id?: string;
          mode?: Database["public"]["Enums"]["viewing_mode"];
          slots?: string[];
          accepted_slot?: string | null;
          status?: Database["public"]["Enums"]["viewing_status"];
          note?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      conversations: {
        Row: {
          id: string;
          listing_id: string;
          tenant_id: string;
          landlord_id: string;
          created_at: string;
          last_message_at: string;
        };
        Insert: {
          id?: string;
          listing_id: string;
          tenant_id: string;
          landlord_id: string;
          created_at?: string;
          last_message_at?: string;
        };
        Update: {
          id?: string;
          listing_id?: string;
          tenant_id?: string;
          landlord_id?: string;
          created_at?: string;
          last_message_at?: string;
        };
        Relationships: [];
      };
      messages: {
        Row: {
          id: string;
          conversation_id: string;
          sender_id: string;
          original_text: string;
          original_language: Database["public"]["Enums"]["language_code"];
          template_id: Database["public"]["Enums"]["quick_reply_template"] | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          sender_id: string;
          original_text: string;
          original_language: Database["public"]["Enums"]["language_code"];
          template_id?: Database["public"]["Enums"]["quick_reply_template"] | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          conversation_id?: string;
          sender_id?: string;
          original_text?: string;
          original_language?: Database["public"]["Enums"]["language_code"];
          template_id?: Database["public"]["Enums"]["quick_reply_template"] | null;
          created_at?: string;
        };
        Relationships: [];
      };
      message_translations: {
        Row: {
          message_id: string;
          target_language: Database["public"]["Enums"]["language_code"];
          translated_text: string;
          provider: Database["public"]["Enums"]["translation_provider"];
          created_at: string;
        };
        Insert: {
          message_id: string;
          target_language: Database["public"]["Enums"]["language_code"];
          translated_text: string;
          provider: Database["public"]["Enums"]["translation_provider"];
          created_at?: string;
        };
        Update: {
          message_id?: string;
          target_language?: Database["public"]["Enums"]["language_code"];
          translated_text?: string;
          provider?: Database["public"]["Enums"]["translation_provider"];
          created_at?: string;
        };
        Relationships: [];
      };
      leases: {
        Row: {
          id: string;
          listing_id: string;
          tenant_id: string;
          landlord_id: string;
          start_date: string;
          end_date: string;
          deposit: number;
          monthly_rent: number;
          maintenance_fee: number;
          rent_due_day: number;
          status: Database["public"]["Enums"]["lease_status"];
          created_at: string;
        };
        Insert: {
          id?: string;
          listing_id: string;
          tenant_id: string;
          landlord_id: string;
          start_date: string;
          end_date: string;
          deposit: number;
          monthly_rent: number;
          maintenance_fee?: number;
          rent_due_day: number;
          status?: Database["public"]["Enums"]["lease_status"];
          created_at?: string;
        };
        Update: {
          id?: string;
          listing_id?: string;
          tenant_id?: string;
          landlord_id?: string;
          start_date?: string;
          end_date?: string;
          deposit?: number;
          monthly_rent?: number;
          maintenance_fee?: number;
          rent_due_day?: number;
          status?: Database["public"]["Enums"]["lease_status"];
          created_at?: string;
        };
        Relationships: [];
      };
      payments: {
        Row: {
          id: string;
          lease_id: string;
          period_month: string;
          due_date: string;
          amount: number;
          paid_at: string | null;
          receipt_no: string | null;
          provider_ref: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          lease_id: string;
          period_month: string;
          due_date: string;
          amount: number;
          paid_at?: string | null;
          receipt_no?: string | null;
          provider_ref?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          lease_id?: string;
          period_month?: string;
          due_date?: string;
          amount?: number;
          paid_at?: string | null;
          receipt_no?: string | null;
          provider_ref?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      deposits: {
        Row: {
          id: string;
          lease_id: string;
          amount: number;
          status: Database["public"]["Enums"]["deposit_status"];
          refund_amount: number | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          lease_id: string;
          amount: number;
          status?: Database["public"]["Enums"]["deposit_status"];
          refund_amount?: number | null;
          updated_at?: string;
        };
        Update: {
          id?: string;
          lease_id?: string;
          amount?: number;
          status?: Database["public"]["Enums"]["deposit_status"];
          refund_amount?: number | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      deposit_events: {
        Row: {
          id: string;
          deposit_id: string;
          at: string;
          actor_id: string | null;
          from_status: Database["public"]["Enums"]["deposit_status"];
          to_status: Database["public"]["Enums"]["deposit_status"];
          note: string | null;
          evidence_paths: string[];
        };
        Insert: {
          id?: string;
          deposit_id: string;
          at?: string;
          actor_id?: string | null;
          from_status: Database["public"]["Enums"]["deposit_status"];
          to_status: Database["public"]["Enums"]["deposit_status"];
          note?: string | null;
          evidence_paths?: string[];
        };
        Update: {
          id?: string;
          deposit_id?: string;
          at?: string;
          actor_id?: string | null;
          from_status?: Database["public"]["Enums"]["deposit_status"];
          to_status?: Database["public"]["Enums"]["deposit_status"];
          note?: string | null;
          evidence_paths?: string[];
        };
        Relationships: [];
      };
      move_out_reports: {
        Row: {
          lease_id: string;
          items: Json;
          photo_paths: string[];
          tenant_confirmed_at: string | null;
          landlord_confirmed_at: string | null;
          proposed_deduction: number;
          updated_at: string;
        };
        Insert: {
          lease_id: string;
          items?: Json;
          photo_paths?: string[];
          tenant_confirmed_at?: string | null;
          landlord_confirmed_at?: string | null;
          proposed_deduction?: number;
          updated_at?: string;
        };
        Update: {
          lease_id?: string;
          items?: Json;
          photo_paths?: string[];
          tenant_confirmed_at?: string | null;
          landlord_confirmed_at?: string | null;
          proposed_deduction?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      is_lease_party: { Args: { p_lease: string }; Returns: boolean };
      is_conversation_party: { Args: { p_conv: string }; Returns: boolean };
      owns_listing: { Args: { p_listing: string }; Returns: boolean };
      is_landlord: { Args: Record<PropertyKey, never>; Returns: boolean };
    };
    Enums: {
      user_role: "tenant" | "landlord" | "admin";
      language_code: "en" | "ko" | "uz" | "ru" | "zh" | "vi" | "ja" | "mn";
      room_type: "one_room" | "two_room" | "officetel" | "share_house" | "hasuk";
      listing_status: "draft" | "published" | "archived";
      direction: "N" | "NE" | "E" | "SE" | "S" | "SW" | "W" | "NW";
      level3: "low" | "medium" | "high";
      mold_level: "none" | "minor" | "visible";
      heating_type: "floor_gas" | "floor_electric" | "central" | "aircon_heater";
      internet_type: "included_fiber" | "included_basic" | "tenant_contracts";
      viewing_mode: "in_person" | "video";
      viewing_status: "pending" | "accepted" | "declined" | "cancelled";
      quick_reply_template: "repair_request" | "rent_date" | "move_out_notice" | "viewing_confirm";
      translation_provider: "claude" | "template" | "demo";
      lease_status: "pending_signature" | "active" | "ended";
      deposit_status: "pending" | "held" | "released_to_landlord" | "refund_requested" | "refunded" | "disputed";
    };
    CompositeTypes: { [_ in never]: never };
  };
};

type PublicSchema = Database["public"];
export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"];
export type TablesInsert<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Update"];
export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T];
