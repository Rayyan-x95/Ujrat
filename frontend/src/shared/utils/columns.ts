// Explicit column lists for single-row reads, generated from the live schema
// (@ujrat/shared-types Row types). `select('*')` also returns columns the
// client never renders; these list every column of each Row so selects stay
// assignable to the Row types. Regenerate when the schema changes (the CI
// live DB-types check flags drift).
export const COLUMNS = {
  profiles: 'avatar_url,created_at,deleted_at,email,full_name,id,updated_at',
  projectBriefs: 'attachments,budget,client_feedback,client_feedback_at,created_at,deadline,deleted_at,description,goals,id,project_id,references,status,submitted_at,updated_at,workspace_id',
  clients: 'address,billing_address,company,country,created_at,currency,deleted_at,email,gstin,id,is_sez,name,notes,pan,phone,state,status,updated_at,whatsapp,workspace_id',
  contracts: 'content,created_at,deleted_at,id,introduction,payment_schedule,project_id,scope,status,terms,title,updated_at,workspace_id',
  contractSignatures: 'contract_id,created_at,id,ip_address,signature_date,signature_image,signature_name,signature_type,workspace_id',
  deliverables: 'client_feedback,created_at,deleted_at,description,downloaded_at,file_name,file_size,file_type,file_url,id,name,project_id,status,title,updated_at,uploaded_at,version,workspace_id',
  payments: 'amount,created_at,deleted_at,id,invoice_id,notes,payment_date,payment_method,status,transaction_reference,updated_at,verified_at,verifier_id,workspace_id',
  proposals: 'client_feedback,created_at,deleted_at,deliverables,id,introduction,pricing,project_id,revision_policy,scope,status,terms,timeline,updated_at,workspace_id',
  proposalSections: 'content,created_at,deleted_at,id,proposal_id,sort_order,title,updated_at,workspace_id',
  workspaces: 'created_at,deleted_at,id,name,profile_id,slug,updated_at',
  workspaceSettings: 'address,bank_account_no,bank_branch,bank_ifsc,bank_name,company_name,created_at,default_tds_section,email,gstin,id,invoice_next_number,invoice_prefix,is_gst_registered,logo_url,lut_expiry_date,lut_number,pan,phone,preferred_currency,state,tax_scheme,updated_at,upi_id,workspace_id',
  userFeedback: 'category,created_at,deleted_at,id,message,page_context,profile_id,prompt_week,rating,updated_at,workspace_id',
} as const;
