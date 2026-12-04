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
      admin_notification_reads: {
        Row: {
          lead_id: string
          read_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          lead_id: string
          read_at?: string
          user_id: string
        }
        Update: {
          lead_id?: string
          read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_notification_reads_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "seller_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_messages: {
        Row: {
          alert_last_error: string | null
          alert_sent_at: string | null
          consent_at: string | null
          consent_ip: string | null
          consent_page_url: string | null
          consent_user_agent: string | null
          consent_version: string | null
          created_at: string
          email: string
          id: string
          is_test: boolean
          message: string
          name: string
          phone: string | null
          sms_consent_at: string | null
          sms_consent_ip: string | null
          sms_consent_page_url: string | null
          sms_consent_text: string | null
          sms_consent_user_agent: string | null
          sms_opt_in: boolean
          source: string
        }
        ComputedFields: never
        Insert: {
          alert_last_error?: string | null
          alert_sent_at?: string | null
          consent_at?: string | null
          consent_ip?: string | null
          consent_page_url?: string | null
          consent_user_agent?: string | null
          consent_version?: string | null
          created_at?: string
          email: string
          id?: string
          is_test?: boolean
          message: string
          name: string
          phone?: string | null
          sms_consent_at?: string | null
          sms_consent_ip?: string | null
          sms_consent_page_url?: string | null
          sms_consent_text?: string | null
          sms_consent_user_agent?: string | null
          sms_opt_in?: boolean
          source?: string
        }
        Update: {
          alert_last_error?: string | null
          alert_sent_at?: string | null
          consent_at?: string | null
          consent_ip?: string | null
          consent_page_url?: string | null
          consent_user_agent?: string | null
          consent_version?: string | null
          created_at?: string
          email?: string
          id?: string
          is_test?: boolean
          message?: string
          name?: string
          phone?: string | null
          sms_consent_at?: string | null
          sms_consent_ip?: string | null
          sms_consent_page_url?: string | null
          sms_consent_text?: string | null
          sms_consent_user_agent?: string | null
          sms_opt_in?: boolean
          source?: string
        }
        Relationships: []
      }
      crm_goals: {
        Row: {
          contracts_monthly: number
          id: string
          leads_monthly: number
          offers_monthly: number
          purchased_monthly: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          contracts_monthly?: number
          id?: string
          leads_monthly?: number
          offers_monthly?: number
          purchased_monthly?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          contracts_monthly?: number
          id?: string
          leads_monthly?: number
          offers_monthly?: number
          purchased_monthly?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      launch_notifications: {
        Row: {
          created_at: string
          email: string
          id: string
          rescue_slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          rescue_slug?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          rescue_slug?: string
        }
        Relationships: []
      }
      nominations: {
        Row: {
          created_at: string
          email: string
          help_needed: string
          homeowner_name: string
          id: string
          phone: string
          property_address: string
          relationship: string
          sms_consent: boolean
          sms_consent_at: string | null
          story: string
          your_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          help_needed: string
          homeowner_name: string
          id?: string
          phone: string
          property_address: string
          relationship: string
          sms_consent?: boolean
          sms_consent_at?: string | null
          story: string
          your_name: string
        }
        Update: {
          created_at?: string
          email?: string
          help_needed?: string
          homeowner_name?: string
          id?: string
          phone?: string
          property_address?: string
          relationship?: string
          sms_consent?: boolean
          sms_consent_at?: string | null
          story?: string
          your_name?: string
        }
        Relationships: []
      }
      notification_recipients: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          email: string
          id: string
          label: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          email: string
          id?: string
          label?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          email?: string
          id?: string
          label?: string | null
        }
        Relationships: []
      }
      quote_requests: {
        Row: {
          admin_notes: string | null
          ai_error: string | null
          ai_estimate: Json | null
          ai_model: string | null
          ai_status: string
          created_at: string
          description: string | null
          discount: number
          email: string | null
          heavy_material: boolean
          hoarder: boolean
          id: string
          location: string
          long_carry: boolean
          name: string
          outcome: string
          phone: string
          photo_paths: string[]
          price_high: number | null
          price_low: number | null
          pricing_version: string | null
          quote_lines: Json | null
          referrer: string | null
          sms_consent: boolean
          sms_consent_at: string | null
          source_page: string | null
          stairs_flights: number
          status: string
          truck_eighths: number | null
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
          zip: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          ai_error?: string | null
          ai_estimate?: Json | null
          ai_model?: string | null
          ai_status: string
          created_at?: string
          description?: string | null
          discount?: number
          email?: string | null
          heavy_material?: boolean
          hoarder?: boolean
          id?: string
          location: string
          long_carry?: boolean
          name: string
          outcome: string
          phone: string
          photo_paths?: string[]
          price_high?: number | null
          price_low?: number | null
          pricing_version?: string | null
          quote_lines?: Json | null
          referrer?: string | null
          sms_consent?: boolean
          sms_consent_at?: string | null
          source_page?: string | null
          stairs_flights?: number
          status?: string
          truck_eighths?: number | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          zip: string
        }
        Update: {
          admin_notes?: string | null
          ai_error?: string | null
          ai_estimate?: Json | null
          ai_model?: string | null
          ai_status?: string
          created_at?: string
          description?: string | null
          discount?: number
          email?: string | null
          heavy_material?: boolean
          hoarder?: boolean
          id?: string
          location?: string
          long_carry?: boolean
          name?: string
          outcome?: string
          phone?: string
          photo_paths?: string[]
          price_high?: number | null
          price_low?: number | null
          pricing_version?: string | null
          quote_lines?: Json | null
          referrer?: string | null
          sms_consent?: boolean
          sms_consent_at?: string | null
          source_page?: string | null
          stairs_flights?: number
          status?: string
          truck_eighths?: number | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          zip?: string
        }
        Relationships: []
      }
      sell_leads: {
        Row: {
          address: string
          created_at: string
          email: string
          factors: string | null
          first_name: string
          id: string
          last_name: string
          notes: string | null
          phone: string
          sms_consent: boolean
          sms_consent_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          address: string
          created_at?: string
          email: string
          factors?: string | null
          first_name: string
          id?: string
          last_name?: string
          notes?: string | null
          phone: string
          sms_consent?: boolean
          sms_consent_at?: string | null
          status?: string
        }
        Update: {
          address?: string
          created_at?: string
          email?: string
          factors?: string | null
          first_name?: string
          id?: string
          last_name?: string
          notes?: string | null
          phone?: string
          sms_consent?: boolean
          sms_consent_at?: string | null
          status?: string
        }
        Relationships: []
      }
      seller_lead_activities: {
        Row: {
          body: string | null
          created_at: string
          created_by: string | null
          from_stage: string | null
          id: string
          lead_id: string
          meta: NonNullable<Json>
          to_stage: string | null
          type: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          created_by?: string | null
          from_stage?: string | null
          id?: string
          lead_id: string
          meta?: NonNullable<Json>
          to_stage?: string | null
          type: string
        }
        Update: {
          body?: string | null
          created_at?: string
          created_by?: string | null
          from_stage?: string | null
          id?: string
          lead_id?: string
          meta?: NonNullable<Json>
          to_stage?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_lead_activities_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "seller_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_lead_tasks: {
        Row: {
          completed_at: string | null
          created_at: string
          created_by: string | null
          due_at: string | null
          id: string
          lead_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          due_at?: string | null
          id?: string
          lead_id: string
          title: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          due_at?: string | null
          id?: string
          lead_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_lead_tasks_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "seller_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_leads: {
        Row: {
          address: string
          address_confirmed: boolean | null
          address_line1: string | null
          address_place_id: string | null
          address_provider: string | null
          alert_complete_sent_at: string | null
          alert_last_error: string | null
          alert_new_sent_at: string | null
          answers: NonNullable<Json>
          arv: number | null
          asking_price: number | null
          assigned_to: string | null
          bathrooms: number | null
          bedrooms: number | null
          best_cash_price: number | null
          carport_spaces: number | null
          city: string | null
          completed_at: string | null
          condition: string | null
          consent_at: string | null
          consent_ip: string | null
          consent_page_url: string | null
          consent_user_agent: string | null
          consent_version: string | null
          county: string | null
          created_at: string
          email: string
          fbclid: string | null
          first_name: string
          garage_spaces: number | null
          gclid: string | null
          has_agent: boolean | null
          id: string
          is_owner: boolean | null
          is_test: boolean
          landing_page: string | null
          last_contacted_at: string | null
          last_name: string
          last_step: number | null
          lat: number | null
          lead_token_hash: string
          lng: number | null
          next_follow_up_at: string | null
          occupancy: string | null
          offer_amount: number | null
          owner_notes: string | null
          phone: string
          pool: string | null
          postcode: string | null
          property_type: string | null
          referrer: string | null
          sell_reason: string | null
          sell_reason_other: string | null
          sms_consent_at: string | null
          sms_consent_ip: string | null
          sms_consent_page_url: string | null
          sms_consent_text: string | null
          sms_consent_user_agent: string | null
          sms_opt_in: boolean
          source: string | null
          square_feet: number | null
          stage: string
          stage_changed_at: string
          state: string | null
          status: string
          submit_consent_text: string | null
          timeline: string | null
          updated_at: string
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
        }
        ComputedFields: never
        Insert: {
          address: string
          address_confirmed?: boolean | null
          address_line1?: string | null
          address_place_id?: string | null
          address_provider?: string | null
          alert_complete_sent_at?: string | null
          alert_last_error?: string | null
          alert_new_sent_at?: string | null
          answers?: NonNullable<Json>
          arv?: number | null
          asking_price?: number | null
          assigned_to?: string | null
          bathrooms?: number | null
          bedrooms?: number | null
          best_cash_price?: number | null
          carport_spaces?: number | null
          city?: string | null
          completed_at?: string | null
          condition?: string | null
          consent_at?: string | null
          consent_ip?: string | null
          consent_page_url?: string | null
          consent_user_agent?: string | null
          consent_version?: string | null
          county?: string | null
          created_at?: string
          email: string
          fbclid?: string | null
          first_name: string
          garage_spaces?: number | null
          gclid?: string | null
          has_agent?: boolean | null
          id?: string
          is_owner?: boolean | null
          is_test?: boolean
          landing_page?: string | null
          last_contacted_at?: string | null
          last_name: string
          last_step?: number | null
          lat?: number | null
          lead_token_hash: string
          lng?: number | null
          next_follow_up_at?: string | null
          occupancy?: string | null
          offer_amount?: number | null
          owner_notes?: string | null
          phone: string
          pool?: string | null
          postcode?: string | null
          property_type?: string | null
          referrer?: string | null
          sell_reason?: string | null
          sell_reason_other?: string | null
          sms_consent_at?: string | null
          sms_consent_ip?: string | null
          sms_consent_page_url?: string | null
          sms_consent_text?: string | null
          sms_consent_user_agent?: string | null
          sms_opt_in?: boolean
          source?: string | null
          square_feet?: number | null
          stage?: string
          stage_changed_at?: string
          state?: string | null
          status?: string
          submit_consent_text?: string | null
          timeline?: string | null
          updated_at?: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Update: {
          address?: string
          address_confirmed?: boolean | null
          address_line1?: string | null
          address_place_id?: string | null
          address_provider?: string | null
          alert_complete_sent_at?: string | null
          alert_last_error?: string | null
          alert_new_sent_at?: string | null
          answers?: NonNullable<Json>
          arv?: number | null
          asking_price?: number | null
          assigned_to?: string | null
          bathrooms?: number | null
          bedrooms?: number | null
          best_cash_price?: number | null
          carport_spaces?: number | null
          city?: string | null
          completed_at?: string | null
          condition?: string | null
          consent_at?: string | null
          consent_ip?: string | null
          consent_page_url?: string | null
          consent_user_agent?: string | null
          consent_version?: string | null
          county?: string | null
          created_at?: string
          email?: string
          fbclid?: string | null
          first_name?: string
          garage_spaces?: number | null
          gclid?: string | null
          has_agent?: boolean | null
          id?: string
          is_owner?: boolean | null
          is_test?: boolean
          landing_page?: string | null
          last_contacted_at?: string | null
          last_name?: string
          last_step?: number | null
          lat?: number | null
          lead_token_hash?: string
          lng?: number | null
          next_follow_up_at?: string | null
          occupancy?: string | null
          offer_amount?: number | null
          owner_notes?: string | null
          phone?: string
          pool?: string | null
          postcode?: string | null
          property_type?: string | null
          referrer?: string | null
          sell_reason?: string | null
          sell_reason_other?: string | null
          sms_consent_at?: string | null
          sms_consent_ip?: string | null
          sms_consent_page_url?: string | null
          sms_consent_text?: string | null
          sms_consent_user_agent?: string | null
          sms_opt_in?: boolean
          source?: string | null
          square_feet?: number | null
          stage?: string
          stage_changed_at?: string
          state?: string | null
          status?: string
          submit_consent_text?: string | null
          timeline?: string | null
          updated_at?: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Relationships: []
      }
      service_leads: {
        Row: {
          created_at: string | null
          description: string | null
          email: string | null
          id: string
          job_size: string | null
          name: string
          notes: string | null
          phone: string
          photo_paths: string[] | null
          referrer: string | null
          service_type: string
          sms_consent: boolean
          sms_consent_at: string | null
          source_page: string | null
          status: string
          thinking_of_selling: boolean | null
          timing: string | null
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
          zip: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          email?: string | null
          id?: string
          job_size?: string | null
          name: string
          notes?: string | null
          phone: string
          photo_paths?: string[] | null
          referrer?: string | null
          service_type: string
          sms_consent?: boolean
          sms_consent_at?: string | null
          source_page?: string | null
          status?: string
          thinking_of_selling?: boolean | null
          timing?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          zip: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          email?: string | null
          id?: string
          job_size?: string | null
          name?: string
          notes?: string | null
          phone?: string
          photo_paths?: string[] | null
          referrer?: string | null
          service_type?: string
          sms_consent?: boolean
          sms_consent_at?: string | null
          source_page?: string | null
          status?: string
          thinking_of_selling?: boolean | null
          timing?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          zip?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
    Enums: {
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
