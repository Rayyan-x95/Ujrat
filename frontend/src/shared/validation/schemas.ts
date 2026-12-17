import { z } from 'zod';
import { SUPPORTED_CURRENCIES, TDS_SECTIONS } from '@/features/invoices/tax/TaxTypes';

const tdsSectionKeys = Object.keys(TDS_SECTIONS) as [string, ...string[]];

export const CurrencyEnum = z.enum(SUPPORTED_CURRENCIES as [string, ...string[]]);
export const TDSSectionEnum = z.enum(tdsSectionKeys);

// Profile & Workspace validations
export const ProfileSchema = z.object({
  email: z.string().email('Invalid email address'),
  full_name: z.string().min(2, 'Name must be at least 2 characters').optional().nullable(),
  avatar_url: z.string().url('Invalid avatar URL').optional().nullable(),
});

export const WorkspaceSettingsSchema = z.object({
  company_name: z.string().min(2, 'Company name is required').optional().nullable(),
  gstin: z.string().regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Invalid Indian GSTIN format').optional().nullable().or(z.string().length(0)),
  bank_name: z.string().min(2, 'Bank name is required').optional().nullable(),
  bank_account_no: z.string().min(8, 'Bank account number is required').optional().nullable(),
  bank_ifsc: z.string().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, 'Invalid IFSC code format').optional().nullable(),
  upi_id: z.string().regex(/^[\w.-]+@[\w.-]+$/, 'Invalid UPI ID format (e.g. name@upi)').optional().nullable(),
  address: z.string().min(5, 'Address must be descriptive').optional().nullable(),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Invalid 10-digit Indian phone number').optional().nullable(),
  logo_url: z.string().optional().nullable().or(z.string().length(0)),
  state: z.string().optional().nullable(),
  is_gst_registered: z.boolean().default(false),
  tax_scheme: z.enum(['regular', 'composition', 'non_gst']).default('regular'),
  lut_number: z.string().optional().nullable(),
  lut_expiry_date: z.string().optional().nullable(),
  default_tds_section: TDSSectionEnum.optional().nullable(),
  preferred_currency: CurrencyEnum.default('INR'),
  // Trailing dash allowed: the DB default is 'INV-' (legacy convention);
  // InvoiceService strips trailing dashes when composing numbers.
  invoice_prefix: z.string().regex(/^[A-Za-z0-9-]{1,10}$/, 'Prefix must be 1-10 letters, digits or dashes').optional().nullable().or(z.string().length(0)),
  invoice_next_number: z.coerce.number().int('Next invoice number must be a whole number').nonnegative('Next invoice number cannot be negative').max(2147483647).optional().nullable(),
});

// Client schema
export const ClientSchema = z.object({
  name: z.string().min(2, 'Client name must be at least 2 characters'),
  company: z.string().optional().nullable(),
  email: z.string().email('Invalid email address'),
  phone: z.string().optional().nullable(),
  whatsapp: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  status: z.enum(['active', 'archived']).default('active'),
  state: z.string().optional().nullable(),
  gstin: z.string().regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Invalid Indian GSTIN format').optional().nullable().or(z.string().length(0)),
  country: z.string().optional().nullable(),
  is_sez: z.boolean().optional(),
  pan: z.string().regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/, 'Invalid PAN format (e.g. ABCDE1234F)').optional().nullable().or(z.string().length(0)),
  billing_address: z.string().optional().nullable(),
  currency: CurrencyEnum.optional().nullable(),
});

// Project schema
export const ProjectSchema = z.object({
  client_id: z.string().uuid('Invalid client identifier'),
  name: z.string().min(2, 'Project name is required'),
  budget: z.coerce.number().nonnegative('Budget cannot be negative'),
  timeline_start: z.string().optional().nullable(),
  timeline_end: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  status: z.enum([
    'lead',
    'proposal',
    'approved',
    'contract_signed',
    'advance_paid',
    'in_progress',
    'delivered',
    'invoice_sent',
    'paid',
    'completed',
    'archived',
  ]).default('lead'),
});

// Project Brief schema
export const BriefSchema = z.object({
  description: z.string().min(10, 'Brief description must be descriptive'),
  goals: z.string().min(10, 'Project goals must be specified'),
  deadline: z.string().optional().nullable(),
  budget: z.coerce.number().nonnegative().optional().nullable(),
  references: z.string().optional().nullable(),
});

export const ProposalDeliverableItemSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, 'Deliverable title is required'),
  description: z.string().optional().nullable(),
  amount: z.coerce.number().nonnegative().optional().nullable(),
});

// Proposal and sections validation
export const ProposalSchema = z.object({
  introduction: z.string().optional().nullable(),
  scope: z.string().optional().nullable(),
  deliverables: z.array(ProposalDeliverableItemSchema).default([]),
  timeline: z.string().optional().nullable(),
  pricing: z.coerce.number().nonnegative('Pricing cannot be negative'),
  terms: z.string().optional().nullable(),
  status: z.enum(['draft', 'sent', 'approved', 'rejected', 'revision_requested']).default('draft'),
  client_feedback: z.string().optional().nullable(),
});

// Contract & signature validation
export const ContractSchema = z.object({
  introduction: z.string().min(10, 'Contract introduction is required'),
  payment_schedule: z.string().optional().nullable(),
  terms: z.string().optional().nullable(),
  status: z.enum(['draft', 'sent', 'signed', 'void']).default('draft'),
});

export const ContractSignatureSchema = z.object({
  signature_name: z.string().min(2, 'Enter your full legal name to sign'),
});

// Invoice validation
export const InvoiceItemSchema = z.object({
  description: z.string().min(1, 'Item description is required'),
  quantity: z.coerce.number().positive('Quantity must be greater than 0'),
  rate: z.coerce.number().nonnegative('Rate cannot be negative'),
  gst_rate: z.coerce.number().nonnegative('GST rate cannot be negative').max(100, 'GST rate cannot exceed 100%'),
  hsn_code: z.string().optional().nullable(),
  sac_code: z.string().optional().nullable(),
  unit: z.string().default('NOS'),
  cess_rate: z.coerce.number().nonnegative().max(100, 'Cess rate cannot exceed 100%').default(0),
  discount_amount: z.coerce.number().nonnegative().default(0),
});

export const SupplyTypeEnum = z.enum(['taxable', 'zero_rated_lut', 'zero_rated_non_lut', 'sez_with_tax', 'sez_without_tax', 'exempt', 'nil_rated']);
export const TaxSchemeEnum = z.enum(['regular', 'composition', 'non_gst']);
export const InvoiceStatusEnum = z.enum(['draft', 'sent', 'viewed', 'pending_verification', 'partially_paid', 'overdue', 'paid', 'cancelled']);

export const InvoiceBaseSchema = z.object({
  // Empty = auto-generate (workspace prefix + next serial). A typed value
  // is honoured exactly and duplicate-checked in InvoiceService.
  invoice_number: z.string().optional().default(''),
  client_id: z.string().min(1, 'Client is required'),
  project_id: z.string().optional().nullable(),
  invoice_date: z.string().min(1, 'Invoice date is required'),
  due_date: z.string().min(1, 'Due date is required'),
  status: InvoiceStatusEnum.default('draft'),
  notes: z.string().optional().nullable(),
  payment_terms: z.string().optional().nullable(),
  gstin: z.string().optional().nullable(),
  prefix: z.string().optional().nullable(),
  items: z.array(InvoiceItemSchema).min(1, 'At least one line item is required'),
  freelancer_gstin: z.string().optional().nullable(),
  client_gstin: z.string().optional().nullable(),
  freelancer_state: z.string().optional().nullable(),
  client_state: z.string().optional().nullable(),
  tds_section: TDSSectionEnum.optional().nullable(),
  tds_rate: z.coerce.number().nonnegative().max(30, 'TDS rate cannot exceed 30%').optional().nullable(),
  currency: CurrencyEnum.default('INR'),
  exchange_rate: z.coerce.number().positive().default(1.0),
  supply_type: SupplyTypeEnum.optional().nullable(),
  tax_scheme: TaxSchemeEnum.optional().nullable(),
  lut_number: z.string().optional().nullable(),
  discount_type: z.enum(['percentage', 'fixed']).default('fixed'),
  discount_scope: z.enum(['before_tax', 'after_tax']).default('before_tax'),
  discount_value: z.coerce.number().nonnegative().optional().nullable(),
  discount_amount: z.coerce.number().nonnegative().default(0),
});

export const InvoiceSchema = InvoiceBaseSchema.superRefine((data, ctx) => {
  const val = data.discount_value ?? data.discount_amount;
  if (data.discount_type === 'percentage' && val > 100) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Percentage discount cannot exceed 100%',
      path: ['discount_value'],
    });
  }
});

// Payment/UTR verification schema — one shared rule with the DB RPCs:
// UPI references are exactly 12 digits, amounts are paise-precise.
export const PaymentSchema = z.object({
  invoice_id: z.string().uuid('Invalid invoice reference'),
  amount: z.coerce.number().positive('Payment amount must be greater than 0')
    .refine(v => Number(v.toFixed(2)) === v, 'Payment amount must have at most 2 decimal places'),
  payment_method: z.string().default('UPI'),
  transaction_reference: z.string().min(4, 'Enter a valid payment transaction ID or UTR number'),
}).superRefine((data, ctx) => {
  if (data.payment_method === 'UPI' && !/^\d{12}$/.test(data.transaction_reference.trim())) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'UPI payments require a 12-digit UTR number',
      path: ['transaction_reference'],
    });
  }
});

export const FeedbackSchema = z.object({
  rating: z.number().int().min(1, 'Select a rating from 1 to 5').max(5),
  category: z.enum(['feature_request', 'bug_report', 'usability', 'billing_gst', 'praise', 'other']),
  message: z
    .string()
    .trim()
    .min(3, 'Please write at least 3 characters')
    .max(2000, 'Feedback must be 2,000 characters or fewer'),
  prompt_week: z.union([z.literal(1), z.literal(2)]).nullable().optional(),
  page_context: z.string().trim().max(120).nullable().optional(),
});
