// Explicit column lists for single-row reads. `select('*')` also returns
// columns the client never renders (and new DB columns silently ride along);
// these match the generated Row types in @ujrat/shared-types. Update here when
// a column is added and a form must round-trip it.
export const COLUMNS = {
  profiles: 'id,email,full_name,avatar_url,created_at,updated_at,deleted_at',
  projectBriefs:
    'id,workspace_id,project_id,description,goals,deadline,budget,references,attachments,submitted_at,created_at,updated_at,deleted_at',
  clients:
    'id,workspace_id,name,company,email,phone,whatsapp,address,notes,status,state,gstin,pan,billing_address,currency,country,is_sez,created_at,updated_at,deleted_at',
  contracts:
    'id,workspace_id,project_id,title,content,introduction,payment_schedule,terms,status,created_at,updated_at,deleted_at',
  contractSignatures:
    'id,workspace_id,contract_id,signature_name,signature_date,ip_address,created_at',
  deliverables:
    'id,workspace_id,project_id,name,file_url,file_type,file_size,uploaded_at,downloaded_at,created_at,deleted_at',
  payments:
    'id,workspace_id,invoice_id,amount,payment_method,transaction_reference,payment_date,status,verifier_id,verified_at,notes,created_at,updated_at,deleted_at',
  proposals:
    'id,workspace_id,project_id,introduction,scope,deliverables,timeline,pricing,revision_policy,terms,status,client_feedback,created_at,updated_at,deleted_at',
  proposalSections:
    'id,workspace_id,proposal_id,title,content,sort_order,created_at,updated_at,deleted_at',
  workspaces: 'id,profile_id,name,slug,created_at,updated_at,deleted_at',
  workspaceSettings:
    'id,workspace_id,company_name,gstin,bank_name,bank_account_no,bank_ifsc,upi_id,address,phone,logo_url,updated_at,state,is_gst_registered',
} as const;
