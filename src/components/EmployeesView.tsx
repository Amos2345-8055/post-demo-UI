import { ChevronRight, Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ApiClientError, api } from '../api.ts';
import type { EnrichedDepartment, EnrichedEmployee, EnrichedPost } from '../types.ts';

interface EmployeesViewProps {
  companyId: number;
  employees: EnrichedEmployee[];
  departments: EnrichedDepartment[];
  posts: EnrichedPost[];
  onUpdated: (message: string) => void;
  onError: (message: string) => void;
}

export function EmployeesView({
  companyId,
  employees,
  departments,
  posts,
  onUpdated,
  onError,
}: EmployeesViewProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [departmentId, setDepartmentId] = useState<string>(String(departments[0]?.id ?? ''));
  const [postId, setPostId] = useState<string>(String(posts[0]?.id ?? ''));
  const [submitting, setSubmitting] = useState(false);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.createEmployee({
        companyId,
        fullName: fullName.trim(),
        email: email.trim(),
        departmentId: Number(departmentId || departments[0]?.id),
        postId: Number(postId || posts[0]?.id),
      });
      setFullName('');
      setEmail('');
      setShowAdd(false);
      onUpdated(`Added employee "${fullName.trim()}" with valid company-wide post assignment.`);
    } catch (err) {
      onError(err instanceof ApiClientError ? err.message : 'Could not add employee.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReassignPost = async (emp: EnrichedEmployee, nextPostId: number) => {
    try {
      await api.updateEmployee(emp.id, { postId: nextPostId });
      onUpdated(`Updated ${emp.fullName}'s designation safely.`);
    } catch (err) {
      onError(err instanceof ApiClientError ? err.message : 'Could not update employee post.');
    }
  };

  const handleReassignDept = async (emp: EnrichedEmployee, nextDeptId: number) => {
    try {
      await api.updateEmployee(emp.id, { departmentId: nextDeptId });
      onUpdated(`Moved ${emp.fullName} to the selected department while preserving post link.`);
    } catch (err) {
      onError(err instanceof ApiClientError ? err.message : 'Could not update employee department.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-[#4B5563]">
          All existing employee assignments stay linked to their post IDs across hierarchy edits and department remapping.
        </p>
        <button
          type="button"
          onClick={() => {
            setDepartmentId(String(departments[0]?.id ?? ''));
            setPostId(String(posts[0]?.id ?? ''));
            setShowAdd((v) => !v);
          }}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#D0D5DD] bg-white px-3 py-1.5 text-[13px] font-medium text-[#111827] whitespace-nowrap hover:bg-[#F5F6FA]"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Employee
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="grid grid-cols-1 gap-3 rounded-lg border border-[#E4E7EC] bg-white p-4 md:grid-cols-5"
        >
          <div>
            <label htmlFor="emp-name" className="block text-[12px] font-medium text-[#374151]">
              Full Name
            </label>
            <input
              id="emp-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Anita Rao"
              className="mt-1 w-full rounded-md border border-[#D0D5DD] px-3 py-1.5 text-[13px] outline-none focus:border-[#690524]"
            />
          </div>
          <div>
            <label htmlFor="emp-email" className="block text-[12px] font-medium text-[#374151]">
              Email
            </label>
            <input
              id="emp-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="anita@company.io"
              className="mt-1 w-full rounded-md border border-[#D0D5DD] px-3 py-1.5 text-[13px] outline-none focus:border-[#690524]"
            />
          </div>
          <div>
            <label htmlFor="emp-dept" className="block text-[12px] font-medium text-[#374151]">
              Department
            </label>
            <select
              id="emp-dept"
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="mt-1 w-full rounded-md border border-[#D0D5DD] bg-white px-2.5 py-1.5 text-[13px] outline-none focus:border-[#690524]"
            >
              {departments.map((d) => (
                <option key={d.id} value={String(d.id)}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="emp-post" className="block text-[12px] font-medium text-[#374151]">
              Assigned Post
            </label>
            <select
              id="emp-post"
              value={postId}
              onChange={(e) => setPostId(e.target.value)}
              className="mt-1 w-full rounded-md border border-[#D0D5DD] bg-white px-2.5 py-1.5 text-[13px] outline-none focus:border-[#690524]"
            >
              {posts.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  {p.name} (L{p.level})
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md bg-[#690524] px-3 py-1.5 text-[13px] font-medium text-white whitespace-nowrap hover:bg-[#4F031B] disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Save'}
            </button>
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-md border border-[#D0D5DD] px-3 py-1.5 text-[13px] text-[#4B5563] hover:bg-[#F3F4F6]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-lg border border-[#E4E7EC] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E4E7EC] bg-[#F9FAFB] text-[12px] font-semibold text-[#4B5563]">
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Assigned Post</th>
                <th className="px-4 py-3 text-center">Level</th>
                <th className="px-4 py-3">Reporting Hierarchy Path</th>
                <th className="px-4 py-3 text-right">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC] text-[13px]">
              {employees.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-[#6B7280]">
                    No employees registered for this company yet.
                  </td>
                </tr>
              ) : (
                employees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-[#F9FAFB]">
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#111827]">{emp.fullName}</div>
                      <div className="text-[12px] text-[#6B7280]">
                        <span className="font-mono text-[11px]">{emp.employeeCode}</span> · {emp.email}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={emp.departmentId}
                        aria-label={`Department for ${emp.fullName}`}
                        onChange={(e) => handleReassignDept(emp, Number(e.target.value))}
                        className="rounded border border-transparent bg-transparent px-1.5 py-1 text-[13px] text-[#111827] hover:border-[#D0D5DD] hover:bg-white focus:border-[#690524] focus:bg-white focus:outline-none"
                      >
                        {departments.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={emp.postId}
                        aria-label={`Post for ${emp.fullName}`}
                        onChange={(e) => handleReassignPost(emp, Number(e.target.value))}
                        className="rounded border border-transparent bg-transparent px-1.5 py-1 text-[13px] font-medium text-[#111827] hover:border-[#D0D5DD] hover:bg-white focus:border-[#690524] focus:bg-white focus:outline-none"
                      >
                        {posts.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                            {p.status === 'inactive' ? ' (Inactive)' : ''}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-center font-mono text-[12px] font-medium text-[#111827] tabular-nums">
                      L{emp.postLevel}
                    </td>
                    <td className="px-4 py-3 text-[12px] text-[#4B5563]">
                      <div className="flex flex-wrap items-center gap-1">
                        {emp.reportingPath.map((step, i) => (
                          <span key={`${emp.id}-${i}`} className="inline-flex items-center gap-1">
                            {i > 0 && <ChevronRight className="h-3 w-3 text-[#9CA3AF]" />}
                            <span className={i === emp.reportingPath.length - 1 ? 'font-medium text-[#111827]' : ''}>
                              {step}
                            </span>
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[12px] text-[#6B7280] tabular-nums">
                      {emp.joinedAt}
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
