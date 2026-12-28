import { AlertCircle, X } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ApiClientError, api } from '../api.ts';
import type { EnrichedCompany, EnrichedDepartment, EnrichedPost, PostStatus } from '../types.ts';

interface PostFormDrawerProps {
  open: boolean;
  mode: 'create' | 'edit';
  companies: EnrichedCompany[];
  activeCompanyId: number;
  departments: EnrichedDepartment[];
  posts: EnrichedPost[];
  editingPost?: EnrichedPost | null;
  defaultParentId?: number | null;
  onClose: () => void;
  onSaved: (post: EnrichedPost) => void;
}

export function PostFormDrawer({
  open,
  mode,
  companies,
  activeCompanyId,
  departments,
  posts,
  editingPost,
  defaultParentId = null,
  onClose,
  onSaved,
}: PostFormDrawerProps) {
  const [companyId, setCompanyId] = useState<number>(activeCompanyId);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [parentId, setParentId] = useState<number | null>(null);
  const [status, setStatus] = useState<PostStatus>('active');
  const [description, setDescription] = useState('');
  const [departmentIds, setDepartmentIds] = useState<number[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorField, setErrorField] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrorMessage(null);
    setErrorField(null);
    setErrorCode(null);

    if (mode === 'edit' && editingPost) {
      setCompanyId(editingPost.companyId);
      setName(editingPost.name);
      setCode(editingPost.code);
      setParentId(editingPost.parentId);
      setStatus(editingPost.status);
      setDescription(editingPost.description);
      setDepartmentIds(editingPost.departmentIds);
    } else {
      setCompanyId(activeCompanyId);
      setName('');
      setCode('');
      setParentId(defaultParentId ?? null);
      setStatus('active');
      setDescription('');
      setDepartmentIds([]);
    }
  }, [open, mode, editingPost, activeCompanyId, defaultParentId]);

  const companyLocked =
    mode === 'edit' &&
    Boolean(
      editingPost &&
        (editingPost.childCount > 0 ||
          editingPost.employeeCount > 0 ||
          editingPost.departmentIds.length > 0),
    );

  // Departments strictly scoped to the selected company
  const availableDepartments = useMemo(
    () => departments.filter((d) => d.companyId === companyId),
    [departments, companyId],
  );

  // Candidate parent posts in the same company
  const candidateParents = useMemo(() => {
    const blocked = new Set(mode === 'edit' && editingPost ? editingPost.blockedParentIds : []);
    return posts
      .filter((p) => p.companyId === companyId)
      .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name))
      .map((p) => {
        const isCycle = blocked.has(p.id);
        const tooDeep = p.level >= 4;
        return {
          post: p,
          disabled: isCycle || tooDeep,
          reason: isCycle
            ? p.id === editingPost?.id
              ? 'self'
              : 'descendant — would create a cycle'
            : tooDeep
              ? 'Level 4 max depth'
              : null,
        };
      });
  }, [posts, companyId, mode, editingPost]);

  // Automatic hierarchy level calculation preview
  const computedLevel = useMemo(() => {
    if (parentId === null) return 1;
    const parent = posts.find((p) => p.id === parentId);
    return parent ? Math.min(parent.level + 1, 5) : 1;
  }, [parentId, posts]);

  const toggleDepartment = (depId: number) => {
    setDepartmentIds((prev) =>
      prev.includes(depId) ? prev.filter((id) => id !== depId) : [...prev, depId],
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setErrorField(null);
    setErrorCode(null);
    setSubmitting(true);

    try {
      const payload = {
        companyId,
        name: name.trim(),
        code: code.trim() || undefined,
        parentId,
        status,
        description: description.trim(),
        departmentIds,
      };
      const res =
        mode === 'edit' && editingPost
          ? await api.updatePost(editingPost.id, payload)
          : await api.createPost(payload);
      onSaved(res.data);
      onClose();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
        setErrorField(err.field ?? null);
        setErrorCode(err.code);
      } else {
        setErrorMessage('Could not save post. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#111827]/25 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-drawer-title"
    >
      <div className="flex h-full w-full max-w-[500px] flex-col border-l border-[#E4E7EC] bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E4E7EC] px-6 py-4">
          <div>
            <h2 id="post-drawer-title" className="text-[17px] font-semibold text-[#111827]">
              {mode === 'edit' ? `Edit ${editingPost?.name}` : 'Create Post'}
            </h2>
            <p className="mt-0.5 text-[12px] text-[#6B7280]">
              Define once per company and reuse across multiple departments.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="flex h-9 w-9 items-center justify-center rounded-md text-[#6B7280] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827] focus-visible:outline-2 focus-visible:outline-[#690524]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-md border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-3 text-[13px] text-[#991B1B]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
                <div>
                  <p className="font-medium">{errorMessage}</p>
                  {errorCode && (
                    <p className="mt-1 font-mono text-[11px] text-[#B91C1C]">Rule code: {errorCode}</p>
                  )}
                </div>
              </div>
            )}

            {/* Company */}
            <div>
              <label htmlFor="post-company" className="block text-[13px] font-medium text-[#111827]">
                Company
              </label>
              <select
                id="post-company"
                value={companyId}
                disabled={companyLocked}
                onChange={(e) => {
                  setCompanyId(Number(e.target.value));
                  setParentId(null);
                  setDepartmentIds([]);
                }}
                className="mt-1.5 w-full rounded-md border border-[#D0D5DD] bg-white px-3 py-2 text-[14px] text-[#111827] outline-none transition-colors focus:border-[#690524] focus:ring-2 focus:ring-[#690524]/15 disabled:cursor-not-allowed disabled:bg-[#F3F4F6] disabled:text-[#6B7280]"
              >
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {companyLocked && (
                <p className="mt-1 text-[12px] text-[#6B7280]">
                  Locked to protect existing child posts, department mappings, or employee assignments.
                </p>
              )}
            </div>

            {/* Name & Short Code */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label htmlFor="post-name" className="block text-[13px] font-medium text-[#111827]">
                  Post Name
                </label>
                <input
                  id="post-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Regional Manager"
                  className={`mt-1.5 w-full rounded-md border bg-white px-3 py-2 text-[14px] text-[#111827] outline-none transition-colors focus:border-[#690524] focus:ring-2 focus:ring-[#690524]/15 ${
                    errorField === 'name' ? 'border-[#DC2626]' : 'border-[#D0D5DD]'
                  }`}
                />
              </div>
              <div>
                <label htmlFor="post-code" className="block text-[13px] font-medium text-[#111827]">
                  Code
                </label>
                <input
                  id="post-code"
                  type="text"
                  maxLength={10}
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="Auto"
                  className="mt-1.5 w-full rounded-md border border-[#D0D5DD] bg-white px-3 py-2 font-mono text-[13px] text-[#111827] uppercase outline-none transition-colors focus:border-[#690524] focus:ring-2 focus:ring-[#690524]/15"
                />
              </div>
            </div>

            {/* Parent Post & Auto Level */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label htmlFor="post-parent" className="block text-[13px] font-medium text-[#111827]">
                  Parent Post
                </label>
                <select
                  id="post-parent"
                  value={parentId === null ? '' : String(parentId)}
                  onChange={(e) => setParentId(e.target.value === '' ? null : Number(e.target.value))}
                  className={`mt-1.5 w-full rounded-md border bg-white px-3 py-2 text-[14px] text-[#111827] outline-none transition-colors focus:border-[#690524] focus:ring-2 focus:ring-[#690524]/15 ${
                    errorField === 'parentId' ? 'border-[#DC2626]' : 'border-[#D0D5DD]'
                  }`}
                >
                  <option value="">None (Root — Level 1)</option>
                  {candidateParents.map(({ post, disabled, reason }) => (
                    <option key={post.id} value={String(post.id)} disabled={disabled}>
                      {'— '.repeat(Math.max(0, post.level - 1))}
                      {post.name} (L{post.level}){reason ? ` — ${reason}` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <span className="block text-[13px] font-medium text-[#111827]">Hierarchy Level</span>
                <div
                  className={`mt-1.5 flex h-[40px] items-center justify-between rounded-md border px-3 font-mono text-[13px] tabular-nums ${
                    computedLevel > 4
                      ? 'border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B]'
                      : 'border-[#E4E7EC] bg-[#F5F6FA] text-[#111827]'
                  }`}
                >
                  <span className="font-semibold">Level {computedLevel}</span>
                  <span className="text-[11px] text-[#6B7280]">{parentId === null ? 'Root' : 'Auto'}</span>
                </div>
              </div>
            </div>
            <p className="-mt-3 text-[12px] text-[#6B7280]">
              Level is calculated automatically by the server from the parent chain (maximum 4 levels).
            </p>

            {/* Status */}
            <div>
              <span className="block text-[13px] font-medium text-[#111827]">Status</span>
              <div className="mt-1.5 inline-flex rounded-md border border-[#E4E7EC] bg-[#F5F6FA] p-1">
                {(['active', 'inactive'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setStatus(option)}
                    className={`rounded px-4 py-1.5 text-[13px] font-medium whitespace-nowrap transition-colors ${
                      status === option
                        ? 'bg-white text-[#111827] shadow-xs'
                        : 'text-[#6B7280] hover:text-[#111827]'
                    }`}
                  >
                    {option === 'active' ? 'Active' : 'Inactive'}
                  </button>
                ))}
              </div>
            </div>

            {/* Department Mapping (Company-wide reuse) */}
            <div>
              <div className="flex items-baseline justify-between">
                <span className="text-[13px] font-medium text-[#111827]">Mapped Departments</span>
                <span className="text-[12px] text-[#6B7280] tabular-nums">
                  {departmentIds.length} of {availableDepartments.length} selected
                </span>
              </div>
              <p className="mt-0.5 text-[12px] text-[#6B7280]">
                Select multiple departments to reuse this single designation without creating duplicates.
              </p>
              <div className="mt-2.5 divide-y divide-[#E4E7EC] rounded-md border border-[#E4E7EC] bg-white">
                {availableDepartments.length === 0 ? (
                  <p className="px-3.5 py-3 text-[13px] text-[#6B7280]">
                    No departments exist in this company yet.
                  </p>
                ) : (
                  availableDepartments.map((dep) => {
                    const checked = departmentIds.includes(dep.id);
                    return (
                      <label
                        key={dep.id}
                        className="flex cursor-pointer items-center justify-between px-3.5 py-2.5 transition-colors hover:bg-[#F5F6FA]"
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleDepartment(dep.id)}
                            className="h-4 w-4 rounded border-[#D0D5DD] text-[#690524] accent-[#690524]"
                          />
                          <span className="text-[13px] font-medium text-[#111827]">{dep.name}</span>
                        </div>
                        <span className="font-mono text-[11px] text-[#6B7280]">{dep.code}</span>
                      </label>
                    );
                  })
                )}
              </div>
            </div>

            {/* Description */}
            <div>
              <label htmlFor="post-desc" className="block text-[13px] font-medium text-[#111827]">
                Description
              </label>
              <textarea
                id="post-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Role responsibilities and reporting scope..."
                className="mt-1.5 w-full resize-none rounded-md border border-[#D0D5DD] bg-white px-3 py-2 text-[14px] text-[#111827] outline-none transition-colors focus:border-[#690524] focus:ring-2 focus:ring-[#690524]/15"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2.5 border-t border-[#E4E7EC] bg-[#F5F6FA] px-6 py-3.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#D0D5DD] bg-white px-4 py-2 text-[13px] font-medium text-[#374151] whitespace-nowrap transition-colors hover:bg-[#F3F4F6]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-[#690524] px-4 py-2 text-[13px] font-medium text-white whitespace-nowrap transition-colors hover:bg-[#4F031B] disabled:opacity-60"
            >
              {submitting ? 'Saving...' : mode === 'edit' ? 'Save Changes' : 'Create Post'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
