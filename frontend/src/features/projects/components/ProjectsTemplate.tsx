import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { ColumnDef } from '@/shared/ui/Table';
import Table, { PaginationFooter } from '@/shared/ui/Table';
import { ProjectStatusBadge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { Avatar } from '@/shared/ui/Containers';
import { ProgressBar, LoadErrorCard } from '@/shared/ui/Feedback';
import { Dialog } from '@/shared/ui/Dialog';
import { Input, Select, CurrencyInput } from '@/shared/ui/Input';
import { PageHeader } from '@/shared/ui/PageHeader';
import { useProjects } from '@/features/projects';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { useClients } from '@/features/clients';
import { PROJECT_PROGRESS } from '@/features/projects/workflowProgress';
import { formatCurrency } from '@/shared/utils/currency';
import type { ProjectWithClient, ProjectStatus } from '@/shared/types';
import { Plus, Calendar1 as Calendar, ArrowRight, FolderClosed, Users, AlertCircle, Briefcase, Pencil, Trash2 } from 'lucide-react';

interface ProjectsTemplateProps {
  workspaceId: string;
  profileId: string;
  onSelectProject: (projectId: string) => void;
  addToast: (type: 'success' | 'info' | 'warning' | 'error', message: string, desc?: string) => void;
}

export const ProjectsTemplate: React.FC<ProjectsTemplateProps> = ({
  workspaceId,
  profileId,
  onSelectProject,
  addToast,
}) => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search);
  const [sort, setSort] = useState<{ key: string | null; dir: 'asc' | 'desc' | null }>({ key: null, dir: null });
  const { projects, projectsResult, isLoading, error, refetch, addProject, editProject, removeProject } = useProjects(workspaceId, profileId, {
    page,
    search: debouncedSearch,
    sortBy: sort.key ?? undefined,
    sortOrder: sort.dir ?? undefined,
  });
  const [showAdd, setShowAdd] = useState(false);
  const [clientSearch, setClientSearch] = useState('');
  const debouncedClientSearch = useDebouncedValue(clientSearch);
  // Count-only query (pageSize 1) drives the empty-state decision; the
  // picker list itself loads pageSize 50 only while the dialog is open, so
  // the projects page never downloads up to 1000 clients on mount.
  const { clientsResult: clientsCountResult, isLoading: clientsLoading } = useClients(workspaceId, profileId, { pageSize: 1 });
  const { clients, isLoading: pickerLoading } = useClients(workspaceId, profileId, { pageSize: 50, search: debouncedClientSearch || undefined, enabled: showAdd });
  const hasClients = (clientsCountResult?.total ?? 0) > 0;

  // Deleting the last row of the last page shrinks totalPages; clamp back
  // into range instead of stranding the user on an empty page.
  useEffect(() => {
    if (projectsResult && projectsResult.totalPages > 0 && page > projectsResult.totalPages) {
      setPage(projectsResult.totalPages);
    }
  }, [projectsResult, page]);

  const [projectToEdit, setProjectToEdit] = useState<ProjectWithClient | null>(null);
  const [projectToDelete, setProjectToDelete] = useState<ProjectWithClient | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (searchParams.get('create') === 'true') {
      setShowAdd(true);
      const next = new URLSearchParams(searchParams);
      next.delete('create');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);
  const [name, setName] = useState('');
  const [clientId, setClientId] = useState('');
  const [budget, setBudget] = useState('0');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [nameError, setNameError] = useState('');
  const [clientError, setClientError] = useState('');

  const handleAddProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !clientId) {
      if (!name.trim()) setNameError('Project name is required.');
      if (!clientId) setClientError('Client selection is required.');
      addToast('warning', 'Validation Warning', 'Project Name and Client selection are required.');
      return;
    }
    setNameError('');
    setClientError('');

    try {
      setSubmitting(true);
      if (projectToEdit) {
        await editProject({
          id: projectToEdit.id,
          name,
          client_id: clientId,
          budget: Number.parseFloat(budget) || 0,
          timeline_start: startDate || null,
          timeline_end: endDate || null,
        });
        addToast('success', 'Project Updated', `${name} has been updated.`);
        setProjectToEdit(null);
      } else {
        await addProject({
          name,
          client_id: clientId,
          budget: Number.parseFloat(budget) || 0,
          timeline_start: startDate || null,
          timeline_end: endDate || null,
          notes: '',
          status: 'lead',
          // Required keys in the live schema's Insert type (nullable, no default).
          description: null,
          portal_token_expires_at: null,
          portal_token_prev_expires_at: null,
          portal_token_prev_hash: null,
        });
        addToast('success', 'Project Created', `${name} project added to pipeline.`);
      }
      setShowAdd(false);

      // Reset
      setName('');
      setClientId('');
      setBudget('0');
      setStartDate('');
      setEndDate('');
    } catch (err: any) {
      console.error('[ProjectsTemplate] Create project failed:', err?.message || err);
      addToast('error', 'Creation Failed', err?.message || 'Failed to create project');
    } finally {
      setSubmitting(false);
    }
  };

  const startEditProject = (row: ProjectWithClient) => {
    setProjectToEdit(row);
    setName(row.name || '');
    setClientId(row.client_id || '');
    setBudget(String(row.budget ?? 0));
    setStartDate(row.timeline_start || '');
    setEndDate(row.timeline_end || '');
    setShowAdd(true);
  };

  const confirmDelete = async () => {
    if (!projectToDelete) return;
    try {
      setDeleting(true);
      await removeProject(projectToDelete.id);
      addToast('info', 'Project Deleted', `${projectToDelete.name} has been deleted.`);
      setProjectToDelete(null);
    } catch (e: any) {
      addToast('error', 'Delete Failed', e?.message || 'Failed to delete project');
    } finally {
      setDeleting(false);
    }
  };

  const columns: ColumnDef<ProjectWithClient>[] = React.useMemo(() => [
    {
      key: 'name',
      header: 'Project Pipeline',
      sortable: true,
      render: row => (
        <button
          type="button"
          className="flex w-full items-center gap-3 cursor-pointer group py-0.5 text-left bg-transparent border-0"
          onClick={() => onSelectProject(row.id)}
        >
          <div className="h-8.5 w-8.5 rounded-lg bg-primary-subtle border border-primary/15 flex items-center justify-center group-hover:bg-primary-muted transition-colors shrink-0">
            <FolderClosed className="h-4 w-4 text-primary" strokeWidth={1.85} />
          </div>
          <div className="min-w-0 max-w-[165px] xl:max-w-[195px]">
            <p className="font-display text-[13.5px] font-semibold text-foreground group-hover:text-primary transition-colors m-0 truncate">{row.name}</p>
            <p className="font-mono text-[11px] text-muted-foreground m-0 flex items-center gap-1 mt-0.5 select-none">
              <Calendar className="h-3 w-3 shrink-0" />
              <span className="truncate">{row.timeline_end ? `Due ${new Date(row.timeline_end).toLocaleDateString('en-IN')}` : 'Open timeline'}</span>
            </p>
          </div>
        </button>
      ),
    },
    {
      key: 'client',
      header: 'Linked Client',
      render: row => {
        const clientName = row.clients?.name || 'Unknown Client';
        return (
          <div className="flex items-center gap-2 max-w-[135px] xl:max-w-[165px]">
            <Avatar name={clientName} size="sm" />
            <span className="text-small text-foreground/80 font-medium truncate">{clientName}</span>
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Workflow Status',
      render: row => <ProjectStatusBadge status={row.status} />
    },
    {
      key: 'budget',
      header: 'Project Value',
      align: 'right',
      sortable: true,
      render: row => (
        <span className="font-mono tabular-amount font-semibold text-[13px] text-foreground">
          {formatCurrency(row.budget ?? 0)}
        </span>
      )
    },
    {
      key: 'progress',
      header: 'Progress',
      render: row => {
        // Single source of truth (shared with ProjectDetailsTemplate).
        const val = PROJECT_PROGRESS[row.status as ProjectStatus] ?? 0;
        return (
          <div className="w-24 select-none">
            <ProgressBar
              value={val}
              showPercent
              variant={val === 100 ? 'success' : 'default'}
            />
          </div>
        );
      },
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: row => (
        <div className="flex gap-1 justify-end items-center whitespace-nowrap">
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => startEditProject(row)}
            aria-label={`Edit ${row.name}`}
            title="Edit project"
            className="px-2 text-muted-foreground hover:text-foreground hover:bg-surface-raised/70"
            icon={<Pencil className="h-3.5 w-3.5" />}
          />
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => onSelectProject(row.id)}
            iconRight={<ArrowRight className="h-3 w-3" />}
          >
            Open
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => setProjectToDelete(row)}
            aria-label={`Delete ${row.name}`}
            title="Delete project"
            className="px-2 text-muted-foreground hover:text-destructive hover:bg-destructive-subtle"
            icon={<Trash2 className="h-3.5 w-3.5" />}
          />
        </div>
      ),
    },
  ], [onSelectProject]);

  const clientOptions = React.useMemo(() => {
    const options = [
      { value: '', label: pickerLoading ? 'Loading clients…' : clients.length === 0 ? 'No clients found' : 'Select a linked client' },
      ...clients.map(c => ({ value: c.id, label: c.company ? `${c.name} (${c.company})` : c.name })),
    ];
    // Editing: the project's current client must stay selectable even when
    // it falls outside the picker's first page.
    if (projectToEdit && !clients.some(c => c.id === projectToEdit.client_id)) {
      const current = projectToEdit.clients;
      options.push({
        value: projectToEdit.client_id,
        label: current?.company ? `${current.name} (${current.company})` : (current?.name ?? 'Current client'),
      });
    }
    return options;
  }, [clients, pickerLoading, projectToEdit]);

  if (error && !isLoading) {
    return (
      <div className="space-y-6.5 animate-slide-up">
        <PageHeader
          title="Projects"
          description="Projects could not be loaded."
        />
        <LoadErrorCard
          title="Failed to Load Projects"
          message={error instanceof Error ? error.message : 'An error occurred while fetching your projects. Please try again.'}
          onRetry={() => refetch?.()}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6.5 animate-slide-up">
      <PageHeader
        title="Projects"
        description={isLoading ? 'Loading pipeline...' : `${projectsResult?.total ?? projects.length} project pipeline${(projectsResult?.total ?? projects.length) === 1 ? '' : 's'} active`}
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={() => setShowAdd(true)}
            icon={<Plus className="h-4 w-4" />}
          >
            New Project
          </Button>
        }
      />

      {!isLoading && projects.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 rounded-xl border border-border bg-card shadow-xs divide-y sm:divide-y-0 sm:divide-x divide-border-subtle">
          <div className="px-4.5 py-3">
            <p className="text-[11.5px] font-medium text-muted-foreground m-0">Total Pipelines</p>
            <p className="font-mono tabular-amount text-[18px] font-semibold text-foreground mt-0.5 m-0">
              {projectsResult?.total ?? projects.length}
            </p>
          </div>
          <div className="px-4.5 py-3">
            <p className="text-[11.5px] font-medium text-muted-foreground m-0">In Execution / Signed (this page)</p>
            <p className="font-mono tabular-amount text-[18px] font-semibold text-primary mt-0.5 m-0">
              {projects.filter((p) => p.status === 'active' || p.status === 'contract_signed' || p.status === 'delivered').length}
            </p>
          </div>
          <div className="px-4.5 py-3">
            <p className="text-[11.5px] font-medium text-muted-foreground m-0">Page Contract Value</p>
            <p className="font-mono tabular-amount text-[18px] font-semibold text-foreground mt-0.5 m-0">
              {formatCurrency(projects.reduce((acc, p) => acc + (Number(p.budget) || 0), 0))}
            </p>
          </div>
        </div>
      )}

      <Table<ProjectWithClient>
        columns={columns}
        data={projects}
        keyField="id"
        searchable
        search={search}
        onSearchChange={(value) => { setSearch(value); setPage(1); }}
        sortKey={sort.key}
        sortDir={sort.dir}
        onSortChange={(key, dir) => { setSort({ key, dir }); setPage(1); }}
        totalCount={projectsResult?.total}
        searchPlaceholder="Search project name..."
        emptyState={{
          icon: <Briefcase className="h-5 w-5" />,
          title: "No Active Projects Yet",
          description: "Initialize your first project pipeline to manage briefs, send digital proposals, execute contracts, and issue GST invoices.",
          action: !hasClients && !clientsLoading ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => void navigate('/clients')}
              icon={<Users className="h-4 w-4" />}
            >
              Add Client First
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setShowAdd(true)}
              icon={<Plus className="h-4 w-4" />}
            >
              Create First Project
            </Button>
          ),
          tips: [
            "Projects follow a sequential pipeline: Lead → Proposal → Contract → Delivered → Settled.",
            "Client portals automatically sync with project status updates.",
            "Deliverables are stored in an escrow vault until payment invoices clear."
          ]
        }}
        loading={isLoading}
      />

      <PaginationFooter page={page} totalPages={projectsResult?.totalPages ?? 0} onPage={setPage} />

      <Dialog open={showAdd} onClose={() => { setShowAdd(false); setProjectToEdit(null); }} title={projectToEdit ? 'Edit Project' : 'Initialize New Project Pipeline'} size="md">
        <form onSubmit={handleAddProject} className="space-y-4 pt-2">
          {!hasClients && !clientsLoading && (
            <div className="p-3.5 border border-warning/30 bg-warning/5 rounded-lg flex items-start gap-3 text-small">
              <AlertCircle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
              <div className="flex flex-col gap-1 items-start">
                <p className="font-semibold text-foreground m-0">No clients registered in workspace</p>
                <p className="text-muted-foreground m-0 text-[12px]">Projects must be linked to a client contact. Add a client first before initializing a project pipeline.</p>
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  className="mt-2"
                  onClick={() => { setShowAdd(false); void navigate('/clients'); }}
                  icon={<Users className="h-3.5 w-3.5" />}
                >
                  Go to Clients
                </Button>
              </div>
            </div>
          )}

          <Input label="Project Name" placeholder="E.g., Brand Strategy & React App" value={name} onChange={e => { setName(e.target.value); setNameError(''); }} error={nameError} required />

          <Input label="Search clients" placeholder="Type to filter the client list" value={clientSearch} onChange={e => setClientSearch(e.target.value)} />

          <Select
            label="Target Client"
            options={clientOptions}
            value={clientId}
            onChange={e => { setClientId(e.target.value); setClientError(''); }}
            error={clientError}
            disabled={pickerLoading || clients.length === 0}
            required
          />

          <CurrencyInput label="Project Value / Budget (INR)" value={budget} onChange={e => setBudget(e.target.value)} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Timeline Start Date" type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
            <Input label="Timeline End Date" type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-4 mt-2">
            <Button variant="ghost" size="sm" onClick={() => { setShowAdd(false); setProjectToEdit(null); }} type="button">Cancel</Button>
            <Button variant="primary" size="sm" type="submit" loading={submitting} disabled={pickerLoading || !hasClients}>{projectToEdit ? 'Save Changes' : 'Create Project'}</Button>
          </div>
        </form>
      </Dialog>

      {/* Confirmation Dialog for Deleting Project */}
      <Dialog
        open={!!projectToDelete}
        onClose={() => setProjectToDelete(null)}
        title="Delete Project"
        size="sm"
      >
        <div className="space-y-4 pt-1">
          <p className="text-small text-muted-foreground leading-relaxed">
            Delete <strong className="text-foreground">{projectToDelete?.name}</strong>? The project (and its brief, proposal, contract, and deliverables) will be removed from your workspace. Issued invoices are kept.
          </p>
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button variant="ghost" size="sm" onClick={() => setProjectToDelete(null)} type="button">
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={confirmDelete} loading={deleting}>
              Delete Project
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
};
