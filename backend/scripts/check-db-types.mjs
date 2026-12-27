import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Guards the hand-maintained generated DB types against migration drift:
// current objects must be present and dropped objects must stay absent.
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const types = readFileSync(join(root, 'packages/shared-types/src/database.types.ts'), 'utf8');

const required = [
  'analytics_events:',
  'get_portal_bundle:',
  'get_invoice_metrics:',
  'get_payment_counts:',
  'update_invoice_draft_transactional:',
  'reconcile_gateway_payment:',
  'consume_edge_rate_limit:',
  'freelancer_name?:',
  'client_name?:',
];

const absent = [
  'portal_verifications:',
  'PortalVerificationsRow',
  'generate_portal_verification:',
  'verify_portal_code:',
  'mark_invoice_paid_transactional:',
  'get_next_invoice_serial:',
  'waitlist:',
  'WaitlistRow',
  // Dropped by 20261212151310_cleanup_dead_db_surface.sql (zero callers/writers).
  'create_invoice_transactional_service:',
  // Dropped by 20261227000003_drop_dead_db_surface.sql (zero readers/writers).
  'proposal_sections:',
  'ProposalSectionsRow',
  'tds_certificates:',
  'TdsCertificatesRow',
  'html_escape:',
  'sign_contract_transactional:',
  'get_portal_project:',
  'get_portal_client:',
  'get_portal_settings:',
  'get_portal_proposal:',
  'get_portal_contract:',
  'get_portal_invoices:',
  'get_portal_deliverables:',
  'get_portal_invoice_items:',
  'payment_receipts:',
  'payment_requests:',
  'payment_audit_logs:',
  'tax_audit_logs:',
];

const failures = [];
for (const name of required) {
  if (!types.includes(name)) failures.push(`missing current DB object in types: ${name}`);
}
for (const name of absent) {
  if (types.includes(name)) failures.push(`dropped DB object still in types: ${name}`);
}

if (failures.length > 0) {
  process.stderr.write(`DB type drift detected (${failures.length}):\n`);
  for (const failure of failures) process.stderr.write(`  - ${failure}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write('DB types match the current migration surface.\n');
}
