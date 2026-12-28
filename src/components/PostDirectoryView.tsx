import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { EnrichedDepartment, EnrichedPost } from '../types.ts';

interface PostDirectoryViewProps {
  posts: EnrichedPost[];
  departments: EnrichedDepartment[];
  onEditPost: (post: EnrichedPost) => void;
  onAddChild: (parentId: number) => void;
  onAddRoot: () => void;
  onDeletePost: (post: EnrichedPost) => void;
}

export function PostDirectoryView({
  posts,
  departments,
  onEditPost,
  onAddChild,
  onAddRoot,
  onDeletePost,
}: PostDirectoryViewProps) {
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [levelFilter, setLevelFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((p) => {
      if (departmentFilter !== 'all' && !p.departmentIds.includes(Number(departmentFilter))) {
        return false;
      }
      if (levelFilter !== 'all' && p.level !== Number(levelFilter)) {
        return false;
      }
      if (statusFilter !== 'all' && p.status !== statusFilter) {
        return false;
      }
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.code.toLowerCase().includes(q) &&
        !(p.parentName ?? '').toLowerCase().includes(q) &&
        !p.departments.some((d) => d.name.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [posts, search, departmentFilter, levelFilter, statusFilter]);

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1 max-w-[300px]">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search post, code, parent, or department..."
              className="w-full rounded-md border border-[#D0D5DD] bg-white py-1.5 pr-3 pl-8 text-[13px] text-[#111827] outline-none focus:border-[#690524] focus:ring-2 focus:ring-[#690524]/15"
            />
          </div>

          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            aria-label="Filter by department"
            className="rounded-md border border-[#D0D5DD] bg-white px-3 py-1.5 text-[13px] text-[#374151] outline-none focus:border-[#690524]"
          >
            <option value="all">All departments</option>
            {departments.map((d) => (
              <option key={d.id} value={String(d.id)}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            aria-label="Filter by level"
            className="rounded-md border border-[#D0D5DD] bg-white px-3 py-1.5 text-[13px] text-[#374151] outline-none focus:border-[#690524]"
          >
            <option value="all">All levels (1–4)</option>
            <option value="1">Level 1 (Root)</option>
            <option value="2">Level 2</option>
            <option value="3">Level 3</option>
            <option value="4">Level 4</option>
          </select>

          <div className="inline-flex rounded-md border border-[#E4E7EC] bg-[#F1F3F6] p-0.5">
            {(['all', 'active', 'inactive'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`rounded px-2.5 py-1 text-[12px] font-medium whitespace-nowrap capitalize transition-colors ${
                  statusFilter === s
                    ? 'bg-white text-[#111827] shadow-xs'
                    : 'text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <span className="text-[12px] text-[#6B7280] tabular-nums">
          Showing {filtered.length} of {posts.length} unique posts
        </span>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-lg border border-[#E4E7EC] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E4E7EC] bg-[#F9FAFB] text-[12px] font-semibold text-[#4B5563]">
                <th className="px-4 py-3">Post / Designation</th>
                <th className="px-4 py-3">Parent Post</th>
                <th className="px-4 py-3 text-center">Level</th>
                <th className="px-4 py-3">Mapped Departments</th>
                <th className="px-4 py-3 text-right">Employees</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC] text-[13px]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-[#6B7280]">
                    <p className="font-medium text-[#111827]">No posts match your filters</p>
                    <button
                      type="button"
                      onClick={onAddRoot}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-[#690524] px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-[#4F031B]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Create Post
                    </button>
                  </td>
                </tr>
              ) : (
                filtered.map((post) => (
                  <tr key={post.id} className="transition-colors hover:bg-[#F9FAFB]">
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#111827]">{post.name}</div>
                      <div className="font-mono text-[11px] text-[#6B7280]">{post.code}</div>
                    </td>
                    <td className="px-4 py-3 text-[#4B5563]">
                      {post.parentName ? (
                        post.parentName
                      ) : (
                        <span className="text-[#9CA3AF]">Root</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center font-mono text-[12px] font-medium text-[#111827] tabular-nums">
                      L{post.level}
                    </td>
                    <td className="max-w-[280px] px-4 py-3 text-[#4B5563]">
                      {post.departments.length === 0 ? (
                        <span className="text-[#9CA3AF]">Unmapped</span>
                      ) : (
                        <span>{post.departments.map((d) => d.name).join(', ')}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[13px] text-[#111827] tabular-nums">
                      {post.employeeCount}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-[12px] font-medium ${
                          post.status === 'active' ? 'text-[#05A64B]' : 'text-[#92400E]'
                        }`}
                      >
                        {post.status === 'active' ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        {post.level < 4 && (
                          <button
                            type="button"
                            onClick={() => onAddChild(post.id)}
                            title={`Add Level ${post.level + 1} child`}
                            className="flex h-8 w-8 items-center justify-center rounded text-[#05A64B] hover:bg-[#ECFDF5]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onEditPost(post)}
                          title={`Edit ${post.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded text-[#690524] hover:bg-[#FBF2F5]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePost(post)}
                          title={`Delete ${post.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded text-[#690524] hover:bg-[#FBF2F5]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
