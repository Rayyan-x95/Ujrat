import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const BACKEND = existsSync(path.join(ROOT, 'backend/supabase/migrations'))
  ? path.join(ROOT, 'backend/supabase/migrations')
  : path.join(ROOT, '../backend/supabase/migrations');
const SRC = existsSync(path.join(ROOT, 'src/features/portal'))
  ? path.join(ROOT, 'src')
  : path.join(ROOT, '../frontend/src');

const SQL = readFileSync(path.join(BACKEND, '20261212000004_mark_portal_invoices_viewed.sql'), 'utf8');

describe('mark_portal_invoices_viewed', () => {
  it('flips sent invoices to viewed only for a live portal token', () => {
    expect(SQL).toContain("status = 'viewed'");
    expect(SQL).toContain("status = 'sent'");
    expect(SQL).toContain('portal_token_is_live');
    expect(SQL).toContain('portal_token_prev_hash');
    expect(SQL).toMatch(/GRANT EXECUTE ON FUNCTION public\.mark_portal_invoices_viewed\(text\) TO anon/);
  });

  it('portal repository marks viewed best-effort after bundle load', () => {
    const repo = readFileSync(path.join(SRC, 'features/portal/repositories/PortalRepository.ts'), 'utf8');
    expect(repo).toContain("supabase.rpc('mark_portal_invoices_viewed'");
  });

  it('freelancer project page surfaces portal view stats', () => {
    const repo = readFileSync(path.join(SRC, 'features/projects/repositories/ProjectRepository.ts'), 'utf8');
    expect(repo).toContain("getPortalViewStats");
    expect(repo).toContain("'portal_view'");
    const tpl = readFileSync(path.join(SRC, 'features/projects/components/ProjectDetailsTemplate.tsx'), 'utf8');
    expect(tpl).toContain('Client portal viewed');
  });
});
