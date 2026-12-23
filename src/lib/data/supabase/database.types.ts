export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: { Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json }; Returns: Json };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      ai_usage: {
        Row: {
          calls: number;
          day: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          calls: number;
          day: string;
          user_id: string;
        };
        Update: {
          calls?: number;
          day?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ai_usage_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      conversations: {
        Row: {
          created_at: string;
          id: string;
          landlord_id: string;
          last_message_at: string;
          listing_id: string;
          tenant_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          landlord_id: string;
          last_message_at?: string;
          listing_id: string;
          tenant_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          landlord_id?: string;
          last_message_at?: string;
          listing_id?: string;
          tenant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "conversations_landlord_id_fkey";
            columns: ["landlord_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conversations_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conversations_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      deposit_events: {
        Row: {
          actor_id: string | null;
          at: string;
          deposit_id: string;
          evidence_paths: string[];
          from_status: Database["public"]["Enums"]["deposit_status"];
          id: string;
          note: string | null;
          to_status: Database["public"]["Enums"]["deposit_status"];
        };
        ComputedFields: never;
        Insert: {
          actor_id?: string | null;
          at?: string;
          deposit_id: string;
          evidence_paths?: string[];
          from_status: Database["public"]["Enums"]["deposit_status"];
          id?: string;
          note?: string | null;
          to_status: Database["public"]["Enums"]["deposit_status"];
        };
        Update: {
          actor_id?: string | null;
          at?: string;
          deposit_id?: string;
          evidence_paths?: string[];
          from_status?: Database["public"]["Enums"]["deposit_status"];
          id?: string;
          note?: string | null;
          to_status?: Database["public"]["Enums"]["deposit_status"];
        };
        Relationships: [
          {
            foreignKeyName: "deposit_events_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "deposit_events_deposit_id_fkey";
            columns: ["deposit_id"];
            isOneToOne: false;
            referencedRelation: "deposits";
            referencedColumns: ["id"];
          },
        ];
      };
      deposits: {
        Row: {
          amount: number;
          id: string;
          lease_id: string;
          refund_amount: number | null;
          status: Database["public"]["Enums"]["deposit_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          id?: string;
          lease_id: string;
          refund_amount?: number | null;
          status?: Database["public"]["Enums"]["deposit_status"];
          updated_at?: string;
        };
        Update: {
          amount?: number;
          id?: string;
          lease_id?: string;
          refund_amount?: number | null;
          status?: Database["public"]["Enums"]["deposit_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "deposits_lease_id_fkey";
            columns: ["lease_id"];
            isOneToOne: true;
            referencedRelation: "leases";
            referencedColumns: ["id"];
          },
        ];
      };
      favorites: {
        Row: {
          created_at: string;
          listing_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          listing_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          listing_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "favorites_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "favorites_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      leads: {
        Row: {
          admin_notes: string;
          budget_deposit: number;
          budget_monthly: number;
          contact: string;
          contact_method: string;
          created_at: string;
          id: string;
          language: string;
          listing_ids: string[];
          lost_reason: string | null;
          matched_at: string | null;
          move_in: string;
          name: string;
          nationality: string;
          note: string;
          shortlist_token: string;
          status: string;
          stay_months: number;
          university_id: string;
        };
        ComputedFields: never;
        Insert: {
          admin_notes?: string;
          budget_deposit: number;
          budget_monthly: number;
          contact: string;
          contact_method: string;
          created_at?: string;
          id?: string;
          language: string;
          listing_ids?: string[];
          lost_reason?: string | null;
          matched_at?: string | null;
          move_in: string;
          name: string;
          nationality: string;
          note?: string;
          shortlist_token?: string;
          status?: string;
          stay_months: number;
          university_id: string;
        };
        Update: {
          admin_notes?: string;
          budget_deposit?: number;
          budget_monthly?: number;
          contact?: string;
          contact_method?: string;
          created_at?: string;
          id?: string;
          language?: string;
          listing_ids?: string[];
          lost_reason?: string | null;
          matched_at?: string | null;
          move_in?: string;
          name?: string;
          nationality?: string;
          note?: string;
          shortlist_token?: string;
          status?: string;
          stay_months?: number;
          university_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "leads_university_id_fkey";
            columns: ["university_id"];
            isOneToOne: false;
            referencedRelation: "universities";
            referencedColumns: ["id"];
          },
        ];
      };
      lease_requests: {
        Row: {
          created_at: string;
          decided_at: string | null;
          decline_reason: string | null;
          end_date: string;
          id: string;
          landlord_id: string;
          lease_id: string | null;
          listing_id: string;
          message: string | null;
          months: number;
          move_in: string;
          program_end_date: string;
          status: string;
          takeover_id: string | null;
          tenant_id: string;
          term_type: Database["public"]["Enums"]["academic_term"];
          hand_over_lease: string | null;
        };
        ComputedFields: "hand_over_lease";
        Insert: {
          created_at?: string;
          decided_at?: string | null;
          decline_reason?: string | null;
          end_date: string;
          id?: string;
          landlord_id: string;
          lease_id?: string | null;
          listing_id: string;
          message?: string | null;
          months: number;
          move_in: string;
          program_end_date: string;
          status?: string;
          takeover_id?: string | null;
          tenant_id: string;
          term_type: Database["public"]["Enums"]["academic_term"];
        };
        Update: {
          created_at?: string;
          decided_at?: string | null;
          decline_reason?: string | null;
          end_date?: string;
          id?: string;
          landlord_id?: string;
          lease_id?: string | null;
          listing_id?: string;
          message?: string | null;
          months?: number;
          move_in?: string;
          program_end_date?: string;
          status?: string;
          takeover_id?: string | null;
          tenant_id?: string;
          term_type?: Database["public"]["Enums"]["academic_term"];
        };
        Relationships: [
          {
            foreignKeyName: "lease_requests_landlord_id_fkey";
            columns: ["landlord_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lease_requests_lease_id_fkey";
            columns: ["lease_id"];
            isOneToOne: true;
            referencedRelation: "leases";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lease_requests_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lease_requests_takeover_id_fkey";
            columns: ["takeover_id"];
            isOneToOne: false;
            referencedRelation: "lease_takeovers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lease_requests_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      lease_takeovers: {
        Row: {
          created_at: string;
          end_date: string;
          handover: string;
          id: string;
          landlord_id: string;
          lease_id: string;
          listing_id: string;
          months: number;
          note: string;
          photo_paths: string[];
          status: string;
          tenant_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          end_date: string;
          handover: string;
          id?: string;
          landlord_id: string;
          lease_id: string;
          listing_id: string;
          months: number;
          note?: string;
          photo_paths?: string[];
          status?: string;
          tenant_id: string;
        };
        Update: {
          created_at?: string;
          end_date?: string;
          handover?: string;
          id?: string;
          landlord_id?: string;
          lease_id?: string;
          listing_id?: string;
          months?: number;
          note?: string;
          photo_paths?: string[];
          status?: string;
          tenant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lease_takeovers_landlord_id_fkey";
            columns: ["landlord_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lease_takeovers_lease_id_fkey";
            columns: ["lease_id"];
            isOneToOne: false;
            referencedRelation: "leases";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lease_takeovers_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lease_takeovers_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      leases: {
        Row: {
          created_at: string;
          deposit: number;
          end_date: string;
          id: string;
          landlord_id: string;
          listing_id: string;
          maintenance_fee: number;
          monthly_rent: number;
          program_end_date: string | null;
          rent_due_day: number;
          start_date: string;
          status: Database["public"]["Enums"]["lease_status"];
          tenant_id: string;
          term_type: Database["public"]["Enums"]["academic_term"] | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          deposit: number;
          end_date: string;
          id?: string;
          landlord_id: string;
          listing_id: string;
          maintenance_fee?: number;
          monthly_rent: number;
          program_end_date?: string | null;
          rent_due_day: number;
          start_date: string;
          status?: Database["public"]["Enums"]["lease_status"];
          tenant_id: string;
          term_type?: Database["public"]["Enums"]["academic_term"] | null;
        };
        Update: {
          created_at?: string;
          deposit?: number;
          end_date?: string;
          id?: string;
          landlord_id?: string;
          listing_id?: string;
          maintenance_fee?: number;
          monthly_rent?: number;
          program_end_date?: string | null;
          rent_due_day?: number;
          start_date?: string;
          status?: Database["public"]["Enums"]["lease_status"];
          tenant_id?: string;
          term_type?: Database["public"]["Enums"]["academic_term"] | null;
        };
        Relationships: [
          {
            foreignKeyName: "leases_landlord_id_fkey";
            columns: ["landlord_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "leases_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "leases_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      listing_photos: {
        Row: {
          caption: string | null;
          created_at: string;
          id: string;
          listing_id: string;
          position: number;
          storage_path: string;
        };
        ComputedFields: never;
        Insert: {
          caption?: string | null;
          created_at?: string;
          id?: string;
          listing_id: string;
          position?: number;
          storage_path: string;
        };
        Update: {
          caption?: string | null;
          created_at?: string;
          id?: string;
          listing_id?: string;
          position?: number;
          storage_path?: string;
        };
        Relationships: [
          {
            foreignKeyName: "listing_photos_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
        ];
      };
      listings: {
        Row: {
          accepts_foreign_students: boolean;
          accepts_semester_lease: boolean;
          address_ko: string;
          area_label: string;
          available_from: string;
          created_at: string;
          deposit: number;
          deposit_negotiable: boolean;
          description: string;
          district: string;
          flags: string[];
          floor: number;
          furnished: boolean;
          id: string;
          is_semi_basement: boolean | null;
          landlord_languages: Database["public"]["Enums"]["language_code"][];
          lat: number;
          lng: number;
          maintenance_fee: number;
          maintenance_includes: string[];
          max_lease_months: number | null;
          min_lease_months: number;
          monthly_rent: number;
          options: string[];
          owner_id: string;
          pets_allowed: boolean;
          room_type: Database["public"]["Enums"]["room_type"];
          size_m2: number;
          smoking_allowed: boolean;
          status: Database["public"]["Enums"]["listing_status"];
          suspended: boolean;
          title: string;
          total_floors: number;
          updated_at: string;
          video_url: string | null;
        };
        ComputedFields: never;
        Insert: {
          accepts_foreign_students?: boolean;
          accepts_semester_lease?: boolean;
          address_ko: string;
          area_label: string;
          available_from: string;
          created_at?: string;
          deposit: number;
          deposit_negotiable?: boolean;
          description: string;
          district: string;
          flags?: string[];
          floor: number;
          furnished?: boolean;
          id?: string;
          is_semi_basement?: never;
          landlord_languages?: Database["public"]["Enums"]["language_code"][];
          lat: number;
          lng: number;
          maintenance_fee?: number;
          maintenance_includes?: string[];
          max_lease_months?: number | null;
          min_lease_months?: number;
          monthly_rent: number;
          options?: string[];
          owner_id: string;
          pets_allowed?: boolean;
          room_type: Database["public"]["Enums"]["room_type"];
          size_m2: number;
          smoking_allowed?: boolean;
          status?: Database["public"]["Enums"]["listing_status"];
          suspended?: boolean;
          title: string;
          total_floors: number;
          updated_at?: string;
          video_url?: string | null;
        };
        Update: {
          accepts_foreign_students?: boolean;
          accepts_semester_lease?: boolean;
          address_ko?: string;
          area_label?: string;
          available_from?: string;
          created_at?: string;
          deposit?: number;
          deposit_negotiable?: boolean;
          description?: string;
          district?: string;
          flags?: string[];
          floor?: number;
          furnished?: boolean;
          id?: string;
          is_semi_basement?: never;
          landlord_languages?: Database["public"]["Enums"]["language_code"][];
          lat?: number;
          lng?: number;
          maintenance_fee?: number;
          maintenance_includes?: string[];
          max_lease_months?: number | null;
          min_lease_months?: number;
          monthly_rent?: number;
          options?: string[];
          owner_id?: string;
          pets_allowed?: boolean;
          room_type?: Database["public"]["Enums"]["room_type"];
          size_m2?: number;
          smoking_allowed?: boolean;
          status?: Database["public"]["Enums"]["listing_status"];
          suspended?: boolean;
          title?: string;
          total_floors?: number;
          updated_at?: string;
          video_url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "listings_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      message_translations: {
        Row: {
          created_at: string;
          message_id: string;
          provider: Database["public"]["Enums"]["translation_provider"];
          target_language: Database["public"]["Enums"]["language_code"];
          translated_text: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          message_id: string;
          provider: Database["public"]["Enums"]["translation_provider"];
          target_language: Database["public"]["Enums"]["language_code"];
          translated_text: string;
        };
        Update: {
          created_at?: string;
          message_id?: string;
          provider?: Database["public"]["Enums"]["translation_provider"];
          target_language?: Database["public"]["Enums"]["language_code"];
          translated_text?: string;
        };
        Relationships: [
          {
            foreignKeyName: "message_translations_message_id_fkey";
            columns: ["message_id"];
            isOneToOne: false;
            referencedRelation: "messages";
            referencedColumns: ["id"];
          },
        ];
      };
      messages: {
        Row: {
          conversation_id: string;
          created_at: string;
          id: string;
          original_language: Database["public"]["Enums"]["language_code"];
          original_text: string;
          sender_id: string;
          template_id: Database["public"]["Enums"]["quick_reply_template"] | null;
        };
        ComputedFields: never;
        Insert: {
          conversation_id: string;
          created_at?: string;
          id?: string;
          original_language: Database["public"]["Enums"]["language_code"];
          original_text: string;
          sender_id: string;
          template_id?: Database["public"]["Enums"]["quick_reply_template"] | null;
        };
        Update: {
          conversation_id?: string;
          created_at?: string;
          id?: string;
          original_language?: Database["public"]["Enums"]["language_code"];
          original_text?: string;
          sender_id?: string;
          template_id?: Database["public"]["Enums"]["quick_reply_template"] | null;
        };
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      move_out_reports: {
        Row: {
          items: NonNullable<Json>;
          landlord_confirmed_at: string | null;
          lease_id: string;
          photo_paths: string[];
          proposed_deduction: number;
          tenant_confirmed_at: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          items?: NonNullable<Json>;
          landlord_confirmed_at?: string | null;
          lease_id: string;
          photo_paths?: string[];
          proposed_deduction?: number;
          tenant_confirmed_at?: string | null;
          updated_at?: string;
        };
        Update: {
          items?: NonNullable<Json>;
          landlord_confirmed_at?: string | null;
          lease_id?: string;
          photo_paths?: string[];
          proposed_deduction?: number;
          tenant_confirmed_at?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "move_out_reports_lease_id_fkey";
            columns: ["lease_id"];
            isOneToOne: true;
            referencedRelation: "leases";
            referencedColumns: ["id"];
          },
        ];
      };
      moving_requests: {
        Row: {
          contact_language: Database["public"]["Enums"]["language_code"];
          created_at: string;
          distance: string;
          estimate_max: number;
          estimate_min: number;
          floors_without_elevator: number;
          from_address: string;
          home_size: string;
          id: string;
          lease_id: string | null;
          move_date: string;
          note: string | null;
          service: string;
          status: string;
          storage_days: number | null;
          tenant_id: string;
          to_address: string;
        };
        ComputedFields: never;
        Insert: {
          contact_language: Database["public"]["Enums"]["language_code"];
          created_at?: string;
          distance: string;
          estimate_max: number;
          estimate_min: number;
          floors_without_elevator?: number;
          from_address: string;
          home_size: string;
          id?: string;
          lease_id?: string | null;
          move_date: string;
          note?: string | null;
          service: string;
          status?: string;
          storage_days?: number | null;
          tenant_id: string;
          to_address: string;
        };
        Update: {
          contact_language?: Database["public"]["Enums"]["language_code"];
          created_at?: string;
          distance?: string;
          estimate_max?: number;
          estimate_min?: number;
          floors_without_elevator?: number;
          from_address?: string;
          home_size?: string;
          id?: string;
          lease_id?: string | null;
          move_date?: string;
          note?: string | null;
          service?: string;
          status?: string;
          storage_days?: number | null;
          tenant_id?: string;
          to_address?: string;
        };
        Relationships: [
          {
            foreignKeyName: "moving_requests_lease_id_fkey";
            columns: ["lease_id"];
            isOneToOne: false;
            referencedRelation: "leases";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "moving_requests_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      payments: {
        Row: {
          amount: number;
          created_at: string;
          due_date: string;
          id: string;
          lease_id: string;
          paid_at: string | null;
          period_month: string;
          provider_ref: string | null;
          receipt_no: string | null;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          created_at?: string;
          due_date: string;
          id?: string;
          lease_id: string;
          paid_at?: string | null;
          period_month: string;
          provider_ref?: string | null;
          receipt_no?: string | null;
        };
        Update: {
          amount?: number;
          created_at?: string;
          due_date?: string;
          id?: string;
          lease_id?: string;
          paid_at?: string | null;
          period_month?: string;
          provider_ref?: string | null;
          receipt_no?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "payments_lease_id_fkey";
            columns: ["lease_id"];
            isOneToOne: false;
            referencedRelation: "leases";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_color: string;
          created_at: string;
          display_name: string;
          id: string;
          identity_verified: boolean;
          phone_verified: boolean;
          preferred_language: Database["public"]["Enums"]["language_code"];
          role: Database["public"]["Enums"]["user_role"];
          speaks: Database["public"]["Enums"]["language_code"][];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_color?: string;
          created_at?: string;
          display_name: string;
          id: string;
          identity_verified?: boolean;
          phone_verified?: boolean;
          preferred_language?: Database["public"]["Enums"]["language_code"];
          role?: Database["public"]["Enums"]["user_role"];
          speaks?: Database["public"]["Enums"]["language_code"][];
          updated_at?: string;
        };
        Update: {
          avatar_color?: string;
          created_at?: string;
          display_name?: string;
          id?: string;
          identity_verified?: boolean;
          phone_verified?: boolean;
          preferred_language?: Database["public"]["Enums"]["language_code"];
          role?: Database["public"]["Enums"]["user_role"];
          speaks?: Database["public"]["Enums"]["language_code"][];
          updated_at?: string;
        };
        Relationships: [];
      };
      student_profiles: {
        Row: {
          arrival_date: string | null;
          budget_deposit: number;
          budget_monthly: number;
          degree: string;
          nationality: string;
          program_end: string;
          program_start: string;
          still_abroad: boolean;
          university_id: string;
          updated_at: string;
          user_id: string;
          visa_expiry: string | null;
          visa_type: string;
        };
        ComputedFields: never;
        Insert: {
          arrival_date?: string | null;
          budget_deposit: number;
          budget_monthly: number;
          degree: string;
          nationality: string;
          program_end: string;
          program_start: string;
          still_abroad: boolean;
          university_id: string;
          updated_at?: string;
          user_id: string;
          visa_expiry?: string | null;
          visa_type: string;
        };
        Update: {
          arrival_date?: string | null;
          budget_deposit?: number;
          budget_monthly?: number;
          degree?: string;
          nationality?: string;
          program_end?: string;
          program_start?: string;
          still_abroad?: boolean;
          university_id?: string;
          updated_at?: string;
          user_id?: string;
          visa_expiry?: string | null;
          visa_type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "student_profiles_university_id_fkey";
            columns: ["university_id"];
            isOneToOne: false;
            referencedRelation: "universities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "student_profiles_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      universities: {
        Row: {
          aliases: string[];
          city: string;
          cluster: string;
          email_domains: string[];
          id: string;
          is_partner: boolean;
          lat: number;
          lng: number;
          name_en: string;
          name_ko: string;
        };
        ComputedFields: never;
        Insert: {
          aliases: string[];
          city: string;
          cluster: string;
          email_domains: string[];
          id: string;
          is_partner?: boolean;
          lat: number;
          lng: number;
          name_en: string;
          name_ko: string;
        };
        Update: {
          aliases?: string[];
          city?: string;
          cluster?: string;
          email_domains?: string[];
          id?: string;
          is_partner?: boolean;
          lat?: number;
          lng?: number;
          name_en?: string;
          name_ko?: string;
        };
        Relationships: [];
      };
      viewing_checklists: {
        Row: {
          heating_type: Database["public"]["Enums"]["heating_type"];
          internet: Database["public"]["Enums"]["internet_type"];
          listing_id: string;
          mold_humidity: Database["public"]["Enums"]["mold_level"];
          nearest_bus_stop_minutes: number;
          nearest_station: string;
          noise_level: Database["public"]["Enums"]["level3"];
          notes: string | null;
          security: NonNullable<Json>;
          sunlight_direction: Database["public"]["Enums"]["direction"];
          updated_at: string;
          walk_minutes_to_station: number;
          water_pressure: Database["public"]["Enums"]["level3"];
        };
        ComputedFields: never;
        Insert: {
          heating_type: Database["public"]["Enums"]["heating_type"];
          internet: Database["public"]["Enums"]["internet_type"];
          listing_id: string;
          mold_humidity: Database["public"]["Enums"]["mold_level"];
          nearest_bus_stop_minutes: number;
          nearest_station: string;
          noise_level: Database["public"]["Enums"]["level3"];
          notes?: string | null;
          security?: NonNullable<Json>;
          sunlight_direction: Database["public"]["Enums"]["direction"];
          updated_at?: string;
          walk_minutes_to_station: number;
          water_pressure: Database["public"]["Enums"]["level3"];
        };
        Update: {
          heating_type?: Database["public"]["Enums"]["heating_type"];
          internet?: Database["public"]["Enums"]["internet_type"];
          listing_id?: string;
          mold_humidity?: Database["public"]["Enums"]["mold_level"];
          nearest_bus_stop_minutes?: number;
          nearest_station?: string;
          noise_level?: Database["public"]["Enums"]["level3"];
          notes?: string | null;
          security?: NonNullable<Json>;
          sunlight_direction?: Database["public"]["Enums"]["direction"];
          updated_at?: string;
          walk_minutes_to_station?: number;
          water_pressure?: Database["public"]["Enums"]["level3"];
        };
        Relationships: [
          {
            foreignKeyName: "viewing_checklists_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: true;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
        ];
      };
      viewing_requests: {
        Row: {
          accepted_slot: string | null;
          created_at: string;
          id: string;
          landlord_id: string;
          listing_id: string;
          mode: Database["public"]["Enums"]["viewing_mode"];
          note: string | null;
          slots: string[];
          status: Database["public"]["Enums"]["viewing_status"];
          tenant_id: string;
        };
        ComputedFields: never;
        Insert: {
          accepted_slot?: string | null;
          created_at?: string;
          id?: string;
          landlord_id: string;
          listing_id: string;
          mode: Database["public"]["Enums"]["viewing_mode"];
          note?: string | null;
          slots: string[];
          status?: Database["public"]["Enums"]["viewing_status"];
          tenant_id: string;
        };
        Update: {
          accepted_slot?: string | null;
          created_at?: string;
          id?: string;
          landlord_id?: string;
          listing_id?: string;
          mode?: Database["public"]["Enums"]["viewing_mode"];
          note?: string | null;
          slots?: string[];
          status?: Database["public"]["Enums"]["viewing_status"];
          tenant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "viewing_requests_landlord_id_fkey";
            columns: ["landlord_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "viewing_requests_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "viewing_requests_tenant_id_fkey";
            columns: ["tenant_id"];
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
      admin_delete_lead: { Args: { lead: string }; Returns: boolean };
      admin_leads: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_snapshot: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_suspend_listing: { Args: { hide: boolean; home: string }; Returns: boolean };
      admin_update_lead: {
        Args: { from_status?: string; homes?: string[]; lead: string; notes?: string; reason?: string; to_status?: string };
        Returns: boolean;
      };
      admin_verify_landlord: { Args: { account: string; verified: boolean }; Returns: boolean };
      applicant_summaries: {
        Args: Record<PropertyKey, never>;
        Returns: {
          degree: string;
          university_id: string;
          user_id: string;
          verified: boolean;
        }[];
      };
      cancel_takeover: { Args: { takeover: string }; Returns: boolean };
      claim_takeover: {
        Args: { details: string; takeover: string };
        Returns: {
          created_at: string;
          decided_at: string | null;
          decline_reason: string | null;
          end_date: string;
          id: string;
          landlord_id: string;
          lease_id: string | null;
          listing_id: string;
          message: string | null;
          months: number;
          move_in: string;
          program_end_date: string;
          status: string;
          takeover_id: string | null;
          tenant_id: string;
          term_type: Database["public"]["Enums"]["academic_term"];
        };
        SetofOptions: {
          from: "*";
          to: "lease_requests";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      decide_request: {
        Args: { decision: string; reason: string; request: string };
        Returns: {
          created_at: string;
          decided_at: string | null;
          decline_reason: string | null;
          end_date: string;
          id: string;
          landlord_id: string;
          lease_id: string | null;
          listing_id: string;
          message: string | null;
          months: number;
          move_in: string;
          program_end_date: string;
          status: string;
          takeover_id: string | null;
          tenant_id: string;
          term_type: Database["public"]["Enums"]["academic_term"];
        };
        SetofOptions: {
          from: "*";
          to: "lease_requests";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      hand_over_lease: {
        Args: {
          r: Omit<Database["public"]["Tables"]["lease_requests"]["Row"], Database["public"]["Tables"]["lease_requests"]["ComputedFields"]>;
        };
        Returns: string;
      };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_conversation_party: { Args: { p_conv: string }; Returns: boolean };
      is_landlord: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_lease_party: { Args: { p_lease: string }; Returns: boolean };
      owns_listing: { Args: { p_listing: string }; Returns: boolean };
      post_takeover: {
        Args: { details: string; photos: string[]; rental: string; starts: string };
        Returns: {
          created_at: string;
          end_date: string;
          handover: string;
          id: string;
          landlord_id: string;
          lease_id: string;
          listing_id: string;
          months: number;
          note: string;
          photo_paths: string[];
          status: string;
          tenant_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "lease_takeovers";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      request_home: {
        Args: { duration: number; home: string; note: string; starts: string; term: Database["public"]["Enums"]["academic_term"] };
        Returns: {
          created_at: string;
          decided_at: string | null;
          decline_reason: string | null;
          end_date: string;
          id: string;
          landlord_id: string;
          lease_id: string | null;
          listing_id: string;
          message: string | null;
          months: number;
          move_in: string;
          program_end_date: string;
          status: string;
          takeover_id: string | null;
          tenant_id: string;
          term_type: Database["public"]["Enums"]["academic_term"];
        };
        SetofOptions: {
          from: "*";
          to: "lease_requests";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      reserve_ai_call: { Args: Record<PropertyKey, never>; Returns: boolean };
      shortlist: { Args: { token: string }; Returns: Json };
      submit_lead: { Args: { lead: Json }; Returns: boolean };
      takeovers: { Args: Record<PropertyKey, never>; Returns: Json };
    };
    Enums: {
      academic_term: "semester" | "year" | "until_graduation" | "custom";
      deposit_status: "pending" | "held" | "released_to_landlord" | "refund_requested" | "refunded" | "disputed";
      direction: "N" | "NE" | "E" | "SE" | "S" | "SW" | "W" | "NW";
      heating_type: "floor_gas" | "floor_electric" | "central" | "aircon_heater";
      internet_type: "included_fiber" | "included_basic" | "tenant_contracts";
      language_code: "en" | "ko" | "uz" | "ru" | "zh" | "vi" | "ja" | "mn";
      lease_status: "pending_signature" | "active" | "ended";
      level3: "low" | "medium" | "high";
      listing_status: "draft" | "published" | "archived";
      mold_level: "none" | "minor" | "visible";
      quick_reply_template: "repair_request" | "rent_date" | "move_out_notice" | "viewing_confirm";
      room_type: "one_room" | "two_room" | "officetel" | "share_house" | "hasuk";
      translation_provider: "claude" | "template" | "demo";
      user_role: "tenant" | "landlord" | "admin";
      viewing_mode: "in_person" | "video";
      viewing_status: "pending" | "accepted" | "declined" | "cancelled";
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
    keyof (DefaultSchema["Tables"] & DefaultSchema["Views"]) | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      academic_term: ["semester", "year", "until_graduation", "custom"],
      deposit_status: ["pending", "held", "released_to_landlord", "refund_requested", "refunded", "disputed"],
      direction: ["N", "NE", "E", "SE", "S", "SW", "W", "NW"],
      heating_type: ["floor_gas", "floor_electric", "central", "aircon_heater"],
      internet_type: ["included_fiber", "included_basic", "tenant_contracts"],
      language_code: ["en", "ko", "uz", "ru", "zh", "vi", "ja", "mn"],
      lease_status: ["pending_signature", "active", "ended"],
      level3: ["low", "medium", "high"],
      listing_status: ["draft", "published", "archived"],
      mold_level: ["none", "minor", "visible"],
      quick_reply_template: ["repair_request", "rent_date", "move_out_notice", "viewing_confirm"],
      room_type: ["one_room", "two_room", "officetel", "share_house", "hasuk"],
      translation_provider: ["claude", "template", "demo"],
      user_role: ["tenant", "landlord", "admin"],
      viewing_mode: ["in_person", "video"],
      viewing_status: ["pending", "accepted", "declined", "cancelled"],
    },
  },
} as const;
