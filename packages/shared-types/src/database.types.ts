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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      activity_logs: {
        Row: {
          action: string
          created_at: string
          details: Json | null
          id: string
          profile_id: string | null
          project_id: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          details?: Json | null
          id?: string
          profile_id?: string | null
          project_id?: string | null
          workspace_id: string
        }
        Update: {
          action?: string
          created_at?: string
          details?: Json | null
          id?: string
          profile_id?: string | null
          project_id?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_logs_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_logs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_logs_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      analytics_events: {
        Row: {
          anon_id: string | null
          created_at: string
          event: string
          id: number
          path: string | null
          referrer: string | null
          user_id: string | null
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
        }
        ComputedFields: never
        Insert: {
          anon_id?: string | null
          created_at?: string
          event: string
          id?: never
          path?: string | null
          referrer?: string | null
          user_id?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Update: {
          anon_id?: string | null
          created_at?: string
          event?: string
          id?: never
          path?: string | null
          referrer?: string | null
          user_id?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Relationships: []
      }
      clients: {
        Row: {
          address: string | null
          billing_address: string | null
          company: string | null
          country: string | null
          created_at: string
          currency: string | null
          deleted_at: string | null
          email: string
          gstin: string | null
          id: string
          is_sez: boolean
          name: string
          notes: string | null
          pan: string | null
          phone: string | null
          state: string | null
          status: string | null
          updated_at: string
          whatsapp: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          billing_address?: string | null
          company?: string | null
          country?: string | null
          created_at?: string
          currency?: string | null
          deleted_at?: string | null
          email: string
          gstin?: string | null
          id?: string
          is_sez?: boolean
          name: string
          notes?: string | null
          pan?: string | null
          phone?: string | null
          state?: string | null
          status?: string | null
          updated_at?: string
          whatsapp?: string | null
          workspace_id: string
        }
        Update: {
          address?: string | null
          billing_address?: string | null
          company?: string | null
          country?: string | null
          created_at?: string
          currency?: string | null
          deleted_at?: string | null
          email?: string
          gstin?: string | null
          id?: string
          is_sez?: boolean
          name?: string
          notes?: string | null
          pan?: string | null
          phone?: string | null
          state?: string | null
          status?: string | null
          updated_at?: string
          whatsapp?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clients_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      contract_signatures: {
        Row: {
          contract_id: string
          created_at: string
          id: string
          ip_address: string | null
          signature_date: string
          signature_image: string | null
          signature_name: string
          signature_type: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          contract_id: string
          created_at?: string
          id?: string
          ip_address?: string | null
          signature_date?: string
          signature_image?: string | null
          signature_name: string
          signature_type?: string | null
          workspace_id: string
        }
        Update: {
          contract_id?: string
          created_at?: string
          id?: string
          ip_address?: string | null
          signature_date?: string
          signature_image?: string | null
          signature_name?: string
          signature_type?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contract_signatures_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: true
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contract_signatures_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      contracts: {
        Row: {
          content: string
          created_at: string
          deleted_at: string | null
          id: string
          introduction: string | null
          payment_schedule: string | null
          project_id: string
          scope: string | null
          status: string
          terms: string | null
          title: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          introduction?: string | null
          payment_schedule?: string | null
          project_id: string
          scope?: string | null
          status?: string
          terms?: string | null
          title: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          content?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          introduction?: string | null
          payment_schedule?: string | null
          project_id?: string
          scope?: string | null
          status?: string
          terms?: string | null
          title?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contracts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contracts_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      deliverables: {
        Row: {
          client_feedback: string | null
          created_at: string
          deleted_at: string | null
          description: string | null
          downloaded_at: string | null
          file_name: string | null
          file_size: number | null
          file_type: string | null
          file_url: string
          id: string
          name: string
          project_id: string
          status: string | null
          title: string | null
          updated_at: string
          uploaded_at: string
          version: number | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          client_feedback?: string | null
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          downloaded_at?: string | null
          file_name?: string | null
          file_size?: number | null
          file_type?: string | null
          file_url: string
          id?: string
          name: string
          project_id: string
          status?: string | null
          title?: string | null
          updated_at?: string
          uploaded_at?: string
          version?: number | null
          workspace_id: string
        }
        Update: {
          client_feedback?: string | null
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          downloaded_at?: string | null
          file_name?: string | null
          file_size?: number | null
          file_type?: string | null
          file_url?: string
          id?: string
          name?: string
          project_id?: string
          status?: string | null
          title?: string | null
          updated_at?: string
          uploaded_at?: string
          version?: number | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deliverables_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deliverables_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      edge_function_rate_limits: {
        Row: {
          request_count: number
          scope: string
          window_started_at: string
        }
        ComputedFields: never
        Insert: {
          request_count?: number
          scope: string
          window_started_at: string
        }
        Update: {
          request_count?: number
          scope?: string
          window_started_at?: string
        }
        Relationships: []
      }
      email_logs: {
        Row: {
          attempts: number | null
          body: string | null
          created_at: string
          error_message: string | null
          id: string
          max_attempts: number | null
          profile_id: string | null
          project_id: string | null
          recipient: string
          resend_id: string | null
          sent_at: string | null
          status: string
          subject: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number | null
          body?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          max_attempts?: number | null
          profile_id?: string | null
          project_id?: string | null
          recipient: string
          resend_id?: string | null
          sent_at?: string | null
          status?: string
          subject: string
          workspace_id: string
        }
        Update: {
          attempts?: number | null
          body?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          max_attempts?: number | null
          profile_id?: string | null
          project_id?: string | null
          recipient?: string
          resend_id?: string | null
          sent_at?: string | null
          status?: string
          subject?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_logs_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_logs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_logs_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      file_uploads: {
        Row: {
          bucket: string
          created_at: string
          id: string
          mime_type: string | null
          name: string
          size: number | null
          storage_path: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          bucket: string
          created_at?: string
          id?: string
          mime_type?: string | null
          name: string
          size?: number | null
          storage_path: string
          workspace_id: string
        }
        Update: {
          bucket?: string
          created_at?: string
          id?: string
          mime_type?: string | null
          name?: string
          size?: number | null
          storage_path?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "file_uploads_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_audit_trail: {
        Row: {
          action: string | null
          amount: number | null
          created_at: string
          details: Json | null
          event_type: string
          id: string
          invoice_id: string | null
          payment_id: string | null
          project_id: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          action?: string | null
          amount?: number | null
          created_at?: string
          details?: Json | null
          event_type: string
          id?: string
          invoice_id?: string | null
          payment_id?: string | null
          project_id?: string | null
          workspace_id: string
        }
        Update: {
          action?: string | null
          amount?: number | null
          created_at?: string
          details?: Json | null
          event_type?: string
          id?: string
          invoice_id?: string | null
          payment_id?: string | null
          project_id?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "financial_audit_trail_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_audit_trail_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_audit_trail_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_audit_trail_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_items: {
        Row: {
          amount: number
          cess_amount: number | null
          cess_rate: number | null
          cgst_amount: number | null
          description: string
          discount_amount: number | null
          gst_rate: number
          hsn_code: string | null
          id: string
          igst_amount: number | null
          invoice_id: string
          line_total: number | null
          quantity: number
          rate: number
          sac_code: string | null
          sgst_amount: number | null
          taxable_amount: number | null
          unit: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          cess_amount?: number | null
          cess_rate?: number | null
          cgst_amount?: number | null
          description: string
          discount_amount?: number | null
          gst_rate?: number
          hsn_code?: string | null
          id?: string
          igst_amount?: number | null
          invoice_id: string
          line_total?: number | null
          quantity?: number
          rate?: number
          sac_code?: string | null
          sgst_amount?: number | null
          taxable_amount?: number | null
          unit?: string | null
          workspace_id: string
        }
        Update: {
          amount?: number
          cess_amount?: number | null
          cess_rate?: number | null
          cgst_amount?: number | null
          description?: string
          discount_amount?: number | null
          gst_rate?: number
          hsn_code?: string | null
          id?: string
          igst_amount?: number | null
          invoice_id?: string
          line_total?: number | null
          quantity?: number
          rate?: number
          sac_code?: string | null
          sgst_amount?: number | null
          taxable_amount?: number | null
          unit?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoice_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_items_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_versions: {
        Row: {
          created_at: string
          id: string
          invoice_data: NonNullable<Json>
          invoice_id: string
          version: number
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          invoice_data: NonNullable<Json>
          invoice_id: string
          version: number
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          invoice_data?: NonNullable<Json>
          invoice_id?: string
          version?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoice_versions_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_versions_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          bank_account_no: string | null
          bank_ifsc: string | null
          bank_name: string | null
          cess_amount: number
          cgst: number
          client_address: string | null
          client_company: string | null
          client_gstin: string | null
          client_name: string | null
          client_phone: string | null
          client_state: string | null
          created_at: string
          currency: string
          deleted_at: string | null
          discount_amount: number
          discount_scope: string | null
          discount_type: string | null
          due_date: string
          exchange_rate: number | null
          exchange_rate_date: string | null
          freelancer_address: string | null
          freelancer_gstin: string | null
          freelancer_name: string | null
          freelancer_phone: string | null
          freelancer_state: string | null
          gstin: string | null
          id: string
          igst: number
          inr_total: number | null
          invoice_date: string
          invoice_number: string
          is_interstate: boolean | null
          is_reverse_charge: boolean | null
          is_zero_rated: boolean | null
          lut_date: string | null
          lut_number: string | null
          net_receivable: number
          notes: string | null
          outstanding_balance: number
          pdf_url: string | null
          prefix: string | null
          project_id: string
          revision_number: number
          round_off: number | null
          serial_number: number | null
          sgst: number
          status: string
          subtotal: number
          supply_type: string | null
          tax_scheme: string | null
          taxable_amount: number
          tds_amount: number | null
          tds_rate: number | null
          tds_section: string | null
          total: number
          updated_at: string
          upi_id: string | null
          workspace_id: string
          year: number | null
        }
        ComputedFields: never
        Insert: {
          bank_account_no?: string | null
          bank_ifsc?: string | null
          bank_name?: string | null
          cess_amount?: number
          cgst?: number
          client_address?: string | null
          client_company?: string | null
          client_gstin?: string | null
          client_name?: string | null
          client_phone?: string | null
          client_state?: string | null
          created_at?: string
          currency?: string
          deleted_at?: string | null
          discount_amount?: number
          discount_scope?: string | null
          discount_type?: string | null
          due_date: string
          exchange_rate?: number | null
          exchange_rate_date?: string | null
          freelancer_address?: string | null
          freelancer_gstin?: string | null
          freelancer_name?: string | null
          freelancer_phone?: string | null
          freelancer_state?: string | null
          gstin?: string | null
          id?: string
          igst?: number
          inr_total?: number | null
          invoice_date?: string
          invoice_number: string
          is_interstate?: boolean | null
          is_reverse_charge?: boolean | null
          is_zero_rated?: boolean | null
          lut_date?: string | null
          lut_number?: string | null
          net_receivable?: number
          notes?: string | null
          outstanding_balance: number
          pdf_url?: string | null
          prefix?: string | null
          project_id: string
          revision_number?: number
          round_off?: number | null
          serial_number?: number | null
          sgst?: number
          status?: string
          subtotal?: number
          supply_type?: string | null
          tax_scheme?: string | null
          taxable_amount?: number
          tds_amount?: number | null
          tds_rate?: number | null
          tds_section?: string | null
          total?: number
          updated_at?: string
          upi_id?: string | null
          workspace_id: string
          year?: number | null
        }
        Update: {
          bank_account_no?: string | null
          bank_ifsc?: string | null
          bank_name?: string | null
          cess_amount?: number
          cgst?: number
          client_address?: string | null
          client_company?: string | null
          client_gstin?: string | null
          client_name?: string | null
          client_phone?: string | null
          client_state?: string | null
          created_at?: string
          currency?: string
          deleted_at?: string | null
          discount_amount?: number
          discount_scope?: string | null
          discount_type?: string | null
          due_date?: string
          exchange_rate?: number | null
          exchange_rate_date?: string | null
          freelancer_address?: string | null
          freelancer_gstin?: string | null
          freelancer_name?: string | null
          freelancer_phone?: string | null
          freelancer_state?: string | null
          gstin?: string | null
          id?: string
          igst?: number
          inr_total?: number | null
          invoice_date?: string
          invoice_number?: string
          is_interstate?: boolean | null
          is_reverse_charge?: boolean | null
          is_zero_rated?: boolean | null
          lut_date?: string | null
          lut_number?: string | null
          net_receivable?: number
          notes?: string | null
          outstanding_balance?: number
          pdf_url?: string | null
          prefix?: string | null
          project_id?: string
          revision_number?: number
          round_off?: number | null
          serial_number?: number | null
          sgst?: number
          status?: string
          subtotal?: number
          supply_type?: string | null
          tax_scheme?: string | null
          taxable_amount?: number
          tds_amount?: number | null
          tds_rate?: number | null
          tds_section?: string | null
          total?: number
          updated_at?: string
          upi_id?: string | null
          workspace_id?: string
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_attempts: {
        Row: {
          amount: number
          attempted_at: string
          id: string
          invoice_id: string
          notes: string | null
          payment_request_id: string | null
          rejection_reason: string | null
          screenshot_url: string | null
          status: string | null
          utr_number: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          attempted_at?: string
          id?: string
          invoice_id: string
          notes?: string | null
          payment_request_id?: string | null
          rejection_reason?: string | null
          screenshot_url?: string | null
          status?: string | null
          utr_number: string
          workspace_id: string
        }
        Update: {
          amount?: number
          attempted_at?: string
          id?: string
          invoice_id?: string
          notes?: string | null
          payment_request_id?: string | null
          rejection_reason?: string | null
          screenshot_url?: string | null
          status?: string | null
          utr_number?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_attempts_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_attempts_payment_request_id_fkey"
            columns: ["payment_request_id"]
            isOneToOne: false
            referencedRelation: "payment_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_attempts_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_audit_logs: {
        Row: {
          actor_id: string | null
          created_at: string
          details: Json | null
          event_type: string
          id: string
          invoice_id: string | null
          payload: Json | null
          performed_by: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          details?: Json | null
          event_type: string
          id?: string
          invoice_id?: string | null
          payload?: Json | null
          performed_by?: string | null
          workspace_id: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          details?: Json | null
          event_type?: string
          id?: string
          invoice_id?: string | null
          payload?: Json | null
          performed_by?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_audit_logs_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_audit_logs_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_audit_logs_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_audit_logs_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_receipts: {
        Row: {
          amount: number
          client_email: string | null
          client_name: string | null
          currency: string | null
          id: string
          invoice_id: string | null
          issued_at: string
          notes: string | null
          payment_id: string
          payment_method: string | null
          receipt_number: string
          receipt_url: string | null
          utr_number: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          client_email?: string | null
          client_name?: string | null
          currency?: string | null
          id?: string
          invoice_id?: string | null
          issued_at?: string
          notes?: string | null
          payment_id: string
          payment_method?: string | null
          receipt_number: string
          receipt_url?: string | null
          utr_number?: string | null
          workspace_id: string
        }
        Update: {
          amount?: number
          client_email?: string | null
          client_name?: string | null
          currency?: string | null
          id?: string
          invoice_id?: string | null
          issued_at?: string
          notes?: string | null
          payment_id?: string
          payment_method?: string | null
          receipt_number?: string
          receipt_url?: string | null
          utr_number?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_receipts_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_receipts_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_receipts_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_requests: {
        Row: {
          amount: number
          created_at: string
          expires_at: string
          id: string
          invoice_id: string
          payer_name: string | null
          payer_upi_id: string | null
          qr_data: string
          reference_id: string
          upi_uri: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          expires_at: string
          id?: string
          invoice_id: string
          payer_name?: string | null
          payer_upi_id?: string | null
          qr_data: string
          reference_id: string
          upi_uri: string
          workspace_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          expires_at?: string
          id?: string
          invoice_id?: string
          payer_name?: string | null
          payer_upi_id?: string | null
          qr_data?: string
          reference_id?: string
          upi_uri?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_requests_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_requests_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_verifications: {
        Row: {
          bank_reference: string | null
          id: string
          invoice_id: string
          notes: string | null
          payment_attempt_id: string
          payment_request_id: string | null
          verification_status: string
          verified_at: string
          verifier_id: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          bank_reference?: string | null
          id?: string
          invoice_id: string
          notes?: string | null
          payment_attempt_id: string
          payment_request_id?: string | null
          verification_status: string
          verified_at?: string
          verifier_id?: string | null
          workspace_id: string
        }
        Update: {
          bank_reference?: string | null
          id?: string
          invoice_id?: string
          notes?: string | null
          payment_attempt_id?: string
          payment_request_id?: string | null
          verification_status?: string
          verified_at?: string
          verifier_id?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_verifications_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_verifications_payment_attempt_id_fkey"
            columns: ["payment_attempt_id"]
            isOneToOne: false
            referencedRelation: "payment_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_verifications_payment_request_id_fkey"
            columns: ["payment_request_id"]
            isOneToOne: false
            referencedRelation: "payment_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_verifications_verifier_id_fkey"
            columns: ["verifier_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_verifications_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          deleted_at: string | null
          id: string
          invoice_id: string
          notes: string | null
          payment_date: string
          payment_method: string
          status: string
          transaction_reference: string | null
          updated_at: string | null
          verified_at: string | null
          verifier_id: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          deleted_at?: string | null
          id?: string
          invoice_id: string
          notes?: string | null
          payment_date?: string
          payment_method?: string
          status?: string
          transaction_reference?: string | null
          updated_at?: string | null
          verified_at?: string | null
          verifier_id?: string | null
          workspace_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          deleted_at?: string | null
          id?: string
          invoice_id?: string
          notes?: string | null
          payment_date?: string
          payment_method?: string
          status?: string
          transaction_reference?: string | null
          updated_at?: string | null
          verified_at?: string | null
          verifier_id?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_verifier_id_fkey"
            columns: ["verifier_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          deleted_at: string | null
          email: string
          full_name: string | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          deleted_at?: string | null
          email: string
          full_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          deleted_at?: string | null
          email?: string
          full_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      project_briefs: {
        Row: {
          attachments: Json | null
          budget: number | null
          client_feedback: string | null
          client_feedback_at: string | null
          created_at: string
          deadline: string | null
          deleted_at: string | null
          description: string | null
          goals: string | null
          id: string
          project_id: string
          references: string | null
          status: string | null
          submitted_at: string | null
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          attachments?: Json | null
          budget?: number | null
          client_feedback?: string | null
          client_feedback_at?: string | null
          created_at?: string
          deadline?: string | null
          deleted_at?: string | null
          description?: string | null
          goals?: string | null
          id?: string
          project_id: string
          references?: string | null
          status?: string | null
          submitted_at?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          attachments?: Json | null
          budget?: number | null
          client_feedback?: string | null
          client_feedback_at?: string | null
          created_at?: string
          deadline?: string | null
          deleted_at?: string | null
          description?: string | null
          goals?: string | null
          id?: string
          project_id?: string
          references?: string | null
          status?: string | null
          submitted_at?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_briefs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_briefs_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          budget: number | null
          client_id: string
          created_at: string
          deleted_at: string | null
          deliverables: Json | null
          description: string | null
          id: string
          name: string
          notes: string | null
          portal_token: string | null
          portal_token_expires_at: string | null
          portal_token_hash: string | null
          portal_token_prev_expires_at: string | null
          portal_token_prev_hash: string | null
          status: string
          timeline_end: string | null
          timeline_start: string | null
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          budget?: number | null
          client_id: string
          created_at?: string
          deleted_at?: string | null
          deliverables?: Json | null
          description?: string | null
          id?: string
          name: string
          notes?: string | null
          portal_token?: string | null
          portal_token_expires_at?: string | null
          portal_token_hash?: string | null
          portal_token_prev_expires_at?: string | null
          portal_token_prev_hash?: string | null
          status?: string
          timeline_end?: string | null
          timeline_start?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          budget?: number | null
          client_id?: string
          created_at?: string
          deleted_at?: string | null
          deliverables?: Json | null
          description?: string | null
          id?: string
          name?: string
          notes?: string | null
          portal_token?: string | null
          portal_token_expires_at?: string | null
          portal_token_hash?: string | null
          portal_token_prev_expires_at?: string | null
          portal_token_prev_hash?: string | null
          status?: string
          timeline_end?: string | null
          timeline_start?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      proposal_sections: {
        Row: {
          content: string | null
          created_at: string
          deleted_at: string | null
          id: string
          proposal_id: string
          sort_order: number | null
          title: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          proposal_id: string
          sort_order?: number | null
          title: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          content?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          proposal_id?: string
          sort_order?: number | null
          title?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "proposal_sections_proposal_id_fkey"
            columns: ["proposal_id"]
            isOneToOne: false
            referencedRelation: "proposals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proposal_sections_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      proposals: {
        Row: {
          client_feedback: string | null
          created_at: string
          deleted_at: string | null
          deliverables: Json | null
          id: string
          introduction: string | null
          pricing: number | null
          project_id: string
          revision_policy: string | null
          scope: string | null
          status: string
          terms: string | null
          timeline: string | null
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          client_feedback?: string | null
          created_at?: string
          deleted_at?: string | null
          deliverables?: Json | null
          id?: string
          introduction?: string | null
          pricing?: number | null
          project_id: string
          revision_policy?: string | null
          scope?: string | null
          status?: string
          terms?: string | null
          timeline?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          client_feedback?: string | null
          created_at?: string
          deleted_at?: string | null
          deliverables?: Json | null
          id?: string
          introduction?: string | null
          pricing?: number | null
          project_id?: string
          revision_policy?: string | null
          scope?: string | null
          status?: string
          terms?: string | null
          timeline?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "proposals_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proposals_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      tax_audit_logs: {
        Row: {
          actor_id: string | null
          changes: NonNullable<Json>
          created_at: string
          event_type: string
          id: string
          invoice_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          changes?: NonNullable<Json>
          created_at?: string
          event_type: string
          id?: string
          invoice_id: string
          workspace_id: string
        }
        Update: {
          actor_id?: string | null
          changes?: NonNullable<Json>
          created_at?: string
          event_type?: string
          id?: string
          invoice_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tax_audit_logs_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tax_audit_logs_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tax_audit_logs_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      tds_certificates: {
        Row: {
          amount: number
          certificate_number: string | null
          created_at: string
          filing_date: string | null
          financial_year: string
          id: string
          invoice_id: string
          quarter: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          certificate_number?: string | null
          created_at?: string
          filing_date?: string | null
          financial_year: string
          id?: string
          invoice_id: string
          quarter: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          amount?: number
          certificate_number?: string | null
          created_at?: string
          filing_date?: string | null
          financial_year?: string
          id?: string
          invoice_id?: string
          quarter?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tds_certificates_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tds_certificates_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      user_feedback: {
        Row: {
          category: string
          created_at: string
          deleted_at: string | null
          id: string
          message: string
          page_context: string | null
          profile_id: string
          prompt_week: number | null
          rating: number
          updated_at: string
          workspace_id: string
        }
        Insert: {
          category?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          message: string
          page_context?: string | null
          profile_id: string
          prompt_week?: number | null
          rating: number
          updated_at?: string
          workspace_id: string
        }
        Update: {
          category?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          message?: string
          page_context?: string | null
          profile_id?: string
          prompt_week?: number | null
          rating?: number
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_feedback_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_feedback_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_settings: {
        Row: {
          address: string | null
          bank_account_no: string | null
          bank_branch: string | null
          bank_ifsc: string | null
          bank_name: string | null
          company_name: string | null
          created_at: string
          default_tds_section: string | null
          email: string | null
          gstin: string | null
          id: string
          invoice_next_number: number | null
          invoice_prefix: string | null
          is_gst_registered: boolean | null
          logo_url: string | null
          lut_expiry_date: string | null
          lut_number: string | null
          pan: string | null
          phone: string | null
          preferred_currency: string | null
          state: string | null
          tax_scheme: string | null
          updated_at: string
          upi_id: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          bank_account_no?: string | null
          bank_branch?: string | null
          bank_ifsc?: string | null
          bank_name?: string | null
          company_name?: string | null
          created_at?: string
          default_tds_section?: string | null
          email?: string | null
          gstin?: string | null
          id?: string
          invoice_next_number?: number | null
          invoice_prefix?: string | null
          is_gst_registered?: boolean | null
          logo_url?: string | null
          lut_expiry_date?: string | null
          lut_number?: string | null
          pan?: string | null
          phone?: string | null
          preferred_currency?: string | null
          state?: string | null
          tax_scheme?: string | null
          updated_at?: string
          upi_id?: string | null
          workspace_id: string
        }
        Update: {
          address?: string | null
          bank_account_no?: string | null
          bank_branch?: string | null
          bank_ifsc?: string | null
          bank_name?: string | null
          company_name?: string | null
          created_at?: string
          default_tds_section?: string | null
          email?: string | null
          gstin?: string | null
          id?: string
          invoice_next_number?: number | null
          invoice_prefix?: string | null
          is_gst_registered?: boolean | null
          logo_url?: string | null
          lut_expiry_date?: string | null
          lut_number?: string | null
          pan?: string | null
          phone?: string | null
          preferred_currency?: string | null
          state?: string | null
          tax_scheme?: string | null
          updated_at?: string
          upi_id?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_settings_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: true
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspaces: {
        Row: {
          created_at: string
          deleted_at: string | null
          id: string
          name: string
          profile_id: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          name: string
          profile_id: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          name?: string
          profile_id?: string
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspaces_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      approve_portal_proposal: {
        Args: { token_val: string }
        Returns: undefined
      }
      consume_edge_rate_limit: {
        Args: {
          p_max_requests: number
          p_scope: string
          p_window_seconds: number
        }
        Returns: {
          allowed: boolean
          current_count: number
          window_reset_at: string
        }[]
      }
      create_invoice_transactional: {
        Args: {
          p_invoice_data: Json
          p_invoice_items: Json
          p_workspace_id: string
        }
        Returns: Json
      }
      create_invoice_transactional_service: {
        Args: {
          p_invoice_data: Json
          p_invoice_items: Json
          p_workspace_id: string
        }
        Returns: Json
      }
      get_dashboard_data: {
        Args: { p_profile_id?: string; p_workspace_id: string }
        Returns: Json
      }
      get_invoice_metrics: {
        Args: { p_workspace_id: string }
        Returns: {
          gst_collected: number
          outstanding: number
          total_invoiced: number
        }[]
      }
      get_payment_counts: { Args: { p_workspace_id: string }; Returns: Json }
      get_portal_bundle: { Args: { token_val: string }; Returns: Json }
      get_portal_client: {
        Args: { token_val: string }
        Returns: {
          address: string | null
          billing_address: string | null
          company: string | null
          country: string | null
          created_at: string
          currency: string | null
          deleted_at: string | null
          email: string
          gstin: string | null
          id: string
          is_sez: boolean
          name: string
          notes: string | null
          pan: string | null
          phone: string | null
          state: string | null
          status: string | null
          updated_at: string
          whatsapp: string | null
          workspace_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "clients"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_portal_contract: {
        Args: { token_val: string }
        Returns: {
          content: string
          created_at: string
          deleted_at: string | null
          id: string
          introduction: string | null
          payment_schedule: string | null
          project_id: string
          scope: string | null
          status: string
          terms: string | null
          title: string
          updated_at: string
          workspace_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "contracts"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_portal_deliverables: {
        Args: { token_val: string }
        Returns: {
          client_feedback: string | null
          created_at: string
          deleted_at: string | null
          description: string | null
          downloaded_at: string | null
          file_name: string | null
          file_size: number | null
          file_type: string | null
          file_url: string
          id: string
          name: string
          project_id: string
          status: string | null
          title: string | null
          updated_at: string
          uploaded_at: string
          version: number | null
          workspace_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "deliverables"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_portal_invoice_items: {
        Args: { token_val: string }
        Returns: {
          amount: number
          cess_amount: number | null
          cess_rate: number | null
          cgst_amount: number | null
          description: string
          discount_amount: number | null
          gst_rate: number
          hsn_code: string | null
          id: string
          igst_amount: number | null
          invoice_id: string
          line_total: number | null
          quantity: number
          rate: number
          sac_code: string | null
          sgst_amount: number | null
          taxable_amount: number | null
          unit: string | null
          workspace_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "invoice_items"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_portal_invoices: {
        Args: { token_val: string }
        Returns: {
          bank_account_no: string | null
          bank_ifsc: string | null
          bank_name: string | null
          cess_amount: number
          cgst: number
          client_address: string | null
          client_company: string | null
          client_gstin: string | null
          client_name: string | null
          client_phone: string | null
          client_state: string | null
          created_at: string
          currency: string
          deleted_at: string | null
          discount_amount: number
          discount_scope: string | null
          discount_type: string | null
          due_date: string
          exchange_rate: number | null
          exchange_rate_date: string | null
          freelancer_address: string | null
          freelancer_gstin: string | null
          freelancer_name: string | null
          freelancer_phone: string | null
          freelancer_state: string | null
          gstin: string | null
          id: string
          igst: number
          inr_total: number | null
          invoice_date: string
          invoice_number: string
          is_interstate: boolean | null
          is_reverse_charge: boolean | null
          is_zero_rated: boolean | null
          lut_date: string | null
          lut_number: string | null
          net_receivable: number
          notes: string | null
          outstanding_balance: number
          pdf_url: string | null
          prefix: string | null
          project_id: string
          revision_number: number
          round_off: number | null
          serial_number: number | null
          sgst: number
          status: string
          subtotal: number
          supply_type: string | null
          tax_scheme: string | null
          taxable_amount: number
          tds_amount: number | null
          tds_rate: number | null
          tds_section: string | null
          total: number
          updated_at: string
          upi_id: string | null
          workspace_id: string
          year: number | null
        }[]
        SetofOptions: {
          from: "*"
          to: "invoices"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_portal_project: {
        Args: { token_val: string }
        Returns: {
          budget: number | null
          client_id: string
          created_at: string
          deleted_at: string | null
          deliverables: Json | null
          description: string | null
          id: string
          name: string
          notes: string | null
          portal_token: string | null
          portal_token_expires_at: string | null
          portal_token_hash: string | null
          portal_token_prev_expires_at: string | null
          portal_token_prev_hash: string | null
          status: string
          timeline_end: string | null
          timeline_start: string | null
          updated_at: string
          workspace_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "projects"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_portal_proposal: {
        Args: { token_val: string }
        Returns: {
          client_feedback: string | null
          created_at: string
          deleted_at: string | null
          deliverables: Json | null
          id: string
          introduction: string | null
          pricing: number | null
          project_id: string
          revision_policy: string | null
          scope: string | null
          status: string
          terms: string | null
          timeline: string | null
          updated_at: string
          workspace_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "proposals"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_portal_settings: {
        Args: { token_val: string }
        Returns: {
          address: string
          bank_account_no: string
          bank_ifsc: string
          bank_name: string
          company_name: string
          gstin: string
          is_gst_registered: boolean
          logo_url: string
          lut_number: string
          phone: string
          state: string
          tax_scheme: string
          upi_id: string
        }[]
      }
      html_escape: { Args: { p_value: string }; Returns: string }
      portal_token_is_live: {
        Args: { p_created_at: string; p_expires_at: string }
        Returns: boolean
      }
      reconcile_gateway_payment: {
        Args: {
          p_amount: number
          p_gateway: string
          p_invoice_id: string
          p_metadata?: Json
          p_transaction_id: string
        }
        Returns: Json
      }
      sign_contract_transactional: {
        Args: {
          p_ip?: string
          p_project_id: string
          p_signature_image?: string
          p_signature_name: string
          p_signature_type?: string
          p_workspace_id: string
        }
        Returns: {
          contract_id: string
          created_at: string
          id: string
          ip_address: string | null
          signature_date: string
          signature_image: string | null
          signature_name: string
          signature_type: string | null
          workspace_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "contract_signatures"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      soft_delete_record: {
        Args: { p_id: string; p_table: string; p_workspace_id: string }
        Returns: boolean
      }
      submit_portal_brief_feedback: {
        Args: { feedback_val: string; token_val: string }
        Returns: undefined
      }
      submit_portal_payment: {
        Args: {
          amt: number
          invoice_id_val: string
          p_notes?: string
          p_screenshot_url?: string
          pay_method: string
          token_val: string
          tx_ref: string
        }
        Returns: undefined
      }
      submit_portal_signature: {
        Args: {
          ip_addr?: string
          sig_image?: string
          sig_name: string
          sig_type?: string
          token_val: string
        }
        Returns: string
      }
      update_invoice_draft_transactional: {
        Args: {
          p_invoice_data: Json
          p_invoice_id: string
          p_invoice_items: Json
          p_workspace_id: string
        }
        Returns: Json
      }
      verify_payment_transactional: {
        Args: {
          p_approve?: boolean
          p_invoice_id: string
          p_notes?: string
          p_payment_id?: string
          p_profile_id?: string
          p_workspace_id: string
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
