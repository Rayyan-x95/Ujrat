export type ProfilesRow = {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type WorkspacesRow = {
  id: string;
  profile_id: string;
  name: string;
  slug: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type WorkspaceSettingsRow = {
  id: string;
  workspace_id: string;
  company_name: string | null;
  gstin: string | null;
  bank_name: string | null;
  bank_account_no: string | null;
  bank_ifsc: string | null;
  upi_id: string | null;
  address: string | null;
  phone: string | null;
  logo_url: string | null;
  updated_at: string;
  state: string | null;
  is_gst_registered: boolean;
  tax_scheme?: 'regular' | 'composition' | 'non_gst';
  lut_number?: string | null;
  lut_expiry_date?: string | null;
  default_tds_section?: string | null;
  preferred_currency?: string;
};

export type ClientsRow = {
  id: string;
  workspace_id: string;
  name: string;
  company: string | null;
  email: string;
  phone: string | null;
  whatsapp: string | null;
  address: string | null;
  notes: string | null;
  status: 'active' | 'archived';
  state: string | null;
  gstin: string | null;
  pan: string | null;
  billing_address: string | null;
  currency: string | null;
  country: string | null;
  is_sez: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type ProjectsRow = {
  id: string;
  workspace_id: string;
  client_id: string;
  name: string;
  budget: number;
  timeline_start: string | null;
  timeline_end: string | null;
  deliverables: unknown;
  notes: string | null;
  status: string;
  // Tokens are hashed at rest (20261107170000): the raw value exists only in
  // the writer's memory at generation time and is revealed once per share.
  portal_token: string | null;
  portal_token_hash: string | null;
  portal_token_expires_at?: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type ProjectBriefsRow = {
  id: string;
  workspace_id: string;
  project_id: string;
  description: string | null;
  goals: string | null;
  deadline: string | null;
  budget: number | null;
  references: string | null;
  attachments: unknown;
  submitted_at: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type ProposalsRow = {
  id: string;
  workspace_id: string;
  project_id: string;
  introduction: string | null;
  scope: string | null;
  deliverables: unknown;
  timeline: string | null;
  pricing: number;
  revision_policy: string | null;
  terms: string | null;
  status: string;
  client_feedback: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type ProposalSectionsRow = {
  id: string;
  workspace_id: string;
  proposal_id: string;
  title: string;
  content: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type ContractsRow = {
  id: string;
  workspace_id: string;
  project_id: string;
  title: string;
  content: string;
  introduction: string | null;
  payment_schedule: string | null;
  terms: string | null;
  status: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type InvoiceTransactionResult = {
  invoice: InvoicesRow;
  invoice_items: InvoiceItemsRow[];
};

export type InvoicePaymentTransactionResult = {
  success: boolean;
  invoice: InvoicesRow | null;
  payments: PaymentsRow[] | null;
};

export type VerifyPaymentTransactionResult = {
  success: boolean;
  invoice: InvoicesRow;
  payment: PaymentsRow | null;
};

export type ContractSignaturesRow = {
  id: string;
  workspace_id: string;
  contract_id: string;
  signature_name: string;
  signature_image?: string | null;
  signature_type?: string | null;
  signature_date: string;
  ip_address: string | null;
  created_at: string;
};

export type InvoicesRow = {
  id: string;
  workspace_id: string;
  project_id: string;
  invoice_number: string;
  invoice_date: string;
  due_date: string;
  notes: string | null;
  gstin: string | null;
  subtotal: number;
  taxable_amount?: number;
  discount_amount?: number;
  discount_type?: 'percentage' | 'fixed';
  discount_scope?: 'before_tax' | 'after_tax';
  cgst: number;
  sgst: number;
  igst: number;
  cess_amount?: number;
  total: number;
  tds_section?: string | null;
  tds_rate?: number;
  tds_amount?: number;
  net_receivable?: number;
  round_off?: number;
  currency?: string;
  exchange_rate?: number;
  exchange_rate_date?: string | null;
  inr_total?: number;
  supply_type?: string;
  tax_scheme?: string;
  lut_number?: string | null;
  lut_date?: string | null;
  status: string;
  pdf_url: string | null;
  freelancer_gstin: string | null;
  client_gstin: string | null;
  freelancer_state: string | null;
  client_state: string | null;
  freelancer_name?: string | null;
  freelancer_address?: string | null;
  freelancer_phone?: string | null;
  client_name?: string | null;
  client_company?: string | null;
  client_address?: string | null;
  client_phone?: string | null;
  bank_name?: string | null;
  bank_account_no?: string | null;
  bank_ifsc?: string | null;
  upi_id?: string | null;
  is_interstate: boolean;
  is_zero_rated: boolean;
  is_reverse_charge: boolean;
  outstanding_balance: number;
  prefix: string;
  year: number;
  serial_number: number;
  revision_number: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type InvoiceItemsRow = {
  id: string;
  workspace_id: string;
  invoice_id: string;
  description: string;
  quantity: number;
  rate: number;
  gst_rate: number;
  hsn_code: string | null;
  sac_code?: string | null;
  unit?: string;
  discount_amount?: number;
  taxable_amount?: number;
  cess_rate?: number;
  cess_amount?: number;
  cgst_amount?: number;
  sgst_amount?: number;
  igst_amount?: number;
  line_total?: number;
  amount: number;
};

export type PaymentsRow = {
  id: string;
  workspace_id: string;
  invoice_id: string;
  amount: number;
  payment_method: string;
  transaction_reference: string | null;
  payment_date: string;
  status: 'pending' | 'pending_verification' | 'completed' | 'failed';
  verifier_id: string | null;
  verified_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};
 
export type DeliverablesRow = {
  id: string;
  workspace_id: string;
  project_id: string;
  name: string;
  file_url: string;
  file_type: string | null;
  file_size: number | null;
  uploaded_at: string;
  downloaded_at: string | null;
  created_at: string;
  deleted_at: string | null;
};

export type FileUploadsRow = {
  id: string;
  workspace_id: string;
  name: string;
  storage_path: string;
  bucket: string;
  size: number | null;
  mime_type: string | null;
  created_at: string;
};

export type ActivityLogsRow = {
  id: string;
  workspace_id: string;
  profile_id: string | null;
  project_id: string | null;
  action: string;
  details: unknown;
  created_at: string;
};

export type EmailLogsRow = {
  id: string;
  workspace_id: string;
  profile_id: string | null;
  project_id: string | null;
  recipient: string;
  subject: string;
  body: string | null;
  resend_id: string | null;
  status: string;
  error_message: string | null;
  sent_at: string | null;
  attempts: number;
  max_attempts: number;
  created_at: string;
};

export type FinancialAuditTrailRow = {
  id: string;
  workspace_id: string;
  invoice_id: string | null;
  payment_id: string | null;
  project_id?: string | null;
  event_type: string;
  amount: number | null;
  details: unknown;
  created_at: string;
};

export type PaymentRequestsRow = {
  id: string;
  workspace_id: string;
  invoice_id: string;
  client_id: string | null;
  provider_id: string;
  upi_id: string;
  payee_name: string;
  amount: number;
  currency: string;
  deep_link_uri: string;
  transaction_note: string | null;
  reference_number: string;
  qr_hash: string | null;
  status: string;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
};

export type PaymentAttemptsRow = {
  id: string;
  payment_request_id: string | null;
  workspace_id: string;
  invoice_id: string;
  utr_number: string;
  amount: number;
  status: string | null;
  rejection_reason: string | null;
  screenshot_url: string | null;
  notes: string | null;
  attempted_at: string;
};

export type PaymentVerificationsRow = {
  id: string;
  payment_attempt_id: string;
  payment_request_id: string;
  workspace_id: string;
  invoice_id: string;
  verifier_id: string | null;
  verification_status: string;
  bank_reference: string | null;
  notes: string | null;
  verified_at: string;
};

export type PaymentReceiptsRow = {
  id: string;
  workspace_id: string;
  invoice_id: string;
  payment_verification_id: string | null;
  receipt_number: string;
  amount: number;
  currency: string;
  payment_method: string;
  utr_number: string;
  client_name: string | null;
  client_email: string | null;
  notes: string | null;
  issued_at: string;
};

export type PaymentAuditLogsRow = {
  id: string;
  workspace_id: string;
  invoice_id: string | null;
  payment_request_id: string | null;
  event_type: string;
  payload: unknown;
  performed_by: string | null;
  created_at: string;
};

export type TaxAuditLogsRow = {
  id: string;
  workspace_id: string;
  invoice_id: string;
  event_type: string;
  changes: unknown;
  actor_id: string | null;
  created_at: string;
};

export type AnalyticsEventsRow = {
  id: number;
  event: string;
  path: string | null;
  referrer: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  anon_id: string | null;
  user_id: string | null;
  created_at: string;
};

// Database type for Supabase client
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfilesRow;
        Insert: Omit<ProfilesRow, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>;
        Update: Partial<Omit<ProfilesRow, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>>;
        Relationships: [];
      };
      workspaces: {
        Row: WorkspacesRow;
        Insert: Omit<WorkspacesRow, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>;
        Update: Partial<Omit<WorkspacesRow, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>>;
        Relationships: [
          {
            foreignKeyName: 'workspaces_profile_id_fkey';
            columns: ['profile_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          }
        ];
      };
      workspace_settings: {
        Row: WorkspaceSettingsRow;
        Insert: Omit<WorkspaceSettingsRow, 'id' | 'updated_at'>;
        Update: Partial<Omit<WorkspaceSettingsRow, 'id' | 'updated_at'>>;
        Relationships: [
          {
            foreignKeyName: 'workspace_settings_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: true;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          }
        ];
      };
      clients: {
        Row: ClientsRow;
        Insert: Omit<ClientsRow, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>;
        Update: Partial<Omit<ClientsRow, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>>;
        Relationships: [
          {
            foreignKeyName: 'clients_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          }
        ];
      };
      projects: {
        Row: ProjectsRow;
        Insert: Omit<ProjectsRow, 'id' | 'created_at' | 'updated_at' | 'deleted_at' | 'portal_token' | 'portal_token_hash'>;
        Update: Partial<Omit<ProjectsRow, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>>;
        Relationships: [
          {
            foreignKeyName: 'projects_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'projects_client_id_fkey';
            columns: ['client_id'];
            isOneToOne: false;
            referencedRelation: 'clients';
            referencedColumns: ['id'];
          }
        ];
      };
      project_briefs: {
        Row: ProjectBriefsRow;
        Insert: Omit<ProjectBriefsRow, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>;
        Update: Partial<Omit<ProjectBriefsRow, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>>;
        Relationships: [
          {
            foreignKeyName: 'project_briefs_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'project_briefs_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: true;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          }
        ];
      };
      proposals: {
        Row: ProposalsRow;
        Insert: Omit<ProposalsRow, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>;
        Update: Partial<Omit<ProposalsRow, 'id' | 'created_at' | 'updated_at'>>;
        Relationships: [
          {
            foreignKeyName: 'proposals_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'proposals_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: true;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          }
        ];
      };
      proposal_sections: {
        Row: ProposalSectionsRow;
        Insert: Omit<ProposalSectionsRow, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<ProposalSectionsRow, 'id' | 'created_at' | 'updated_at'>>;
        Relationships: [
          {
            foreignKeyName: 'proposal_sections_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'proposal_sections_proposal_id_fkey';
            columns: ['proposal_id'];
            isOneToOne: false;
            referencedRelation: 'proposals';
            referencedColumns: ['id'];
          }
        ];
      };
      contracts: {
        Row: ContractsRow;
        Insert: Omit<ContractsRow, 'id' | 'created_at' | 'updated_at' | 'deleted_at' | 'title' | 'content'> & { title?: string; content?: string };
        Update: Partial<Omit<ContractsRow, 'id' | 'created_at' | 'updated_at'>>;
        Relationships: [
          {
            foreignKeyName: 'contracts_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'contracts_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: true;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          }
        ];
      };
      contract_signatures: {
        Row: ContractSignaturesRow;
        Insert: Omit<ContractSignaturesRow, 'id' | 'created_at'>;
        Update: Partial<Omit<ContractSignaturesRow, 'id' | 'created_at'>>;
        Relationships: [
          {
            foreignKeyName: 'contract_signatures_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'contract_signatures_contract_id_fkey';
            columns: ['contract_id'];
            isOneToOne: true;
            referencedRelation: 'contracts';
            referencedColumns: ['id'];
          }
        ];
      };
      invoices: {
        Row: InvoicesRow;
        Insert: Omit<InvoicesRow, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>;
        Update: Partial<Omit<InvoicesRow, 'id' | 'created_at' | 'updated_at'>>;
        Relationships: [
          {
            foreignKeyName: 'invoices_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'invoices_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          }
        ];
      };
      invoice_items: {
        Row: InvoiceItemsRow;
        Insert: Omit<InvoiceItemsRow, 'id' | 'workspace_id' | 'invoice_id'>;
        Update: Partial<Omit<InvoiceItemsRow, 'id' | 'workspace_id' | 'invoice_id'>>;
        Relationships: [
          {
            foreignKeyName: 'invoice_items_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'invoice_items_invoice_id_fkey';
            columns: ['invoice_id'];
            isOneToOne: false;
            referencedRelation: 'invoices';
            referencedColumns: ['id'];
          }
        ];
      };
      payments: {
        Row: PaymentsRow;
        Insert: Omit<PaymentsRow, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>;
        Update: Partial<Omit<PaymentsRow, 'id' | 'created_at' | 'updated_at' | 'deleted_at'>>;
        Relationships: [
          {
            foreignKeyName: 'payments_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'payments_invoice_id_fkey';
            columns: ['invoice_id'];
            isOneToOne: false;
            referencedRelation: 'invoices';
            referencedColumns: ['id'];
          }
        ];
      };
      payment_requests: {
        Row: PaymentRequestsRow;
        Insert: Omit<PaymentRequestsRow, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<PaymentRequestsRow, 'id' | 'created_at' | 'updated_at'>>;
        Relationships: [
          {
            foreignKeyName: 'payment_requests_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'payment_requests_invoice_id_fkey';
            columns: ['invoice_id'];
            isOneToOne: false;
            referencedRelation: 'invoices';
            referencedColumns: ['id'];
          }
        ];
      };
      payment_attempts: {
        Row: PaymentAttemptsRow;
        Insert: Omit<PaymentAttemptsRow, 'id' | 'attempted_at'>;
        Update: Partial<Omit<PaymentAttemptsRow, 'id' | 'attempted_at'>>;
        Relationships: [
          {
            foreignKeyName: 'payment_attempts_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'payment_attempts_payment_request_id_fkey';
            columns: ['payment_request_id'];
            isOneToOne: false;
            referencedRelation: 'payment_requests';
            referencedColumns: ['id'];
          }
        ];
      };
      payment_verifications: {
        Row: PaymentVerificationsRow;
        Insert: Omit<PaymentVerificationsRow, 'id' | 'verified_at'>;
        Update: Partial<Omit<PaymentVerificationsRow, 'id' | 'verified_at'>>;
        Relationships: [
          {
            foreignKeyName: 'payment_verifications_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'payment_verifications_payment_attempt_id_fkey';
            columns: ['payment_attempt_id'];
            isOneToOne: false;
            referencedRelation: 'payment_attempts';
            referencedColumns: ['id'];
          }
        ];
      };
      payment_receipts: {
        Row: PaymentReceiptsRow;
        Insert: Omit<PaymentReceiptsRow, 'id' | 'issued_at'>;
        Update: Partial<Omit<PaymentReceiptsRow, 'id' | 'issued_at'>>;
        Relationships: [
          {
            foreignKeyName: 'payment_receipts_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'payment_receipts_invoice_id_fkey';
            columns: ['invoice_id'];
            isOneToOne: false;
            referencedRelation: 'invoices';
            referencedColumns: ['id'];
          }
        ];
      };
      payment_audit_logs: {
        Row: PaymentAuditLogsRow;
        Insert: Omit<PaymentAuditLogsRow, 'id' | 'created_at'>;
        Update: Partial<Omit<PaymentAuditLogsRow, 'id' | 'created_at'>>;
        Relationships: [
          {
            foreignKeyName: 'payment_audit_logs_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          }
        ];
      };
      tax_audit_logs: {
        Row: TaxAuditLogsRow;
        Insert: Omit<TaxAuditLogsRow, 'id' | 'created_at'>;
        Update: Partial<Omit<TaxAuditLogsRow, 'id' | 'created_at'>>;
        Relationships: [
          {
            foreignKeyName: 'tax_audit_logs_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          }
        ];
      };
      analytics_events: {
        Row: AnalyticsEventsRow;
        Insert: Omit<AnalyticsEventsRow, 'id' | 'created_at'>;
        Update: Partial<Omit<AnalyticsEventsRow, 'id' | 'created_at'>>;
        Relationships: [];
      };
      deliverables: {
        Row: DeliverablesRow;
        Insert: Omit<DeliverablesRow, 'id' | 'created_at' | 'deleted_at'>;
        Update: Partial<Omit<DeliverablesRow, 'id' | 'created_at'>>;
        Relationships: [
          {
            foreignKeyName: 'deliverables_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'deliverables_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          }
        ];
      };
      file_uploads: {
        Row: FileUploadsRow;
        Insert: Omit<FileUploadsRow, 'id' | 'created_at'>;
        Update: Partial<Omit<FileUploadsRow, 'id' | 'created_at'>>;
        Relationships: [
          {
            foreignKeyName: 'file_uploads_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          }
        ];
      };
      activity_logs: {
        Row: ActivityLogsRow;
        Insert: Omit<ActivityLogsRow, 'id' | 'created_at'>;
        Update: Partial<Omit<ActivityLogsRow, 'id' | 'created_at'>>;
        Relationships: [
          {
            foreignKeyName: 'activity_logs_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          }
        ];
      };
      email_logs: {
        Row: EmailLogsRow;
        Insert: Omit<EmailLogsRow, 'id' | 'created_at'>;
        Update: Partial<Omit<EmailLogsRow, 'id' | 'created_at'>>;
        Relationships: [
          {
            foreignKeyName: 'email_logs_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          }
        ];
      };
      financial_audit_trail: {
        Row: FinancialAuditTrailRow;
        Insert: Omit<FinancialAuditTrailRow, 'id' | 'created_at'>;
        Update: Partial<Omit<FinancialAuditTrailRow, 'id' | 'created_at'>>;
        Relationships: [
          {
            foreignKeyName: 'financial_audit_trail_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          }
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      get_portal_project: {
        Args: {
          token_val: string;
        };
        Returns: ProjectsRow[];
      };
      get_portal_client: {
        Args: {
          token_val: string;
        };
        Returns: ClientsRow[];
      };
      get_portal_settings: {
        Args: {
          token_val: string;
        };
        // F7 (revised): UI-consumed projection; internal preference
        // columns (default_tds_section, preferred_currency, ids,
        // timestamps) are not exposed.
        Returns: {
          company_name: string | null;
          gstin: string | null;
          upi_id: string | null;
          logo_url: string | null;
          state: string | null;
          address: string | null;
          phone: string | null;
          bank_name: string | null;
          bank_account_no: string | null;
          bank_ifsc: string | null;
          is_gst_registered: boolean | null;
          tax_scheme: string | null;
          lut_number: string | null;
        }[];
      };
      get_portal_proposal: {
        Args: {
          token_val: string;
        };
        Returns: ProposalsRow[];
      };
      get_portal_contract: {
        Args: {
          token_val: string;
        };
        Returns: ContractsRow[];
      };
      get_portal_invoices: {
        Args: {
          token_val: string;
        };
        Returns: InvoicesRow[];
      };
      get_portal_invoice_items: {
        Args: {
          token_val: string;
        };
        Returns: InvoiceItemsRow[];
      };
      get_portal_deliverables: {
        Args: {
          token_val: string;
        };
        Returns: DeliverablesRow[];
      };
      submit_portal_signature: {
        Args: {
          token_val: string;
          sig_name: string;
          ip_addr?: string | null;
          sig_image?: string | null;
          sig_type?: string | null;
        };
        Returns: string | null;
      };
      submit_portal_payment: {
        Args: {
          token_val: string;
          invoice_id_val: string;
          amt: number;
          pay_method: string;
          tx_ref: string;
          p_screenshot_url?: string | null;
          p_notes?: string | null;
        };
        Returns: void;
      };
      submit_portal_brief_feedback: {
        Args: {
          token_val: string;
          feedback_val: string;
        };
        Returns: void;
      };
      approve_portal_proposal: {
        Args: {
          token_val: string;
        };
        Returns: void;
      };
      create_invoice_transactional: {
        Args: {
          p_workspace_id: string;
          p_invoice_data: unknown;
          p_invoice_items: unknown;
        };
        Returns: InvoiceTransactionResult;
      };
      verify_payment_transactional: {
        Args: {
          p_workspace_id: string;
          p_invoice_id: string;
          p_payment_id?: string | null;
          p_approve?: boolean;
          p_notes?: string | null;
          p_profile_id?: string | null;
        };
        Returns: VerifyPaymentTransactionResult;
      };
      get_portal_bundle: {
        Args: {
          token_val: string;
        };
        Returns: unknown;
      };
      get_invoice_metrics: {
        Args: {
          p_workspace_id: string;
        };
        Returns: { total_invoiced: number; gst_collected: number; outstanding: number }[];
      };
      get_payment_counts: {
        Args: {
          p_workspace_id: string;
        };
        Returns: unknown;
      };
      update_invoice_draft_transactional: {
        Args: {
          p_workspace_id: string;
          p_invoice_id: string;
          p_invoice_data: unknown;
          p_invoice_items: unknown;
        };
        Returns: unknown;
      };
      reconcile_gateway_payment: {
        Args: {
          p_invoice_id: string;
          p_amount: number;
          p_transaction_id: string;
          p_gateway: string;
          p_metadata?: unknown;
        };
        Returns: unknown;
      };
      consume_edge_rate_limit: {
        Args: {
          p_scope: string;
          p_max_requests: number;
          p_window_seconds: number;
        };
        Returns: { allowed: boolean; retry_after_seconds?: number; window_reset_at?: string }[];
      };
      create_invoice_transactional_service: {
        Args: {
          p_workspace_id: string;
          p_invoice_data: unknown;
          p_invoice_items: unknown;
        };
        Returns: InvoiceTransactionResult;
      };
      get_dashboard_data: {
        Args: {
          p_workspace_id: string;
          p_profile_id?: string;
        };
        Returns: unknown;
      };
    };
    Enums: {
      [_ in never]: never;
    };
  };
};
