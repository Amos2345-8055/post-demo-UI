import { Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ApiClientError, api } from '../api.ts';
import type { EnrichedDepartment, EnrichedEmployee, EnrichedPost } from '../types.ts';

interface DepartmentMatrixViewProps {
  companyId: number;
  posts: EnrichedPost[];
  departments: EnrichedDepartment[];
  employees: EnrichedEmployee[];
  onUpdated: (message: string) => void;
  onError: (message: string) => void;
}

export function DepartmentMatrixView({
  companyId,
  posts,
  departments,
  employees,
  onUpdated,
  onError,
}: DepartmentMatrixViewProps) {
  const [busyCell, setBusyCell] = useState<string | null>(null);
  const [showAddDept, setShowAddDept] = useState(false);
  const [deptName, setDeptName] = useState('');
  const [deptCode, setDeptCode] = useState('');
  const [creatingDept, setCreatingDept] = useState(false);

  const toggleMapping = async (post: EnrichedPost, dep: EnrichedDepartment) => {
    const key = `${post.id}:${dep.id}`;
    setBusyCell(key);
    const currentlyMapped = post.departmentIds.includes(dep.id);
    const nextIds = currentlyMapped
      ? post.departmentIds.filter((id) => id !== dep.id)
      : [...post.departmentIds, dep.id];

    try {
      await api.syncPostDepartments(post.id, nextIds);
      onUpdated(
        currentlyMapped
          ? `Unmapped "${post.name}" from ${dep.name}. Post record preserved.`
          : `Mapped "${post.name}" to ${dep.name} without creating a duplicate.`,
      );
    } catch (err) {
      onError(err instanceof ApiClientError ? err.message : 'Failed to update department mapping.');
    } finally {
      setBusyCell(null);
    }
  };

  const handleAddDepartment = async (e: FormEvent) => {
    e.preventDefault();
    if (!deptName.trim()) return;
    setCreatingDept(true);
    try {
      await api.createDepartment({
        companyId,
        name: deptName.trim(),
        code: deptCode.trim() || undefined,
      });
      setDeptName('');
      setDeptCode('');
      setShowAddDept(false);
      onUpdated(`Department "${deptName.trim()}" added. You can now reuse existing posts inside it.`);
    } catch (err) {
      onError(err instanceof ApiClientError ? err.message : 'Could not create department.');
    } finally {
      setCreatingDept(false);
    }
  };

  const employeeCountForCell = (postId: number, depId: number) =>
    employees.filter((e) => e.postId === postId && e.departmentId === depId).length;

  const totalMappings = posts.reduce((sum, p) => sum + p.departmentIds.length, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-[#4B5563]">
          Toggle any cell to reuse a single company-wide post across multiple departments.{' '}
          <span className="font-medium text-[#111827] tabular-nums">
            {posts.length} unique posts power {totalMappings} department mappings.
          </span>
        </p>
        <button
          type="button"
          onClick={() => setShowAddDept((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#D0D5DD] bg-white px-3 py-1.5 text-[13px] font-medium text-[#111827] whitespace-nowrap transition-colors hover:bg-[#F5F6FA]"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Department
        </button>
      </div>

      {showAddDept && (
        <form
          onSubmit={handleAddDepartment}
          className="flex flex-wrap items-end gap-3 rounded-lg border border-[#E4E7EC] bg-white p-4"
        >
          <div className="min-w-[220px] flex-1">
            <label htmlFor="new-dept-name" className="block text-[12px] font-medium text-[#374151]">
              Department Name
            </label>
            <input
              id="new-dept-name"
              type="text"
              required
              value={deptName}
              onChange={(e) => setDeptName(e.target.value)}
              placeholder="e.g. Customer Success"
              className="mt-1 w-full rounded-md border border-[#D0D5DD] px-3 py-1.5 text-[13px] outline-none focus:border-[#690524]"
            />
          </div>
          <div className="w-[120px]">
            <label htmlFor="new-dept-code" className="block text-[12px] font-medium text-[#374151]">
              Code
            </label>
            <input
              id="new-dept-code"
              type="text"
              maxLength={6}
              value={deptCode}
              onChange={(e) => setDeptCode(e.target.value.toUpperCase())}
              placeholder="Auto"
              className="mt-1 w-full rounded-md border border-[#D0D5DD] px-3 py-1.5 font-mono text-[13px] uppercase outline-none focus:border-[#690524]"
            />
          </div>
          <button
            type="submit"
            disabled={creatingDept}
            className="rounded-md bg-[#690524] px-4 py-1.5 text-[13px] font-medium text-white whitespace-nowrap hover:bg-[#4F031B] disabled:opacity-60"
          >
            {creatingDept ? 'Adding...' : 'Save Department'}
          </button>
          <button
            type="button"
            onClick={() => setShowAddDept(false)}
            className="rounded-md border border-[#D0D5DD] px-3 py-1.5 text-[13px] font-medium text-[#4B5563] whitespace-nowrap hover:bg-[#F3F4F6]"
          >
            Cancel
          </button>
        </form>
      )}

      <div className="overflow-hidden rounded-lg border border-[#E4E7EC] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E4E7EC] bg-[#F9FAFB] text-[12px] font-semibold text-[#4B5563]">
                <th className="sticky left-0 z-10 min-w-[230px] border-r border-[#E4E7EC] bg-[#F9FAFB] px-4 py-3">
                  Company-Wide Post
                </th>
                {departments.map((dep) => (
                  <th key={dep.id} className="min-w-[125px] px-3 py-3 text-center">
                    <div className="truncate font-semibold text-[#111827]">{dep.name}</div>
                    <div className="font-mono text-[10px] font-normal text-[#6B7280]">{dep.code}</div>
                  </th>
                ))}
                <th className="border-l border-[#E4E7EC] px-3 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC] text-[13px]">
              {posts.map((post) => (
                <tr key={post.id} className="hover:bg-[#F9FAFB]">
                  <td className="sticky left-0 z-10 border-r border-[#E4E7EC] bg-white px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-[#111827]">{post.name}</span>
                      <span className="font-mono text-[11px] text-[#6B7280]">L{post.level}</span>
                    </div>
                    <div className="text-[11px] text-[#6B7280]">
                      {post.parentName ? `Reports to ${post.parentName}` : 'Root designation'}
                    </div>
                  </td>
                  {departments.map((dep) => {
                    const mapped = post.departmentIds.includes(dep.id);
                    const cellKey = `${post.id}:${dep.id}`;
                    const empCount = employeeCountForCell(post.id, dep.id);
                    return (
                      <td key={dep.id} className="px-3 py-3 text-center">
                        <label className="inline-flex cursor-pointer flex-col items-center gap-0.5">
                          <input
                            type="checkbox"
                            checked={mapped}
                            disabled={busyCell === cellKey}
                            onChange={() => toggleMapping(post, dep)}
                            aria-label={`Map ${post.name} to ${dep.name}`}
                            className="h-4 w-4 rounded border-[#D0D5DD] accent-[#690524] disabled:opacity-50"
                          />
                          {empCount > 0 && (
                            <span className="font-mono text-[10px] text-[#6B7280] tabular-nums">
                              {empCount} staff
                            </span>
                          )}
                        </label>
                      </td>
                    );
                  })}
                  <td className="border-l border-[#E4E7EC] px-3 py-3 text-right font-mono text-[12px] font-medium text-[#111827] tabular-nums">
                    {post.departmentIds.length}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
