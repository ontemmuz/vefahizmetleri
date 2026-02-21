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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      applications: {
        Row: {
          birth_date: string
          city: string
          created_at: string
          detail: string | null
          first_name: string
          gender: Database["public"]["Enums"]["gender"]
          id: string
          kvkk_consent: boolean
          languages: Json | null
          last_name: string
          notes: string | null
          phone: string
          photo_url: string | null
          qualifications: Database["public"]["Enums"]["qualification"][]
          smoking: Database["public"]["Enums"]["smoking_status"]
          status: Database["public"]["Enums"]["application_status"]
          updated_at: string
          work_schedules: Database["public"]["Enums"]["work_schedule"][]
          work_types: Database["public"]["Enums"]["work_type"][]
        }
        Insert: {
          birth_date: string
          city: string
          created_at?: string
          detail?: string | null
          first_name: string
          gender: Database["public"]["Enums"]["gender"]
          id?: string
          kvkk_consent?: boolean
          languages?: Json | null
          last_name: string
          notes?: string | null
          phone: string
          photo_url?: string | null
          qualifications?: Database["public"]["Enums"]["qualification"][]
          smoking?: Database["public"]["Enums"]["smoking_status"]
          status?: Database["public"]["Enums"]["application_status"]
          updated_at?: string
          work_schedules?: Database["public"]["Enums"]["work_schedule"][]
          work_types?: Database["public"]["Enums"]["work_type"][]
        }
        Update: {
          birth_date?: string
          city?: string
          created_at?: string
          detail?: string | null
          first_name?: string
          gender?: Database["public"]["Enums"]["gender"]
          id?: string
          kvkk_consent?: boolean
          languages?: Json | null
          last_name?: string
          notes?: string | null
          phone?: string
          photo_url?: string | null
          qualifications?: Database["public"]["Enums"]["qualification"][]
          smoking?: Database["public"]["Enums"]["smoking_status"]
          status?: Database["public"]["Enums"]["application_status"]
          updated_at?: string
          work_schedules?: Database["public"]["Enums"]["work_schedule"][]
          work_types?: Database["public"]["Enums"]["work_type"][]
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          id: string
          name: string
          email: string | null
          phone: string | null
          subject: string | null
          message: string
          is_read: boolean
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          email?: string | null
          phone?: string | null
          subject?: string | null
          message: string
          is_read?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          email?: string | null
          phone?: string | null
          subject?: string | null
          message?: string
          is_read?: boolean
          created_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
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
      app_role: "admin" | "user"
      application_status:
        | "pending"
        | "approved"
        | "rejected"
        | "active"
        | "inactive"
      gender: "female" | "male"
      qualification:
        | "chess"
        | "swimming"
        | "yoga"
        | "violin"
        | "guitar"
        | "piano"
        | "flute"
        | "baglama"
        | "cello"
        | "saxophone"
        | "clarinet"
        | "drums"
        | "electric_guitar"
        | "trumpet"
        | "violoncello"
      smoking_status: "smoker" | "non_smoker"
      work_schedule:
        | "live_in"
        | "full_time"
        | "part_time"
        | "seasonal"
        | "daily"
        | "hourly"
      work_type:
        | "child_care"
        | "mother_care"
        | "father_care"
        | "hospital_companion"
        | "apartment_cleaning"
        | "office_cleaning"
        | "post_construction_cleaning"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "user"],
      application_status: [
        "pending",
        "approved",
        "rejected",
        "active",
        "inactive",
      ],
      gender: ["female", "male"],
      qualification: [
        "chess",
        "swimming",
        "yoga",
        "violin",
        "guitar",
        "piano",
        "flute",
        "baglama",
        "cello",
        "saxophone",
        "clarinet",
        "drums",
        "electric_guitar",
        "trumpet",
        "violoncello",
      ],
      smoking_status: ["smoker", "non_smoker"],
      work_schedule: [
        "live_in",
        "full_time",
        "part_time",
        "seasonal",
        "daily",
        "hourly",
      ],
      work_type: [
        "child_care",
        "mother_care",
        "father_care",
        "hospital_companion",
        "apartment_cleaning",
        "office_cleaning",
        "post_construction_cleaning",
      ],
    },
  },
} as const
