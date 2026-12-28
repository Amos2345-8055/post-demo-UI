import {
  ChevronDown,
  ChevronRight,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { EnrichedDepartment, EnrichedEmployee, EnrichedPost, PostTreeNode } from '../types.ts';

interface HierarchyTreeViewProps {
  tree: PostTreeNode[];
  departments: EnrichedDepartment[];
  employees: EnrichedEmployee[];
  selectedPostId: number | null;
  onSelectPost: (postId: number) => void;
  onEditPost: (post: EnrichedPost) => void;
  onAddChild: (parentId: number) => void;
  onAddRoot: () => void;
  onDeletePost: (post: EnrichedPost) => void;
  onToggleStatus: (post: EnrichedPost) => void;
  onOpenMapping: () => void;
}

export function HierarchyTreeView({
  tree,
  departments,
  employees,
  selectedPostId,
  onSelectPost,
  onEditPost,
  onAddChild,
  onAddRoot,
  onDeletePost,
  onToggleStatus,
  onOpenMapping,
}: HierarchyTreeViewProps) {
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set());
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [search, setSearch] = useState('');

  // Flatten all nodes for lookup
  const allNodes = useMemo(() => {
    const list: PostTreeNode[] = [];
    const walk = (nodes: PostTreeNode[]) => {
      for (const n of nodes) {
        list.push(n);
        walk(n.children);
      }
    };
    walk(tree);
    return list;
  }, [tree]);

  const selectedNode = useMemo(
    () => allNodes.find((n) => n.id === selectedPostId) ?? allNodes[0] ?? null,
    [allNodes, selectedPostId],
  );

  const selectedEmployees = useMemo(
    () => (selectedNode ? employees.filter((e) => e.postId === selectedNode.id) : []),
    [employees, selectedNode],
  );

  const isExpanded = (id: number) => {
    if (collapsed.has(id)) return false;
    if (expanded.has(id)) return true;
    return true; // Default all branches open so the 4-level reporting structure is visible immediately
  };

  const toggleNode = (id: number) => {
    if (isExpanded(id)) {
      const nextCollapsed = new Set(collapsed);
      nextCollapsed.add(id);
      setCollapsed(nextCollapsed);
    } else {
      const nextCollapsed = new Set(collapsed);
      nextCollapsed.delete(id);
      setCollapsed(nextCollapsed);
      const nextExpanded = new Set(expanded);
      nextExpanded.add(id);
      setExpanded(nextExpanded);
    }
  };

  const expandAll = () => {
    setCollapsed(new Set());
  };

  const collapseAll = () => {
    setCollapsed(new Set(allNodes.filter((n) => n.children.length > 0).map((n) => n.id)));
  };

  const matchesFilter = (node: PostTreeNode): boolean => {
    const matchesDep =
      departmentFilter === 'all' || node.departmentIds.includes(Number(departmentFilter));
    const matchesStatus = statusFilter === 'all' || node.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      node.name.toLowerCase().includes(q) ||
      node.code.toLowerCase().includes(q) ||
      node.departments.some((d) => d.name.toLowerCase().includes(q));
    return matchesDep && matchesStatus && matchesQuery;
  };

  const hasMatchingDescendant = (node: PostTreeNode): boolean => {
    if (matchesFilter(node)) return true;
    return node.children.some(hasMatchingDescendant);
  };

  const renderTreeNode = (node: PostTreeNode, depth: number) => {
    if (!hasMatchingDescendant(node)) return null;
    const directMatch = matchesFilter(node);
    const hasChildren = node.children.some(hasMatchingDescendant);
    const open = isExpanded(node.id);
    const isSelected = selectedNode?.id === node.id;

    return (
      <li key={node.id} className="relative">
        <div
          className={`group flex items-center justify-between gap-3 rounded-md border px-3.5 py-2.5 transition-colors ${
            isSelected
              ? 'border-[#690524] bg-[#FBF2F5]/60'
              : 'border-[#E4E7EC] bg-white hover:border-[#D0D5DD] hover:bg-[#F9FAFB]'
          } ${directMatch ? '' : 'opacity-55'}`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            {hasChildren ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleNode(node.id);
                }}
                aria-label={open ? `Collapse ${node.name}` : `Expand ${node.name}`}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-[#6B7280] transition-colors hover:bg-[#E5E7EB]/60 hover:text-[#111827]"
              >
                {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
              </button>
            ) : (
              <span className="h-6 w-6 shrink-0" aria-hidden="true" />
            )}

            <button
              type="button"
              onClick={() => onSelectPost(node.id)}
              className="min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-[#690524]"
            >
              <div className="flex items-center gap-2">
                <span className="truncate text-[14px] font-semibold text-[#111827]">{node.name}</span>
                <span className="shrink-0 font-mono text-[11px] font-medium text-[#6B7280]">
                  L{node.level}
                </span>
                {node.status === 'inactive' && (
                  <span className="shrink-0 text-[11px] font-medium text-[#92400E]">Inactive</span>
                )}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-[#6B7280]">
                <span className="font-mono text-[11px]">{node.code}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {node.departments.length === 0
                    ? 'No departments mapped'
                    : node.departments.length <= 2
                      ? node.departments.map((d) => d.name).join(', ')
                      : `${node.departments.slice(0, 2).map((d) => d.name).join(', ')} +${node.departments.length - 2} more`}
                </span>
              </div>
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden text-[12px] text-[#6B7280] tabular-nums sm:inline">
              {node.employeeCount} {node.employeeCount === 1 ? 'person' : 'people'}
            </span>
            {node.level < 4 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onAddChild(node.id);
                }}
                title={`Add child post under ${node.name} (Level ${node.level + 1})`}
                className="flex h-7 w-7 items-center justify-center rounded text-[#6B7280] opacity-0 transition-all hover:bg-[#FBF2F5] hover:text-[#690524] focus-visible:opacity-100 group-hover:opacity-100"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {hasChildren && open && (
          <ul className="relative mt-2 ml-6 space-y-2 border-l border-[#D0D5DD] pl-5">
            {node.children.map((child) => renderTreeNode(child, depth + 1))}
          </ul>
        )}
      </li>
    );
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Main Tree Canvas */}
      <div className="xl:col-span-8">
        {/* Toolbar */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <div className="relative min-w-[200px] flex-1 max-w-[280px]">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#9CA3AF]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search posts or departments..."
                className="w-full rounded-md border border-[#D0D5DD] bg-white py-1.5 pr-3 pl-8 text-[13px] text-[#111827] outline-none transition-colors focus:border-[#690524] focus:ring-2 focus:ring-[#690524]/15"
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

          <div className="flex items-center gap-2 text-[12px]">
            <button
              type="button"
              onClick={expandAll}
              className="px-2 py-1 font-medium text-[#4B5563] whitespace-nowrap hover:text-[#111827]"
            >
              Expand all
            </button>
            <span className="text-[#D0D5DD]" aria-hidden="true">|</span>
            <button
              type="button"
              onClick={collapseAll}
              className="px-2 py-1 font-medium text-[#4B5563] whitespace-nowrap hover:text-[#111827]"
            >
              Collapse all
            </button>
          </div>
        </div>

        {/* Tree Container */}
        <div className="rounded-lg border border-[#E4E7EC] bg-[#FFFFFF] p-5">
          {tree.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-[15px] font-medium text-[#111827]">No posts configured yet</p>
              <p className="mt-1 text-[13px] text-[#6B7280]">
                Start by creating a Level 1 root designation such as Manager or Director.
              </p>
              <button
                type="button"
                onClick={onAddRoot}
                className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-[#690524] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#4F031B]"
              >
                <Plus className="h-4 w-4" />
                Create Root Post
              </button>
            </div>
          ) : tree.some(hasMatchingDescendant) ? (
            <ul className="space-y-2.5">{tree.map((root) => renderTreeNode(root, 0))}</ul>
          ) : (
            <div className="py-12 text-center">
              <p className="text-[14px] font-medium text-[#111827]">No matching posts found</p>
              <p className="mt-1 text-[13px] text-[#6B7280]">
                Adjust your search query, department, or status filter.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Right-hand Post Detail Inspector */}
      <div className="xl:col-span-4">
        <div className="sticky top-6 rounded-lg border border-[#E4E7EC] bg-white">
          {!selectedNode ? (
            <div className="p-6 text-center text-[13px] text-[#6B7280]">
              Select a post in the hierarchy tree to inspect its reporting chain and mapped departments.
            </div>
          ) : (
            <>
              <div className="border-b border-[#E4E7EC] px-5 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[12px] text-[#6B7280]">
                      <span className="font-mono">{selectedNode.code}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">Level {selectedNode.level} of 4</span>
                      <span aria-hidden="true">·</span>
                      <span className={selectedNode.status === 'active' ? 'text-[#05A64B]' : 'text-[#92400E]'}>
                        {selectedNode.status === 'active' ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <h3 className="mt-1 truncate text-[18px] font-semibold text-[#111827]">
                      {selectedNode.name}
                    </h3>
                  </div>
                </div>
                {selectedNode.description && (
                  <p className="mt-2 text-[13px] leading-relaxed text-[#4B5563]">
                    {selectedNode.description}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onEditPost(selectedNode)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#690524] px-3 py-1.5 text-[12px] font-medium text-white whitespace-nowrap transition-colors hover:bg-[#4F031B]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit Post
                  </button>
                  {selectedNode.level < 4 && (
                    <button
                      type="button"
                      onClick={() => onAddChild(selectedNode.id)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#D0D5DD] bg-white px-3 py-1.5 text-[12px] font-medium text-[#374151] whitespace-nowrap transition-colors hover:bg-[#F5F6FA]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Level {selectedNode.level + 1} Child
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onToggleStatus(selectedNode)}
                    className="rounded-md border border-[#D0D5DD] bg-white px-3 py-1.5 text-[12px] font-medium text-[#374151] whitespace-nowrap transition-colors hover:bg-[#F5F6FA]"
                  >
                    {selectedNode.status === 'active' ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              </div>

              {/* Reporting Chain */}
              <div className="border-b border-[#E4E7EC] px-5 py-4">
                <h4 className="text-[12px] font-semibold text-[#6B7280]">Reporting Chain</h4>
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[13px] text-[#111827]">
                  {selectedNode.ancestorPath.map((step, idx) => (
                    <span key={step.id} className="inline-flex items-center gap-1.5">
                      {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-[#9CA3AF]" />}
                      <button
                        type="button"
                        onClick={() => onSelectPost(step.id)}
                        className={`hover:underline ${
                          step.id === selectedNode.id ? 'font-semibold text-[#690524]' : 'text-[#4B5563]'
                        }`}
                      >
                        {step.name}
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Stats row */}
              <div className="grid grid-cols-3 divide-x divide-[#E4E7EC] border-b border-[#E4E7EC]">
                <div className="px-4 py-3">
                  <div className="text-[11px] text-[#6B7280]">Direct Reports</div>
                  <div className="mt-0.5 text-[16px] font-semibold text-[#111827] tabular-nums">
                    {selectedNode.childCount}
                  </div>
                </div>
                <div className="px-4 py-3">
                  <div className="text-[11px] text-[#6B7280]">Assigned Staff</div>
                  <div className="mt-0.5 text-[16px] font-semibold text-[#111827] tabular-nums">
                    {selectedNode.employeeCount}
                  </div>
                </div>
                <div className="px-4 py-3">
                  <div className="text-[11px] text-[#6B7280]">Subtree Staff</div>
                  <div className="mt-0.5 text-[16px] font-semibold text-[#111827] tabular-nums">
                    {selectedNode.subtreeEmployeeCount}
                  </div>
                </div>
              </div>

              {/* Mapped Departments */}
              <div className="border-b border-[#E4E7EC] px-5 py-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-[12px] font-semibold text-[#6B7280]">
                    Reused Across Departments ({selectedNode.departments.length})
                  </h4>
                  <button
                    type="button"
                    onClick={onOpenMapping}
                    className="text-[12px] font-medium text-[#690524] hover:underline"
                  >
                    Manage matrix
                  </button>
                </div>
                {selectedNode.departments.length === 0 ? (
                  <p className="mt-2 text-[13px] text-[#6B7280]">Not mapped to any department yet.</p>
                ) : (
                  <ul className="mt-2 divide-y divide-[#F3F4F6]">
                    {selectedNode.departments.map((d) => (
                      <li key={d.id} className="flex items-center justify-between py-1.5 text-[13px]">
                        <span className="text-[#111827]">{d.name}</span>
                        <span className="font-mono text-[11px] text-[#6B7280]">{d.code}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Assigned Employees */}
              <div className="px-5 py-4">
                <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#6B7280]">
                  <Users className="h-3.5 w-3.5" />
                  <span>Assigned Employees ({selectedEmployees.length})</span>
                </div>
                {selectedEmployees.length === 0 ? (
                  <p className="mt-2 text-[13px] text-[#6B7280]">
                    No employees currently assigned to this post.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {selectedEmployees.slice(0, 5).map((emp) => (
                      <li key={emp.id} className="flex items-center justify-between text-[13px]">
                        <div className="min-w-0">
                          <div className="truncate font-medium text-[#111827]">{emp.fullName}</div>
                          <div className="truncate text-[12px] text-[#6B7280]">
                            {emp.departmentName} · <span className="font-mono">{emp.employeeCode}</span>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-5 border-t border-[#E4E7EC] pt-3">
                  <button
                    type="button"
                    onClick={() => onDeletePost(selectedNode)}
                    className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#B91C1C] transition-colors hover:text-[#7F1D1D]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete post record
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
