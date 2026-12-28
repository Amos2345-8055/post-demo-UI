import {
  AlertCircle,
  CheckCircle2,
  GitBranch,
  Grid3x3,
  List,
  Menu,
  Plus,
  RotateCcw,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ApiClientError, api } from './api.ts';
import { DepartmentMatrixView } from './components/DepartmentMatrixView.tsx';
import { EmployeesView } from './components/EmployeesView.tsx';
import { HierarchyTreeView } from './components/HierarchyTreeView.tsx';
import { PostDirectoryView } from './components/PostDirectoryView.tsx';
import { PostFormDrawer } from './components/PostFormDrawer.tsx';
import type {
  EnrichedCompany,
  EnrichedDepartment,
  EnrichedEmployee,
  EnrichedPost,
  PostTreeNode,
} from './types.ts';

type ActiveTab = 'tree' | 'directory' | 'matrix' | 'employees';

const NAV_ITEMS: Array<{ id: ActiveTab; label: string; icon: typeof GitBranch }> = [
  { id: 'tree', label: 'Hierarchy Tree', icon: GitBranch },
  { id: 'directory', label: 'Post Directory', icon: List },
  { id: 'matrix', label: 'Department Matrix', icon: Grid3x3 },
  { id: 'employees', label: 'Employees', icon: Users },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('tree');
  const [companies, setCompanies] = useState<EnrichedCompany[]>([]);
  const [activeCompanyId, setActiveCompanyId] = useState<number>(1);
  const [departments, setDepartments] = useState<EnrichedDepartment[]>([]);
  const [posts, setPosts] = useState<EnrichedPost[]>([]);
  const [tree, setTree] = useState<PostTreeNode[]>([]);
  const [employees, setEmployees] = useState<EnrichedEmployee[]>([]);
  const [selectedPostId, setSelectedPostId] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'create' | 'edit'>('create');
  const [editingPost, setEditingPost] = useState<EnrichedPost | null>(null);
  const [defaultParentId, setDefaultParentId] = useState<number | null>(null);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<EnrichedPost | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Toast feedback
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  }, []);

  const loadWorkspace = useCallback(
    async (companyId: number) => {
      const [companiesRes, depsRes, postsRes, treeRes, empsRes] = await Promise.all([
        api.getCompanies(),
        api.getDepartments(companyId),
        api.getPosts({ companyId }),
        api.getPostTree(companyId),
        api.getEmployees(companyId),
      ]);
      setCompanies(companiesRes.data);
      setDepartments(depsRes.data);
      setPosts(postsRes.data);
      setTree(treeRes.data);
      setEmployees(empsRes.data);
      setSelectedPostId((current) => {
        if (current && postsRes.data.some((p) => p.id === current)) return current;
        return treeRes.data[0]?.id ?? postsRes.data[0]?.id ?? null;
      });
    },
    [],
  );

  useEffect(() => {
    setLoading(true);
    loadWorkspace(activeCompanyId)
      .catch(() => showToast('error', 'Failed to load HRM workspace data from the server.'))
      .finally(() => setLoading(false));
  }, [activeCompanyId, loadWorkspace, showToast]);

  const activeCompany = companies.find((c) => c.id === activeCompanyId);
  const activeTabMeta = NAV_ITEMS.find((i) => i.id === activeTab)!;

  const openCreateRoot = () => {
    setDrawerMode('create');
    setEditingPost(null);
    setDefaultParentId(null);
    setDrawerOpen(true);
  };

  const openCreateChild = (parentId: number) => {
    setDrawerMode('create');
    setEditingPost(null);
    setDefaultParentId(parentId);
    setDrawerOpen(true);
  };

  const openEditPost = (post: EnrichedPost) => {
    setDrawerMode('edit');
    setEditingPost(post);
    setDefaultParentId(post.parentId);
    setDrawerOpen(true);
  };

  const handlePostSaved = async (saved: EnrichedPost) => {
    const targetCompany = saved.companyId;
    setActiveCompanyId(targetCompany);
    await loadWorkspace(targetCompany);
    setSelectedPostId(saved.id);
    showToast(
      'success',
      drawerMode === 'edit'
        ? `Updated "${saved.name}" (Level ${saved.level}) and refreshed hierarchy.`
        : `Created "${saved.name}" at Level ${saved.level}.`,
    );
  };

  const handleToggleStatus = async (post: EnrichedPost) => {
    const nextStatus = post.status === 'active' ? 'inactive' : 'active';
    try {
      await api.updatePost(post.id, {
        companyId: post.companyId,
        name: post.name,
        code: post.code,
        parentId: post.parentId,
        status: nextStatus,
        description: post.description,
        departmentIds: post.departmentIds,
      });
      await loadWorkspace(activeCompanyId);
      showToast('success', `"${post.name}" marked as ${nextStatus}.`);
    } catch (err) {
      showToast('error', err instanceof ApiClientError ? err.message : 'Failed to update status.');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await api.deletePost(deleteTarget.id);
      const removedName = deleteTarget.name;
      setDeleteTarget(null);
      await loadWorkspace(activeCompanyId);
      showToast('success', `Deleted unused post "${removedName}".`);
    } catch (err) {
      setDeleteError(err instanceof ApiClientError ? err.message : 'Could not delete post.');
    } finally {
      setDeleting(false);
    }
  };

  const handleDeactivateInstead = async () => {
    if (!deleteTarget) return;
    await handleToggleStatus(deleteTarget);
    setDeleteTarget(null);
    setDeleteError(null);
  };

  const handleResetDemo = async () => {
    try {
      await api.resetDemo();
      setActiveCompanyId(1);
      await loadWorkspace(1);
      showToast('success', 'Restored initial GreenHeap HRM sample companies and hierarchies.');
    } catch {
      showToast('error', 'Failed to reset sample data.');
    }
  };

  const maxLevel = posts.reduce((m, p) => Math.max(m, p.level), 0);
  const totalMappings = posts.reduce((s, p) => s + p.departmentIds.length, 0);

  return (
    <div className="flex min-h-screen bg-[#F5F6FA] text-[#111827]">
      {/* Mobile overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#111827]/30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[256px] shrink-0 flex-col border-r border-[#E4E7EC] bg-white transition-transform lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-[60px] items-center justify-between border-b border-[#E4E7EC] px-5">
          <a
            href="#tree"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('tree');
            }}
            className="text-[16px] font-bold tracking-tight text-[#4F031B] whitespace-nowrap shrink-0"
          >
            GreenHeap HRM
          </a>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation"
            className="rounded p-1 text-[#6B7280] hover:bg-[#F3F4F6] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Company Switcher */}
        <div className="border-b border-[#E4E7EC] px-4 py-4">
          <label htmlFor="company-switch" className="block text-[11px] font-semibold text-[#6B7280]">
            Active Company
          </label>
          <select
            id="company-switch"
            value={activeCompanyId}
            onChange={(e) => {
              setActiveCompanyId(Number(e.target.value));
              setSelectedPostId(null);
            }}
            className="mt-1.5 w-full rounded-md border border-[#D0D5DD] bg-[#F9FAFB] px-2.5 py-2 text-[13px] font-medium text-[#111827] outline-none transition-colors focus:border-[#690524] focus:bg-white"
          >
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {activeCompany && (
            <p className="mt-1.5 text-[11px] text-[#6B7280] tabular-nums">
              {activeCompany.departmentCount} departments · {activeCompany.postCount} posts
            </p>
          )}
        </div>

        {/* Nav Links */}
        <nav className="flex-1 space-y-0.5 px-3 py-4" aria-label="Workspace sections">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-[13px] font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#FBF2F5] text-[#4F031B]'
                    : 'text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Footer action */}
        <div className="border-t border-[#E4E7EC] px-4 py-3">
          <button
            type="button"
            onClick={handleResetDemo}
            className="flex w-full items-center justify-center gap-2 rounded-md border border-[#E4E7EC] bg-white px-3 py-1.5 text-[12px] font-medium text-[#4B5563] whitespace-nowrap transition-colors hover:bg-[#F5F6FA] hover:text-[#111827]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset sample data
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-20 flex h-[60px] items-center justify-between gap-4 border-b border-[#E4E7EC] bg-white px-5 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#E4E7EC] text-[#374151] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-[14px]">
              <span className="hidden truncate font-medium text-[#690524] sm:inline">
                {activeCompany?.name ?? 'Organization'}
              </span>
              <span className="hidden text-[#D0D5DD] sm:inline" aria-hidden="true">/</span>
              <h1 className="truncate font-semibold text-[#111827]">{activeTabMeta.label}</h1>
            </div>
          </div>

          <button
            type="button"
            onClick={openCreateRoot}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[#690524] px-4 py-2 text-[13px] font-medium text-white whitespace-nowrap transition-colors hover:bg-[#4F031B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#690524]"
          >
            <Plus className="h-4 w-4" />
            New Post
          </button>
        </header>

        {/* Main Content */}
        <main className="flex-1 px-5 py-6 lg:px-8">
          {/* Feedback Banner */}
          {toast && (
            <div
              role="status"
              className={`mb-5 flex items-center justify-between gap-3 rounded-md border px-4 py-2.5 text-[13px] ${
                toast.type === 'success'
                  ? 'border-[#E8CBD4] bg-[#FBF2F5] text-[#4F031B]'
                  : 'border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B]'
              }`}
            >
              <div className="flex items-center gap-2">
                {toast.type === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                )}
                <span>{toast.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label="Dismiss notification"
                className="opacity-70 hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Compact Summary Strip */}
          <div className="mb-6 grid grid-cols-2 divide-y divide-[#E4E7EC] overflow-hidden rounded-lg border border-[#E4E7EC] bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="px-5 py-3.5">
              <div className="text-[12px] text-[#6B7280]">Unique Company Posts</div>
              <div className="mt-1 text-[22px] font-semibold tracking-tight text-[#111827] tabular-nums">
                {posts.length}
              </div>
            </div>
            <div className="px-5 py-3.5">
              <div className="text-[12px] text-[#6B7280]">Hierarchy Depth</div>
              <div className="mt-1 text-[22px] font-semibold tracking-tight text-[#111827] tabular-nums">
                {maxLevel} / 4
              </div>
            </div>
            <div className="px-5 py-3.5">
              <div className="text-[12px] text-[#6B7280]">Department Mappings</div>
              <div className="mt-1 text-[22px] font-semibold tracking-tight text-[#111827] tabular-nums">
                {totalMappings}
              </div>
            </div>
            <div className="px-5 py-3.5">
              <div className="text-[12px] text-[#6B7280]">Assigned Employees</div>
              <div className="mt-1 text-[22px] font-semibold tracking-tight text-[#111827] tabular-nums">
                {employees.length}
              </div>
            </div>
          </div>

          {loading ? (
            <div className="space-y-3 rounded-lg border border-[#E4E7EC] bg-white p-6">
              <div className="h-5 w-48 animate-pulse rounded bg-[#E5E7EB]" />
              <div className="h-12 w-full animate-pulse rounded bg-[#F3F4F6]" />
              <div className="h-12 w-11/12 animate-pulse rounded bg-[#F3F4F6]" />
              <div className="h-12 w-10/12 animate-pulse rounded bg-[#F3F4F6]" />
            </div>
          ) : (
            <>
              {activeTab === 'tree' && (
                <HierarchyTreeView
                  tree={tree}
                  departments={departments}
                  employees={employees}
                  selectedPostId={selectedPostId}
                  onSelectPost={setSelectedPostId}
                  onEditPost={openEditPost}
                  onAddChild={openCreateChild}
                  onAddRoot={openCreateRoot}
                  onDeletePost={(post) => {
                    setDeleteError(null);
                    setDeleteTarget(post);
                  }}
                  onToggleStatus={handleToggleStatus}
                  onOpenMapping={() => setActiveTab('matrix')}
                />
              )}

              {activeTab === 'directory' && (
                <PostDirectoryView
                  posts={posts}
                  departments={departments}
                  onEditPost={openEditPost}
                  onAddChild={openCreateChild}
                  onAddRoot={openCreateRoot}
                  onDeletePost={(post) => {
                    setDeleteError(null);
                    setDeleteTarget(post);
                  }}
                />
              )}

              {activeTab === 'matrix' && (
                <DepartmentMatrixView
                  companyId={activeCompanyId}
                  posts={posts}
                  departments={departments}
                  employees={employees}
                  onUpdated={async (msg) => {
                    await loadWorkspace(activeCompanyId);
                    showToast('success', msg);
                  }}
                  onError={(msg) => showToast('error', msg)}
                />
              )}

              {activeTab === 'employees' && (
                <EmployeesView
                  companyId={activeCompanyId}
                  employees={employees}
                  departments={departments}
                  posts={posts}
                  onUpdated={async (msg) => {
                    await loadWorkspace(activeCompanyId);
                    showToast('success', msg);
                  }}
                  onError={(msg) => showToast('error', msg)}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Create / Edit Post Slide-Over Drawer */}
      <PostFormDrawer
        open={drawerOpen}
        mode={drawerMode}
        companies={companies}
        activeCompanyId={activeCompanyId}
        departments={departments}
        posts={posts}
        editingPost={editingPost}
        defaultParentId={defaultParentId}
        onClose={() => setDrawerOpen(false)}
        onSaved={handlePostSaved}
      />

      {/* Safe Delete Confirmation Dialog */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/30 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
        >
          <div className="w-full max-w-[440px] rounded-lg border border-[#E4E7EC] bg-white p-6 shadow-xl">
            <h2 id="delete-dialog-title" className="text-[16px] font-semibold text-[#111827]">
              Delete &ldquo;{deleteTarget.name}&rdquo;?
            </h2>
            <p className="mt-2 text-[13px] leading-relaxed text-[#4B5563]">
              Deleting is only permitted when a post has no child designations and no assigned employees. Otherwise, set its status to Inactive to preserve historical records.
            </p>

            {deleteError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-md border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2.5 text-[13px] text-[#991B1B]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
                <span>{deleteError}</span>
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setDeleteTarget(null);
                  setDeleteError(null);
                }}
                className="rounded-md border border-[#D0D5DD] bg-white px-3.5 py-2 text-[13px] font-medium text-[#374151] hover:bg-[#F3F4F6]"
              >
                Cancel
              </button>
              {deleteError && deleteTarget.status === 'active' && (
                <button
                  type="button"
                  onClick={handleDeactivateInstead}
                  className="rounded-md border border-[#690524] bg-[#FBF2F5] px-3.5 py-2 text-[13px] font-medium text-[#4F031B] hover:bg-[#F3DCE3]"
                >
                  Deactivate Instead
                </button>
              )}
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDelete}
                className="rounded-md bg-[#DC2626] px-3.5 py-2 text-[13px] font-medium text-white hover:bg-[#B91C1C] disabled:opacity-60"
              >
                {deleting ? 'Checking...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
