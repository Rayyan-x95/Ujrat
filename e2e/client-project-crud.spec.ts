import { test, expect } from '@playwright/test';
import { ensureSession, openAsFreelancer, supabase } from './helpers';

test('client and project create, edit, and soft delete lifecycle', async ({ page }) => {
  const session = await ensureSession();
  const stamp = Date.now();
  const clientName = `CRUD Client ${stamp}`;
  const updatedClientName = `${clientName} Updated`;
  const clientEmail = `crud-${stamp}@example.com`;
  const projectName = `CRUD Project ${stamp}`;
  const updatedProjectName = `${projectName} Updated`;

  await openAsFreelancer(page);
  await page.goto('/clients');
  await page.getByRole('button', { name: 'Add Client', exact: true }).click();
  await page.getByLabel('Full Name').fill(clientName);
  await page.getByLabel('Email Address').fill(clientEmail);
  await page.getByLabel('Company Name').fill(`CRUD Co ${stamp}`);
  await page.getByRole('button', { name: 'Register Client', exact: true }).click();

  const clientRow = page.locator('tr', { hasText: clientEmail });
  await expect(clientRow).toContainText(clientName);
  const { data: createdClient, error: createdClientError } = await supabase
    .from('clients')
    .select('id, workspace_id')
    .eq('email', clientEmail)
    .single();
  if (createdClientError) throw createdClientError;
  expect(createdClient).toBeTruthy();
  expect(createdClient.workspace_id).toBeTruthy();

  await clientRow.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByLabel('Full Name').fill(updatedClientName);
  await page.getByRole('button', { name: 'Save Changes', exact: true }).click();
  await expect(page.locator('tr', { hasText: clientEmail })).toContainText(updatedClientName);
  const { data: editedClient, error: editedClientError } = await supabase
    .from('clients')
    .select('name')
    .eq('id', createdClient.id)
    .single();
  if (editedClientError) throw editedClientError;
  expect(editedClient.name).toBe(updatedClientName);

  await page.goto('/projects');
  await page.getByRole('button', { name: 'New Project', exact: true }).click();
  await page.getByLabel('Project Name', { exact: true }).fill(projectName);
  await page.getByLabel('Search clients').fill(updatedClientName);
  await page.waitForTimeout(700);
  await page.getByLabel('Target Client').selectOption(createdClient.id);
  await page.getByLabel('Project Value / Budget (INR)').fill('42000');
  await page.getByRole('button', { name: 'Create Project', exact: true }).click();
  const projectRow = page.locator('tr', { hasText: projectName });
  await expect(projectRow).toBeVisible();
  const { data: createdProject, error: createdProjectError } = await supabase
    .from('projects')
    .select('id, budget')
    .eq('name', projectName)
    .single();
  if (createdProjectError) throw createdProjectError;
  expect(Number(createdProject.budget)).toBe(42000);

  await projectRow.getByText(projectName).click();
  await page.waitForURL('**/projects/*');
  await page.getByRole('navigation', { name: 'Project workflow' }).getByRole('button', { name: /Brief/ }).click();
  await page.getByLabel('Project Description & Scope').fill(`Initial brief for ${projectName}`);
  await page.getByLabel('Key Objectives & Goals').fill('Deliver a working product and measure adoption.');
  await page.getByLabel('Reference links').fill('https://example.com/reference');
  await page.getByRole('button', { name: 'Save Brief', exact: true }).click();
  await page.getByRole('button', { name: 'Update Brief', exact: true }).waitFor();
  const { data: brief, error: briefError } = await supabase
    .from('project_briefs')
    .select('id, description')
    .eq('project_id', createdProject.id)
    .single();
  if (briefError) throw briefError;
  expect(brief.description).toBe(`Initial brief for ${projectName}`);

  await page.getByLabel('Project Description & Scope').fill(`Updated brief for ${projectName}`);
  await page.getByRole('button', { name: 'Update Brief', exact: true }).click();
  await expect.poll(async () => {
    const { data } = await supabase.from('project_briefs').select('description').eq('id', brief.id).single();
    return data?.description;
  }).toBe(`Updated brief for ${projectName}`);

  await page.getByRole('navigation', { name: 'Project workflow' }).getByRole('button', { name: /Proposal/ }).click();
  await page.getByRole('button', { name: 'Import from Brief' }).click();
  expect(await page.getByLabel('Work included').inputValue()).toContain(`Updated brief for ${projectName}`);
  await page.getByLabel('Work included').fill(`Proposal scope: Updated brief for ${projectName}`);
  await page.getByRole('button', { name: 'Save Draft', exact: true }).click();
  await expect(page.getByText('Proposal Draft Saved', { exact: true })).toBeVisible();
  const { data: proposal, error: proposalError } = await supabase
    .from('proposals')
    .select('status, scope')
    .eq('project_id', createdProject.id)
    .is('deleted_at', null)
    .single();
  if (proposalError) throw proposalError;
  expect(proposal.status).toBe('draft');
  expect(proposal.scope).toContain(`Updated brief for ${projectName}`);

  await page.goto('/projects');
  const projectRowAfterDetail = page.locator('tr', { hasText: projectName });

  await projectRowAfterDetail.getByRole('button', { name: `Edit ${projectName}` }).click();
  await page.getByLabel('Project Name', { exact: true }).fill(updatedProjectName);
  await page.getByLabel('Project Value / Budget (INR)').fill('51000');
  await page.getByRole('button', { name: 'Save Changes', exact: true }).click();
  const updatedProjectRow = page.locator('tr', { hasText: updatedProjectName });
  await expect(updatedProjectRow).toBeVisible();
  const { data: editedProject, error: editedProjectError } = await supabase
    .from('projects')
    .select('name, budget')
    .eq('id', createdProject.id)
    .single();
  if (editedProjectError) throw editedProjectError;
  expect(editedProject.name).toBe(updatedProjectName);
  expect(Number(editedProject.budget)).toBe(51000);

  await updatedProjectRow.getByRole('button', { name: `Delete ${updatedProjectName}` }).click();
  await page.getByRole('button', { name: 'Delete Project', exact: true }).click();
  await expect(page.locator('tr', { hasText: updatedProjectName })).toHaveCount(0);
  // RLS intentionally hides soft-deleted rows from the normal user session.
  const { data: deletedProject, error: deletedProjectError } = await supabase
    .from('projects')
    .select('deleted_at')
    .eq('id', createdProject.id)
    .maybeSingle();
  if (deletedProjectError) throw deletedProjectError;
  expect(deletedProject).toBeNull();

  await page.goto('/clients');
  const updatedClientRow = page.locator('tr', { hasText: clientEmail });
  await updatedClientRow.getByRole('button', { name: 'Archive', exact: true }).click();
  await page.getByRole('button', { name: 'Archive Client', exact: true }).click();
  await expect(page.locator('tr', { hasText: clientEmail })).toHaveCount(0);
  const { data: deletedClient, error: deletedClientError } = await supabase
    .from('clients')
    .select('deleted_at')
    .eq('id', createdClient.id)
    .maybeSingle();
  if (deletedClientError) throw deletedClientError;
  expect(deletedClient).toBeNull();
});
