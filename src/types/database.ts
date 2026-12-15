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
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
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
      cities: {
        Row: {
          id: string;
          lat: number;
          lng: number;
          name: string;
          region: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          id: string;
          lat: number;
          lng: number;
          name: string;
          region: string;
          sort_order?: number;
        };
        Update: {
          id?: string;
          lat?: number;
          lng?: number;
          name?: string;
          region?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      conversations: {
        Row: {
          created_at: string;
          id: string;
          last_message_at: string | null;
          last_message_preview: string | null;
          last_sender_id: string | null;
          listing_id: string;
          publisher_id: string;
          publisher_last_read_at: string | null;
          seeker_id: string;
          seeker_last_read_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          last_message_at?: string | null;
          last_message_preview?: string | null;
          last_sender_id?: string | null;
          listing_id: string;
          publisher_id: string;
          publisher_last_read_at?: string | null;
          seeker_id: string;
          seeker_last_read_at?: string | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          last_message_at?: string | null;
          last_message_preview?: string | null;
          last_sender_id?: string | null;
          listing_id?: string;
          publisher_id?: string;
          publisher_last_read_at?: string | null;
          seeker_id?: string;
          seeker_last_read_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'conversations_listing_id_fkey';
            columns: ['listing_id'];
            isOneToOne: false;
            referencedRelation: 'listings';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'conversations_publisher_id_fkey';
            columns: ['publisher_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'conversations_seeker_id_fkey';
            columns: ['seeker_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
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
          user_id?: string;
        };
        Update: {
          created_at?: string;
          listing_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'favorites_listing_id_fkey';
            columns: ['listing_id'];
            isOneToOne: false;
            referencedRelation: 'listings';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'favorites_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      hotel_claims: {
        Row: {
          claimant_id: string;
          created_at: string;
          document_paths: string[];
          id: string;
          listing_id: string;
          note: string | null;
          review_note: string | null;
          reviewed_at: string | null;
          reviewer_id: string | null;
          status: Database['public']['Enums']['request_status'];
        };
        ComputedFields: never;
        Insert: {
          claimant_id?: string;
          created_at?: string;
          document_paths?: string[];
          id?: string;
          listing_id: string;
          note?: string | null;
          review_note?: string | null;
          reviewed_at?: string | null;
          reviewer_id?: string | null;
          status?: Database['public']['Enums']['request_status'];
        };
        Update: {
          claimant_id?: string;
          created_at?: string;
          document_paths?: string[];
          id?: string;
          listing_id?: string;
          note?: string | null;
          review_note?: string | null;
          reviewed_at?: string | null;
          reviewer_id?: string | null;
          status?: Database['public']['Enums']['request_status'];
        };
        Relationships: [
          {
            foreignKeyName: 'hotel_claims_claimant_id_fkey';
            columns: ['claimant_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'hotel_claims_listing_id_fkey';
            columns: ['listing_id'];
            isOneToOne: false;
            referencedRelation: 'listings';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'hotel_claims_reviewer_id_fkey';
            columns: ['reviewer_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      listing_photos: {
        Row: {
          created_at: string;
          id: string;
          listing_id: string;
          path: string;
          position: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          listing_id: string;
          path: string;
          position?: number;
        };
        Update: {
          created_at?: string;
          id?: string;
          listing_id?: string;
          path?: string;
          position?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'listing_photos_listing_id_fkey';
            columns: ['listing_id'];
            isOneToOne: false;
            referencedRelation: 'listings';
            referencedColumns: ['id'];
          },
        ];
      };
      listings: {
        Row: {
          address_hint: string | null;
          advance_months: number | null;
          amenities: string[];
          available_from: string | null;
          bathrooms: number;
          bedrooms: number;
          city_id: string;
          contact_phone: string | null;
          contact_whatsapp: string | null;
          created_at: string;
          deposit_amount: number | null;
          description: string;
          furnished: boolean;
          id: string;
          is_curated: boolean;
          location: unknown;
          neighbourhood_id: number | null;
          owner_id: string;
          price_month: number | null;
          price_night: number | null;
          property_type: Database['public']['Enums']['property_type'];
          published_at: string | null;
          status: Database['public']['Enums']['listing_status'];
          stay_types: Database['public']['Enums']['stay_type'][];
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          address_hint?: string | null;
          advance_months?: number | null;
          amenities?: string[];
          available_from?: string | null;
          bathrooms?: number;
          bedrooms?: number;
          city_id: string;
          contact_phone?: string | null;
          contact_whatsapp?: string | null;
          created_at?: string;
          deposit_amount?: number | null;
          description?: string;
          furnished?: boolean;
          id?: string;
          is_curated?: boolean;
          location: unknown;
          neighbourhood_id?: number | null;
          owner_id?: string;
          price_month?: number | null;
          price_night?: number | null;
          property_type: Database['public']['Enums']['property_type'];
          published_at?: string | null;
          status?: Database['public']['Enums']['listing_status'];
          stay_types: Database['public']['Enums']['stay_type'][];
          title: string;
          updated_at?: string;
        };
        Update: {
          address_hint?: string | null;
          advance_months?: number | null;
          amenities?: string[];
          available_from?: string | null;
          bathrooms?: number;
          bedrooms?: number;
          city_id?: string;
          contact_phone?: string | null;
          contact_whatsapp?: string | null;
          created_at?: string;
          deposit_amount?: number | null;
          description?: string;
          furnished?: boolean;
          id?: string;
          is_curated?: boolean;
          location?: unknown;
          neighbourhood_id?: number | null;
          owner_id?: string;
          price_month?: number | null;
          price_night?: number | null;
          property_type?: Database['public']['Enums']['property_type'];
          published_at?: string | null;
          status?: Database['public']['Enums']['listing_status'];
          stay_types?: Database['public']['Enums']['stay_type'][];
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'listings_city_id_fkey';
            columns: ['city_id'];
            isOneToOne: false;
            referencedRelation: 'cities';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'listings_neighbourhood_id_fkey';
            columns: ['neighbourhood_id'];
            isOneToOne: false;
            referencedRelation: 'neighbourhoods';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'listings_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      messages: {
        Row: {
          body: string;
          conversation_id: string;
          created_at: string;
          id: number;
          sender_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          conversation_id: string;
          created_at?: string;
          id?: never;
          sender_id?: string;
        };
        Update: {
          body?: string;
          conversation_id?: string;
          created_at?: string;
          id?: never;
          sender_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'messages_conversation_id_fkey';
            columns: ['conversation_id'];
            isOneToOne: false;
            referencedRelation: 'conversations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'messages_sender_id_fkey';
            columns: ['sender_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      neighbourhoods: {
        Row: {
          city_id: string;
          id: number;
          lat: number | null;
          lng: number | null;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          city_id: string;
          id?: never;
          lat?: number | null;
          lng?: number | null;
          name: string;
        };
        Update: {
          city_id?: string;
          id?: never;
          lat?: number | null;
          lng?: number | null;
          name?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'neighbourhoods_city_id_fkey';
            columns: ['city_id'];
            isOneToOne: false;
            referencedRelation: 'cities';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          account_type: Database['public']['Enums']['account_type'];
          avatar_path: string | null;
          business_name: string | null;
          created_at: string;
          full_name: string;
          id: string;
          is_admin: boolean;
          locale: string;
          onboarded: boolean;
          phone: string | null;
          push_token: string | null;
          updated_at: string;
          verification_status: Database['public']['Enums']['verification_status'];
          whatsapp: string | null;
        };
        ComputedFields: never;
        Insert: {
          account_type?: Database['public']['Enums']['account_type'];
          avatar_path?: string | null;
          business_name?: string | null;
          created_at?: string;
          full_name?: string;
          id: string;
          is_admin?: boolean;
          locale?: string;
          onboarded?: boolean;
          phone?: string | null;
          push_token?: string | null;
          updated_at?: string;
          verification_status?: Database['public']['Enums']['verification_status'];
          whatsapp?: string | null;
        };
        Update: {
          account_type?: Database['public']['Enums']['account_type'];
          avatar_path?: string | null;
          business_name?: string | null;
          created_at?: string;
          full_name?: string;
          id?: string;
          is_admin?: boolean;
          locale?: string;
          onboarded?: boolean;
          phone?: string | null;
          push_token?: string | null;
          updated_at?: string;
          verification_status?: Database['public']['Enums']['verification_status'];
          whatsapp?: string | null;
        };
        Relationships: [];
      };
      reports: {
        Row: {
          created_at: string;
          details: string | null;
          id: string;
          listing_id: string;
          reason: Database['public']['Enums']['report_reason'];
          reporter_id: string;
          resolved_at: string | null;
          resolved_by: string | null;
          status: Database['public']['Enums']['report_status'];
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          details?: string | null;
          id?: string;
          listing_id: string;
          reason: Database['public']['Enums']['report_reason'];
          reporter_id?: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: Database['public']['Enums']['report_status'];
        };
        Update: {
          created_at?: string;
          details?: string | null;
          id?: string;
          listing_id?: string;
          reason?: Database['public']['Enums']['report_reason'];
          reporter_id?: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: Database['public']['Enums']['report_status'];
        };
        Relationships: [
          {
            foreignKeyName: 'reports_listing_id_fkey';
            columns: ['listing_id'];
            isOneToOne: false;
            referencedRelation: 'listings';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reports_reporter_id_fkey';
            columns: ['reporter_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reports_resolved_by_fkey';
            columns: ['resolved_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      verification_requests: {
        Row: {
          account_type: Database['public']['Enums']['account_type'];
          business_name: string | null;
          created_at: string;
          document_paths: string[];
          id: string;
          note: string | null;
          review_note: string | null;
          reviewed_at: string | null;
          reviewer_id: string | null;
          status: Database['public']['Enums']['request_status'];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          account_type: Database['public']['Enums']['account_type'];
          business_name?: string | null;
          created_at?: string;
          document_paths: string[];
          id?: string;
          note?: string | null;
          review_note?: string | null;
          reviewed_at?: string | null;
          reviewer_id?: string | null;
          status?: Database['public']['Enums']['request_status'];
          user_id?: string;
        };
        Update: {
          account_type?: Database['public']['Enums']['account_type'];
          business_name?: string | null;
          created_at?: string;
          document_paths?: string[];
          id?: string;
          note?: string | null;
          review_note?: string | null;
          reviewed_at?: string | null;
          reviewer_id?: string | null;
          status?: Database['public']['Enums']['request_status'];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'verification_requests_reviewer_id_fkey';
            columns: ['reviewer_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'verification_requests_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      get_listing_contact: {
        Args: { p_listing_id: string };
        Returns: {
          phone: string;
          whatsapp: string;
        }[];
      };
      get_listing_detail: { Args: { p_id: string }; Returns: Json };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_conversation_member: { Args: { p_conversation_id: string }; Returns: boolean };
      is_end_user: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_publisher: { Args: Record<PropertyKey, never>; Returns: boolean };
      mark_conversation_read: { Args: { p_conversation_id: string }; Returns: undefined };
      my_conversations: {
        Args: { p_conversation_id?: string };
        Returns: {
          cover_path: string;
          created_at: string;
          i_am_publisher: boolean;
          id: string;
          last_message_at: string;
          last_message_preview: string;
          listing_id: string;
          listing_title: string;
          other_business_name: string;
          other_id: string;
          other_name: string;
          other_verified: boolean;
          property_type: Database['public']['Enums']['property_type'];
          unread: boolean;
        }[];
      };
      nearest_place: {
        Args: { p_lat: number; p_lng: number };
        Returns: {
          city_id: string;
          city_name: string;
          neighbourhood_id: number;
          neighbourhood_name: string;
        }[];
      };
      resolve_report: {
        Args: {
          p_archive_listing?: boolean;
          p_report_id: string;
          p_status: Database['public']['Enums']['report_status'];
        };
        Returns: undefined;
      };
      review_claim: { Args: { p_approve: boolean; p_claim_id: string; p_note?: string }; Returns: undefined };
      review_verification: {
        Args: { p_approve: boolean; p_note?: string; p_request_id: string };
        Returns: undefined;
      };
      search_listings: {
        Args: {
          p_bedrooms_min?: number;
          p_city_id?: string;
          p_furnished?: boolean;
          p_ids?: string[];
          p_lat?: number;
          p_limit?: number;
          p_lng?: number;
          p_max_lat?: number;
          p_max_lng?: number;
          p_min_lat?: number;
          p_min_lng?: number;
          p_neighbourhood_id?: number;
          p_offset?: number;
          p_price_max?: number;
          p_price_min?: number;
          p_price_unit?: string;
          p_property_types?: Database['public']['Enums']['property_type'][];
          p_query?: string;
          p_radius_m?: number;
          p_sort?: string;
          p_stay_type?: Database['public']['Enums']['stay_type'];
          p_verified_only?: boolean;
        };
        Returns: {
          bathrooms: number;
          bedrooms: number;
          city_id: string;
          city_name: string;
          cover_path: string;
          distance_m: number;
          furnished: boolean;
          id: string;
          is_curated: boolean;
          lat: number;
          lng: number;
          neighbourhood_name: string;
          price_month: number;
          price_night: number;
          property_type: Database['public']['Enums']['property_type'];
          published_at: string;
          publisher_verified: boolean;
          stay_types: Database['public']['Enums']['stay_type'][];
          title: string;
        }[];
      };
      search_places: {
        Args: { p_limit?: number; p_query: string };
        Returns: {
          city_id: string;
          city_name: string;
          kind: string;
          lat: number;
          lng: number;
          name: string;
          neighbourhood_id: number;
        }[];
      };
      start_conversation: { Args: { p_listing_id: string }; Returns: string };
    };
    Enums: {
      account_type: 'seeker' | 'owner' | 'agency' | 'manager' | 'hotel';
      listing_status: 'draft' | 'published' | 'archived';
      property_type: 'room' | 'studio' | 'apartment' | 'house' | 'villa' | 'hotel' | 'guesthouse';
      report_reason: 'scam' | 'wrong_info' | 'unavailable' | 'offensive' | 'duplicate' | 'other';
      report_status: 'open' | 'resolved' | 'dismissed';
      request_status: 'pending' | 'approved' | 'rejected';
      stay_type: 'short' | 'mid' | 'long';
      verification_status: 'none' | 'pending' | 'verified' | 'rejected';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    keyof (DefaultSchema['Tables'] & DefaultSchema['Views']) | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      account_type: ['seeker', 'owner', 'agency', 'manager', 'hotel'],
      listing_status: ['draft', 'published', 'archived'],
      property_type: ['room', 'studio', 'apartment', 'house', 'villa', 'hotel', 'guesthouse'],
      report_reason: ['scam', 'wrong_info', 'unavailable', 'offensive', 'duplicate', 'other'],
      report_status: ['open', 'resolved', 'dismissed'],
      request_status: ['pending', 'approved', 'rejected'],
      stay_type: ['short', 'mid', 'long'],
      verification_status: ['none', 'pending', 'verified', 'rejected'],
    },
  },
} as const;
