import fs from 'fs';
import path from 'path';
import type {
  DatabaseState,
  EnrichedCompany,
  EnrichedDepartment,
  EnrichedEmployee,
  EnrichedPost,
  IntegrityCheckResult,
  Post,
  PostStatus,
  PostTreeNode,
} from '../src/types.ts';

export const MAX_HIERARCHY_LEVEL = 4;

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'greenheap-hrm.json');

export class DomainError extends Error {
  status: number;
  code: string;
  field?: string;
  details?: Record<string, unknown>;

  constructor(
    status: number,
    code: string,
    message: string,
    field?: string,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.field = field;
    this.details = details;
  }
}

export function createSeedState(): DatabaseState {
  const now = '2026-11-15T09:00:00.000Z';

  return {
    nextIds: {
      company: 3,
      department: 10,
      post: 13,
      employee: 13,
    },
    companies: [
      {
        id: 1,
        name: 'GreenHeap Technologies',
        code: 'GHT',
        industry: 'Enterprise Software',
        createdAt: '2025-01-12T08:00:00.000Z',
      },
      {
        id: 2,
        name: 'Solstice Logistics',
        code: 'SLX',
        industry: 'Supply Chain & Fleet',
        createdAt: '2025-03-04T08:00:00.000Z',
      },
    ],
    departments: [
      // GreenHeap Technologies (companyId = 1)
      { id: 1, companyId: 1, name: 'Engineering', code: 'ENG', createdAt: now },
      { id: 2, companyId: 1, name: 'Product Management', code: 'PRD', createdAt: now },
      { id: 3, companyId: 1, name: 'Operations', code: 'OPS', createdAt: now },
      { id: 4, companyId: 1, name: 'Human Resources', code: 'HRD', createdAt: now },
      { id: 5, companyId: 1, name: 'Finance', code: 'FIN', createdAt: now },
      // Solstice Logistics (companyId = 2)
      { id: 6, companyId: 2, name: 'Fleet Operations', code: 'FLT', createdAt: now },
      { id: 7, companyId: 2, name: 'Dispatch Control', code: 'DSP', createdAt: now },
      { id: 8, companyId: 2, name: 'Warehouse', code: 'WHR', createdAt: now },
      { id: 9, companyId: 2, name: 'Compliance', code: 'CMP', createdAt: now },
    ],
    posts: [
      // GreenHeap Technologies — 4-level company-wide reusable hierarchy
      {
        id: 1,
        companyId: 1,
        name: 'Manager',
        code: 'MGR',
        parentId: null,
        level: 1,
        status: 'active',
        description: 'Owns departmental strategy, delivery targets, and budget accountability.',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 2,
        companyId: 1,
        name: 'Team Leader',
        code: 'TLD',
        parentId: 1,
        level: 2,
        status: 'active',
        description: 'Coordinates sprint execution, reviews output, and mentors individual contributors.',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 3,
        companyId: 1,
        name: 'Senior Employee',
        code: 'SNR',
        parentId: 2,
        level: 3,
        status: 'active',
        description: 'Leads complex technical or operational initiatives with minimal supervision.',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 4,
        companyId: 1,
        name: 'Junior Employee',
        code: 'JNR',
        parentId: 3,
        level: 4,
        status: 'active',
        description: 'Executes guided tasks and develops domain proficiency under senior mentorship.',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 5,
        companyId: 1,
        name: 'Operations Lead',
        code: 'OPL',
        parentId: 1,
        level: 2,
        status: 'active',
        description: 'Cross-functional operational lead coordinating vendors, SLAs, and compliance.',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 6,
        companyId: 1,
        name: 'Associate Analyst',
        code: 'ASC',
        parentId: 5,
        level: 3,
        status: 'active',
        description: 'Maintains operational reporting, reconciliations, and recurring workflows.',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 7,
        companyId: 1,
        name: 'Trainee',
        code: 'TRN',
        parentId: 6,
        level: 4,
        status: 'inactive',
        description: 'Legacy onboarding designation retained to preserve historical employee assignments.',
        createdAt: now,
        updatedAt: now,
      },
      // Solstice Logistics — Independent company-wide hierarchy
      {
        id: 8,
        companyId: 2,
        name: 'Director',
        code: 'DIR',
        parentId: null,
        level: 1,
        status: 'active',
        description: 'Oversees regional logistics corridors, fleet safety, and carrier contracts.',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 9,
        companyId: 2,
        name: 'Hub Supervisor',
        code: 'HSP',
        parentId: 8,
        level: 2,
        status: 'active',
        description: 'Directs shift throughput across dispatch bays and warehouse zones.',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 10,
        companyId: 2,
        name: 'Shift Coordinator',
        code: 'SHC',
        parentId: 9,
        level: 3,
        status: 'active',
        description: 'Schedules drivers, monitors route exceptions, and handles escalations.',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 11,
        companyId: 2,
        name: 'Route Specialist',
        code: 'RTS',
        parentId: 10,
        level: 4,
        status: 'active',
        description: 'Executes live load dispatch and delivery confirmation checks.',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 12,
        companyId: 2,
        name: 'Safety Officer',
        code: 'SFT',
        parentId: 8,
        level: 2,
        status: 'active',
        description: 'Audits regulatory standards, driver rest logs, and incident responses.',
        createdAt: now,
        updatedAt: now,
      },
    ],
    postDepartments: [
      // GreenHeap: Same Manager, Team Leader, Senior Employee, Junior Employee reused across multiple departments!
      { postId: 1, departmentId: 1, createdAt: now },
      { postId: 1, departmentId: 2, createdAt: now },
      { postId: 1, departmentId: 3, createdAt: now },
      { postId: 1, departmentId: 4, createdAt: now },
      { postId: 1, departmentId: 5, createdAt: now },

      { postId: 2, departmentId: 1, createdAt: now },
      { postId: 2, departmentId: 2, createdAt: now },
      { postId: 2, departmentId: 3, createdAt: now },

      { postId: 3, departmentId: 1, createdAt: now },
      { postId: 3, departmentId: 2, createdAt: now },
      { postId: 3, departmentId: 4, createdAt: now },

      { postId: 4, departmentId: 1, createdAt: now },
      { postId: 4, departmentId: 2, createdAt: now },
      { postId: 4, departmentId: 3, createdAt: now },
      { postId: 4, departmentId: 5, createdAt: now },

      { postId: 5, departmentId: 3, createdAt: now },
      { postId: 5, departmentId: 5, createdAt: now },

      { postId: 6, departmentId: 3, createdAt: now },
      { postId: 6, departmentId: 4, createdAt: now },
      { postId: 6, departmentId: 5, createdAt: now },

      { postId: 7, departmentId: 3, createdAt: now },

      // Solstice Logistics mappings
      { postId: 8, departmentId: 6, createdAt: now },
      { postId: 8, departmentId: 7, createdAt: now },
      { postId: 8, departmentId: 8, createdAt: now },

      { postId: 9, departmentId: 6, createdAt: now },
      { postId: 9, departmentId: 8, createdAt: now },

      { postId: 10, departmentId: 7, createdAt: now },
      { postId: 10, departmentId: 8, createdAt: now },

      { postId: 11, departmentId: 6, createdAt: now },
      { postId: 11, departmentId: 7, createdAt: now },

      { postId: 12, departmentId: 6, createdAt: now },
      { postId: 12, departmentId: 9, createdAt: now },
    ],
    employees: [
      { id: 1, companyId: 1, employeeCode: 'GH-1001', fullName: 'Priya Nair', email: 'priya.nair@greenheap.io', departmentId: 1, postId: 1, joinedAt: '2022-04-01', status: 'active' },
      { id: 2, companyId: 1, employeeCode: 'GH-1002', fullName: 'Daniel Okafor', email: 'daniel.okafor@greenheap.io', departmentId: 2, postId: 1, joinedAt: '2022-07-15', status: 'active' },
      { id: 3, companyId: 1, employeeCode: 'GH-1004', fullName: 'Mei-Ling Zhou', email: 'meiling.zhou@greenheap.io', departmentId: 1, postId: 2, joinedAt: '2023-01-09', status: 'active' },
      { id: 4, companyId: 1, employeeCode: 'GH-1008', fullName: 'Rohan Kulkarni', email: 'rohan.kulkarni@greenheap.io', departmentId: 1, postId: 3, joinedAt: '2023-05-22', status: 'active' },
      { id: 5, companyId: 1, employeeCode: 'GH-1011', fullName: 'Hannah Alvarez', email: 'hannah.alvarez@greenheap.io', departmentId: 2, postId: 3, joinedAt: '2023-08-14', status: 'active' },
      { id: 6, companyId: 1, employeeCode: 'GH-1015', fullName: 'Liam Kowalski', email: 'liam.kowalski@greenheap.io', departmentId: 1, postId: 4, joinedAt: '2024-02-01', status: 'active' },
      { id: 7, companyId: 1, employeeCode: 'GH-1019', fullName: 'Nadia Benali', email: 'nadia.benali@greenheap.io', departmentId: 3, postId: 5, joinedAt: '2024-04-18', status: 'active' },
      { id: 8, companyId: 1, employeeCode: 'GH-1023', fullName: 'Samuel Mensah', email: 'samuel.mensah@greenheap.io', departmentId: 5, postId: 6, joinedAt: '2024-09-02', status: 'active' },
      { id: 9, companyId: 1, employeeCode: 'GH-1026', fullName: 'Chloe Bennett', email: 'chloe.bennett@greenheap.io', departmentId: 3, postId: 7, joinedAt: '2025-01-20', status: 'active' },

      { id: 10, companyId: 2, employeeCode: 'SL-201', fullName: 'Martin Lindholm', email: 'martin.lindholm@solsticelog.io', departmentId: 6, postId: 8, joinedAt: '2023-03-11', status: 'active' },
      { id: 11, companyId: 2, employeeCode: 'SL-204', fullName: 'Farah Qureshi', email: 'farah.qureshi@solsticelog.io', departmentId: 8, postId: 9, joinedAt: '2023-11-06', status: 'active' },
      { id: 12, companyId: 2, employeeCode: 'SL-209', fullName: 'Tomasz Nowak', email: 'tomasz.nowak@solsticelog.io', departmentId: 7, postId: 10, joinedAt: '2024-06-17', status: 'active' },
    ],
  };
}

export function cloneState(state: DatabaseState): DatabaseState {
  return JSON.parse(JSON.stringify(state)) as DatabaseState;
}

export function loadState(): DatabaseState {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      const seed = createSeedState();
      saveState(seed);
      return seed;
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    return JSON.parse(raw) as DatabaseState;
  } catch {
    const seed = createSeedState();
    saveState(seed);
    return seed;
  }
}

export function saveState(state: DatabaseState): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DATA_FILE);
}

// ---------------------------------------------------------------------------
// Graph & Hierarchy Helpers
// ---------------------------------------------------------------------------

export function getDescendantIds(state: DatabaseState, postId: number): Set<number> {
  const result = new Set<number>();
  const childrenByParent = new Map<number, number[]>();
  for (const post of state.posts) {
    if (post.parentId !== null) {
      const list = childrenByParent.get(post.parentId) ?? [];
      list.push(post.id);
      childrenByParent.set(post.parentId, list);
    }
  }

  const stack = [...(childrenByParent.get(postId) ?? [])];
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (!result.has(current)) {
      result.add(current);
      const kids = childrenByParent.get(current);
      if (kids) {
        for (const k of kids) stack.push(k);
      }
    }
  }
  return result;
}

export function getSubtreeMaxRelativeDepth(state: DatabaseState, postId: number): number {
  const childrenByParent = new Map<number, number[]>();
  for (const post of state.posts) {
    if (post.parentId !== null) {
      const list = childrenByParent.get(post.parentId) ?? [];
      list.push(post.id);
      childrenByParent.set(post.parentId, list);
    }
  }

  const visited = new Set<number>();
  const walk = (id: number): number => {
    if (visited.has(id)) return 0;
    visited.add(id);
    const kids = childrenByParent.get(id) ?? [];
    if (kids.length === 0) return 0;
    return 1 + Math.max(...kids.map(walk));
  };

  return walk(postId);
}

export function getAncestorPath(
  state: DatabaseState,
  postId: number,
): Array<{ id: number; name: string; level: number }> {
  const postMap = new Map(state.posts.map((p) => [p.id, p]));
  const pathList: Array<{ id: number; name: string; level: number }> = [];
  const seen = new Set<number>();
  let current = postMap.get(postId);
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    pathList.unshift({ id: current.id, name: current.name, level: current.level });
    current = current.parentId !== null ? postMap.get(current.parentId) : undefined;
  }
  return pathList;
}

export function recalculateSubtreeLevels(
  state: DatabaseState,
  rootPostId: number,
  rootLevel: number,
  updatedAt: string,
): void {
  const childrenByParent = new Map<number, Post[]>();
  for (const post of state.posts) {
    if (post.parentId !== null) {
      const list = childrenByParent.get(post.parentId) ?? [];
      list.push(post);
      childrenByParent.set(post.parentId, list);
    }
  }

  const visited = new Set<number>();
  const queue: Array<{ id: number; level: number }> = [{ id: rootPostId, level: rootLevel }];
  while (queue.length > 0) {
    const item = queue.shift()!;
    if (visited.has(item.id)) continue;
    visited.add(item.id);

    const post = state.posts.find((p) => p.id === item.id);
    if (!post) continue;
    if (post.level !== item.level) {
      post.level = item.level;
      post.updatedAt = updatedAt;
    }

    const kids = childrenByParent.get(item.id) ?? [];
    for (const kid of kids) {
      queue.push({ id: kid.id, level: item.level + 1 });
    }
  }
}

export function validateDepartmentIdsForCompany(
  state: DatabaseState,
  companyId: number,
  departmentIds: number[],
): number[] {
  const uniqueIds = Array.from(new Set(departmentIds.map((id) => Number(id))));
  for (const depId of uniqueIds) {
    if (!Number.isInteger(depId) || depId <= 0) {
      throw new DomainError(422, 'INVALID_DEPARTMENT_ID', `Department ID "${depId}" is invalid.`, 'departmentIds');
    }
    const department = state.departments.find((d) => d.id === depId);
    if (!department) {
      throw new DomainError(422, 'DEPARTMENT_NOT_FOUND', `Department #${depId} does not exist.`, 'departmentIds');
    }
    if (department.companyId !== companyId) {
      throw new DomainError(
        422,
        'CROSS_COMPANY_DEPARTMENT',
        `Department "${department.name}" belongs to another company and cannot be mapped to this post.`,
        'departmentIds',
        { departmentId: department.id, departmentCompanyId: department.companyId, postCompanyId: companyId },
      );
    }
  }
  return uniqueIds;
}

function generateCodeFromName(name: string): string {
  const cleaned = name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, '')
    .split(/\s+/)
    .filter(Boolean);
  if (cleaned.length === 0) return 'PST';
  if (cleaned.length === 1) return cleaned[0].slice(0, 4);
  return cleaned
    .slice(0, 3)
    .map((part) => part.slice(0, cleaned.length === 2 ? 2 : 1))
    .join('');
}

// ---------------------------------------------------------------------------
// Core Query Helpers
// ---------------------------------------------------------------------------

export function listCompanies(state: DatabaseState): EnrichedCompany[] {
  return state.companies.map((company) => {
    const companyPosts = state.posts.filter((p) => p.companyId === company.id);
    const companyPostIds = new Set(companyPosts.map((p) => p.id));
    const maxLevel = companyPosts.reduce((max, p) => Math.max(max, p.level), 0);
    return {
      ...company,
      departmentCount: state.departments.filter((d) => d.companyId === company.id).length,
      postCount: companyPosts.length,
      activePostCount: companyPosts.filter((p) => p.status === 'active').length,
      employeeCount: state.employees.filter((e) => e.companyId === company.id).length,
      mappingCount: state.postDepartments.filter((m) => companyPostIds.has(m.postId)).length,
      maxLevel,
    };
  });
}

export function listDepartments(state: DatabaseState, companyId?: number): EnrichedDepartment[] {
  const deps = companyId
    ? state.departments.filter((d) => d.companyId === companyId)
    : state.departments;

  return deps.map((dep) => ({
    ...dep,
    postCount: state.postDepartments.filter((m) => m.departmentId === dep.id).length,
    employeeCount: state.employees.filter((e) => e.departmentId === dep.id).length,
  }));
}

export function enrichPost(state: DatabaseState, post: Post): EnrichedPost {
  const company = state.companies.find((c) => c.id === post.companyId);
  const parent = post.parentId !== null ? state.posts.find((p) => p.id === post.parentId) : undefined;
  const mappings = state.postDepartments.filter((m) => m.postId === post.id);
  const departments = mappings
    .map((m) => state.departments.find((d) => d.id === m.departmentId))
    .filter((d): d is NonNullable<typeof d> => Boolean(d))
    .map((d) => ({ id: d.id, name: d.name, code: d.code }));

  const descendants = getDescendantIds(state, post.id);
  const blockedParentIds = [post.id, ...Array.from(descendants)];

  return {
    ...post,
    companyName: company?.name ?? 'Unknown Company',
    parentName: parent?.name ?? null,
    childCount: state.posts.filter((p) => p.parentId === post.id).length,
    departmentIds: departments.map((d) => d.id),
    departments,
    employeeCount: state.employees.filter((e) => e.postId === post.id).length,
    ancestorPath: getAncestorPath(state, post.id),
    blockedParentIds,
  };
}

export function listPosts(
  state: DatabaseState,
  filters: { companyId?: number; departmentId?: number; status?: string; search?: string } = {},
): EnrichedPost[] {
  let posts = state.posts;
  if (filters.companyId) {
    posts = posts.filter((p) => p.companyId === filters.companyId);
  }
  if (filters.status && (filters.status === 'active' || filters.status === 'inactive')) {
    posts = posts.filter((p) => p.status === filters.status);
  }
  if (filters.departmentId) {
    const allowedPostIds = new Set(
      state.postDepartments
        .filter((m) => m.departmentId === filters.departmentId)
        .map((m) => m.postId),
    );
    posts = posts.filter((p) => allowedPostIds.has(p.id));
  }
  if (filters.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    posts = posts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q),
    );
  }

  return posts
    .map((p) => enrichPost(state, p))
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
}

export function buildPostTree(state: DatabaseState, companyId: number): PostTreeNode[] {
  const companyPosts = state.posts
    .filter((p) => p.companyId === companyId)
    .map((p) => enrichPost(state, p));

  const byId = new Map<number, PostTreeNode>();
  for (const post of companyPosts) {
    byId.set(post.id, { ...post, children: [], subtreeEmployeeCount: post.employeeCount });
  }

  const roots: PostTreeNode[] = [];
  for (const node of byId.values()) {
    if (node.parentId !== null && byId.has(node.parentId)) {
      byId.get(node.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  const sortAndSum = (node: PostTreeNode): number => {
    node.children.sort((a, b) => a.name.localeCompare(b.name));
    let total = node.employeeCount;
    for (const child of node.children) {
      total += sortAndSum(child);
    }
    node.subtreeEmployeeCount = total;
    return total;
  };

  roots.sort((a, b) => a.name.localeCompare(b.name));
  for (const root of roots) {
    sortAndSum(root);
  }
  return roots;
}

export function listEmployees(
  state: DatabaseState,
  filters: { companyId?: number; postId?: number; departmentId?: number } = {},
): EnrichedEmployee[] {
  let employees = state.employees;
  if (filters.companyId) {
    employees = employees.filter((e) => e.companyId === filters.companyId);
  }
  if (filters.postId) {
    employees = employees.filter((e) => e.postId === filters.postId);
  }
  if (filters.departmentId) {
    employees = employees.filter((e) => e.departmentId === filters.departmentId);
  }

  return employees
    .map((emp) => {
      const company = state.companies.find((c) => c.id === emp.companyId);
      const department = state.departments.find((d) => d.id === emp.departmentId);
      const post = state.posts.find((p) => p.id === emp.postId);
      const reportingPath = post ? getAncestorPath(state, post.id).map((a) => a.name) : [];
      return {
        ...emp,
        companyName: company?.name ?? 'Unknown',
        departmentName: department?.name ?? 'Unassigned',
        postName: post?.name ?? 'Missing Post',
        postLevel: post?.level ?? 0,
        postStatus: post?.status ?? 'inactive',
        reportingPath,
      };
    })
    .sort((a, b) => a.postLevel - b.postLevel || a.fullName.localeCompare(b.fullName));
}

// ---------------------------------------------------------------------------
// Core Mutations (pure against state object so acceptance tests run isolated)
// ---------------------------------------------------------------------------

export interface CreatePostInput {
  companyId: number;
  name: string;
  code?: string;
  parentId?: number | null;
  status?: PostStatus;
  description?: string;
  departmentIds?: number[];
  // Deliberately ignored if client tries to force a manual level:
  level?: number;
}

export function createPostInState(state: DatabaseState, input: CreatePostInput): EnrichedPost {
  const companyId = Number(input.companyId);
  const company = state.companies.find((c) => c.id === companyId);
  if (!company) {
    throw new DomainError(422, 'COMPANY_NOT_FOUND', 'Please select a valid company.', 'companyId');
  }

  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (name.length < 2) {
    throw new DomainError(422, 'INVALID_NAME', 'Post name must be at least 2 characters long.', 'name');
  }
  if (name.length > 80) {
    throw new DomainError(422, 'INVALID_NAME', 'Post name must not exceed 80 characters.', 'name');
  }

  const duplicate = state.posts.find(
    (p) => p.companyId === companyId && p.name.trim().toLowerCase() === name.toLowerCase(),
  );
  if (duplicate) {
    throw new DomainError(
      409,
      'DUPLICATE_POST_NAME',
      `A post named "${duplicate.name}" already exists in ${company.name}. Reuse it across departments instead of creating a duplicate.`,
      'name',
      { existingPostId: duplicate.id },
    );
  }

  const rawParentId = input.parentId === undefined || input.parentId === null || String(input.parentId) === ''
    ? null
    : Number(input.parentId);

  let computedLevel = 1;
  if (rawParentId !== null) {
    if (!Number.isInteger(rawParentId) || rawParentId <= 0) {
      throw new DomainError(422, 'INVALID_PARENT_ID', 'Selected parent post ID is invalid.', 'parentId');
    }
    const parent = state.posts.find((p) => p.id === rawParentId);
    if (!parent) {
      throw new DomainError(422, 'PARENT_NOT_FOUND', 'Selected parent post does not exist.', 'parentId');
    }
    if (parent.companyId !== companyId) {
      throw new DomainError(
        422,
        'CROSS_COMPANY_PARENT',
        `Parent post "${parent.name}" belongs to a different company and cannot be linked here.`,
        'parentId',
        { parentCompanyId: parent.companyId, postCompanyId: companyId },
      );
    }
    computedLevel = parent.level + 1;
    if (computedLevel > MAX_HIERARCHY_LEVEL) {
      throw new DomainError(
        422,
        'MAX_DEPTH_EXCEEDED',
        `Cannot place a child post under "${parent.name}" (Level ${parent.level}). Maximum hierarchy depth is ${MAX_HIERARCHY_LEVEL} levels.`,
        'parentId',
        { parentLevel: parent.level, maxLevel: MAX_HIERARCHY_LEVEL },
      );
    }
  }

  const status: PostStatus = input.status === 'inactive' ? 'inactive' : 'active';
  const code = (input.code?.trim().toUpperCase() || generateCodeFromName(name)).slice(0, 10);
  const description = typeof input.description === 'string' ? input.description.trim().slice(0, 320) : '';
  const validatedDepartmentIds = validateDepartmentIdsForCompany(
    state,
    companyId,
    Array.isArray(input.departmentIds) ? input.departmentIds : [],
  );

  const now = new Date().toISOString();
  const post: Post = {
    id: state.nextIds.post++,
    companyId,
    name,
    code,
    parentId: rawParentId,
    level: computedLevel,
    status,
    description,
    createdAt: now,
    updatedAt: now,
  };
  state.posts.push(post);

  for (const depId of validatedDepartmentIds) {
    state.postDepartments.push({ postId: post.id, departmentId: depId, createdAt: now });
  }

  return enrichPost(state, post);
}

export interface UpdatePostInput {
  companyId?: number;
  name?: string;
  code?: string;
  parentId?: number | null;
  status?: PostStatus;
  description?: string;
  departmentIds?: number[];
  // Deliberately ignored if client tries to override automatic calculation
  level?: number;
}

export function updatePostInState(state: DatabaseState, postId: number, input: UpdatePostInput): EnrichedPost {
  const post = state.posts.find((p) => p.id === postId);
  if (!post) {
    throw new DomainError(404, 'POST_NOT_FOUND', `Post #${postId} was not found.`);
  }

  const targetCompanyId = input.companyId !== undefined ? Number(input.companyId) : post.companyId;
  const company = state.companies.find((c) => c.id === targetCompanyId);
  if (!company) {
    throw new DomainError(422, 'COMPANY_NOT_FOUND', 'Please select a valid company.', 'companyId');
  }

  if (targetCompanyId !== post.companyId) {
    const hasChildren = state.posts.some((p) => p.parentId === post.id);
    const hasEmployees = state.employees.some((e) => e.postId === post.id);
    const hasMappings = state.postDepartments.some((m) => m.postId === post.id);
    if (hasChildren || hasEmployees || hasMappings) {
      throw new DomainError(
        422,
        'COMPANY_CHANGE_BLOCKED',
        'Cannot move this post to another company while it has child posts, department mappings, or assigned employees.',
        'companyId',
      );
    }
  }

  const nextName = input.name !== undefined ? input.name.trim() : post.name;
  if (nextName.length < 2) {
    throw new DomainError(422, 'INVALID_NAME', 'Post name must be at least 2 characters long.', 'name');
  }
  const duplicate = state.posts.find(
    (p) =>
      p.id !== post.id &&
      p.companyId === targetCompanyId &&
      p.name.trim().toLowerCase() === nextName.toLowerCase(),
  );
  if (duplicate) {
    throw new DomainError(
      409,
      'DUPLICATE_POST_NAME',
      `Another post named "${duplicate.name}" already exists in ${company.name}.`,
      'name',
      { existingPostId: duplicate.id },
    );
  }

  const nextParentId =
    input.parentId === undefined
      ? post.parentId
      : input.parentId === null || String(input.parentId) === ''
        ? null
        : Number(input.parentId);

  let nextLevel = 1;
  if (nextParentId !== null) {
    if (nextParentId === post.id) {
      throw new DomainError(
        422,
        'CIRCULAR_HIERARCHY',
        'A post cannot be its own parent.',
        'parentId',
      );
    }

    const parent = state.posts.find((p) => p.id === nextParentId);
    if (!parent) {
      throw new DomainError(422, 'PARENT_NOT_FOUND', 'Selected parent post does not exist.', 'parentId');
    }
    if (parent.companyId !== targetCompanyId) {
      throw new DomainError(
        422,
        'CROSS_COMPANY_PARENT',
        `Parent post "${parent.name}" belongs to a different company and cannot be assigned.`,
        'parentId',
      );
    }

    const descendants = getDescendantIds(state, post.id);
    if (descendants.has(parent.id)) {
      throw new DomainError(
        422,
        'CIRCULAR_HIERARCHY',
        `Cannot set "${parent.name}" as parent because it is already a descendant of "${post.name}".`,
        'parentId',
      );
    }

    nextLevel = parent.level + 1;
    const relativeSubtreeDepth = getSubtreeMaxRelativeDepth(state, post.id);
    if (nextLevel + relativeSubtreeDepth > MAX_HIERARCHY_LEVEL) {
      throw new DomainError(
        422,
        'SUBTREE_DEPTH_EXCEEDED',
        `Moving "${post.name}" under "${parent.name}" (Level ${parent.level}) would push a child post to Level ${nextLevel + relativeSubtreeDepth}, exceeding the ${MAX_HIERARCHY_LEVEL}-level limit.`,
        'parentId',
        { resultingMaxLevel: nextLevel + relativeSubtreeDepth, maxLevel: MAX_HIERARCHY_LEVEL },
      );
    }
  }

  let validatedDepartmentIds: number[] | null = null;
  if (input.departmentIds !== undefined) {
    validatedDepartmentIds = validateDepartmentIdsForCompany(state, targetCompanyId, input.departmentIds);
  }

  const now = new Date().toISOString();
  post.companyId = targetCompanyId;
  post.name = nextName;
  post.code = input.code !== undefined ? input.code.trim().toUpperCase().slice(0, 10) || generateCodeFromName(nextName) : post.code;
  post.parentId = nextParentId;
  post.status = input.status === 'inactive' ? 'inactive' : input.status === 'active' ? 'active' : post.status;
  post.description = input.description !== undefined ? input.description.trim().slice(0, 320) : post.description;
  post.updatedAt = now;

  recalculateSubtreeLevels(state, post.id, nextLevel, now);

  if (validatedDepartmentIds !== null) {
    state.postDepartments = state.postDepartments.filter((m) => m.postId !== post.id);
    for (const depId of validatedDepartmentIds) {
      state.postDepartments.push({ postId: post.id, departmentId: depId, createdAt: now });
    }
  }

  return enrichPost(state, post);
}

export function syncPostDepartmentsInState(
  state: DatabaseState,
  postId: number,
  departmentIds: number[],
): EnrichedPost {
  const post = state.posts.find((p) => p.id === postId);
  if (!post) {
    throw new DomainError(404, 'POST_NOT_FOUND', `Post #${postId} was not found.`);
  }
  const uniqueIds = validateDepartmentIdsForCompany(state, post.companyId, departmentIds);
  const now = new Date().toISOString();

  state.postDepartments = state.postDepartments.filter((m) => m.postId !== post.id);
  for (const depId of uniqueIds) {
    state.postDepartments.push({ postId: post.id, departmentId: depId, createdAt: now });
  }
  post.updatedAt = now;

  return enrichPost(state, post);
}

export function deletePostInState(state: DatabaseState, postId: number): { deletedId: number; name: string } {
  const post = state.posts.find((p) => p.id === postId);
  if (!post) {
    throw new DomainError(404, 'POST_NOT_FOUND', `Post #${postId} was not found.`);
  }

  const childrenCount = state.posts.filter((p) => p.parentId === postId).length;
  if (childrenCount > 0) {
    throw new DomainError(
      422,
      'POST_HAS_CHILDREN',
      `Cannot delete "${post.name}" because ${childrenCount} child post${childrenCount === 1 ? '' : 's'} report to it. Reparent or deactivate it instead.`,
      'id',
      { childrenCount },
    );
  }

  const employeeCount = state.employees.filter((e) => e.postId === postId).length;
  if (employeeCount > 0) {
    throw new DomainError(
      422,
      'POST_HAS_EMPLOYEES',
      `Cannot delete "${post.name}" because ${employeeCount} employee${employeeCount === 1 ? ' is' : 's are'} currently assigned to it. Set status to Inactive to preserve history.`,
      'id',
      { employeeCount },
    );
  }

  state.postDepartments = state.postDepartments.filter((m) => m.postId !== postId);
  state.posts = state.posts.filter((p) => p.id !== postId);
  return { deletedId: post.id, name: post.name };
}

export function createDepartmentInState(
  state: DatabaseState,
  input: { companyId: number; name: string; code?: string },
): EnrichedDepartment {
  const companyId = Number(input.companyId);
  const company = state.companies.find((c) => c.id === companyId);
  if (!company) {
    throw new DomainError(422, 'COMPANY_NOT_FOUND', 'Please select a valid company.', 'companyId');
  }
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (name.length < 2) {
    throw new DomainError(422, 'INVALID_NAME', 'Department name must be at least 2 characters.', 'name');
  }
  const dup = state.departments.find(
    (d) => d.companyId === companyId && d.name.trim().toLowerCase() === name.toLowerCase(),
  );
  if (dup) {
    throw new DomainError(409, 'DUPLICATE_DEPARTMENT', `Department "${dup.name}" already exists in ${company.name}.`, 'name');
  }
  const dep = {
    id: state.nextIds.department++,
    companyId,
    name,
    code: (input.code?.trim().toUpperCase() || generateCodeFromName(name)).slice(0, 6),
    createdAt: new Date().toISOString(),
  };
  state.departments.push(dep);
  return { ...dep, postCount: 0, employeeCount: 0 };
}

export function createEmployeeInState(
  state: DatabaseState,
  input: {
    companyId: number;
    fullName: string;
    email: string;
    departmentId: number;
    postId: number;
    employeeCode?: string;
  },
): EnrichedEmployee {
  const companyId = Number(input.companyId);
  const company = state.companies.find((c) => c.id === companyId);
  if (!company) {
    throw new DomainError(422, 'COMPANY_NOT_FOUND', 'Valid company is required.', 'companyId');
  }
  const fullName = (input.fullName || '').trim();
  if (fullName.length < 2) {
    throw new DomainError(422, 'INVALID_NAME', 'Employee full name is required.', 'fullName');
  }
  const email = (input.email || '').trim().toLowerCase();
  if (!email.includes('@')) {
    throw new DomainError(422, 'INVALID_EMAIL', 'A valid email address is required.', 'email');
  }
  const department = state.departments.find((d) => d.id === Number(input.departmentId));
  if (!department || department.companyId !== companyId) {
    throw new DomainError(422, 'CROSS_COMPANY_DEPARTMENT', 'Department must belong to the selected company.', 'departmentId');
  }
  const post = state.posts.find((p) => p.id === Number(input.postId));
  if (!post || post.companyId !== companyId) {
    throw new DomainError(422, 'CROSS_COMPANY_POST', 'Post must belong to the selected company.', 'postId');
  }

  const id = state.nextIds.employee++;
  const emp = {
    id,
    companyId,
    employeeCode: input.employeeCode?.trim().toUpperCase() || `${company.code}-${1000 + id}`,
    fullName,
    email,
    departmentId: department.id,
    postId: post.id,
    joinedAt: new Date().toISOString().slice(0, 10),
    status: 'active' as const,
  };
  state.employees.push(emp);

  // Auto-ensure mapping exists so company-wide post reflects the employee's department
  const exists = state.postDepartments.some((m) => m.postId === post.id && m.departmentId === department.id);
  if (!exists) {
    state.postDepartments.push({ postId: post.id, departmentId: department.id, createdAt: new Date().toISOString() });
  }

  return listEmployees(state, { companyId }).find((e) => e.id === emp.id)!;
}

export function updateEmployeeInState(
  state: DatabaseState,
  employeeId: number,
  input: { departmentId?: number; postId?: number; status?: 'active' | 'inactive' },
): EnrichedEmployee {
  const emp = state.employees.find((e) => e.id === employeeId);
  if (!emp) {
    throw new DomainError(404, 'EMPLOYEE_NOT_FOUND', `Employee #${employeeId} not found.`);
  }
  if (input.departmentId !== undefined) {
    const dep = state.departments.find((d) => d.id === Number(input.departmentId));
    if (!dep || dep.companyId !== emp.companyId) {
      throw new DomainError(422, 'CROSS_COMPANY_DEPARTMENT', 'Department must belong to the employee company.', 'departmentId');
    }
    emp.departmentId = dep.id;
  }
  if (input.postId !== undefined) {
    const post = state.posts.find((p) => p.id === Number(input.postId));
    if (!post || post.companyId !== emp.companyId) {
      throw new DomainError(422, 'CROSS_COMPANY_POST', 'Post must belong to the employee company.', 'postId');
    }
    emp.postId = post.id;
  }
  if (input.status === 'active' || input.status === 'inactive') {
    emp.status = input.status;
  }

  const exists = state.postDepartments.some((m) => m.postId === emp.postId && m.departmentId === emp.departmentId);
  if (!exists) {
    state.postDepartments.push({
      postId: emp.postId,
      departmentId: emp.departmentId,
      createdAt: new Date().toISOString(),
    });
  }

  return listEmployees(state, { companyId: emp.companyId }).find((e) => e.id === emp.id)!;
}

// ---------------------------------------------------------------------------
// Integrity Audit Check
// ---------------------------------------------------------------------------

export function runIntegrityCheck(state: DatabaseState): IntegrityCheckResult {
  const postMap = new Map(state.posts.map((p) => [p.id, p]));
  const depMap = new Map(state.departments.map((d) => [d.id, d]));

  // 1. Cross-company parents
  let crossCompanyParents = 0;
  for (const post of state.posts) {
    if (post.parentId !== null) {
      const parent = postMap.get(post.parentId);
      if (!parent || parent.companyId !== post.companyId) {
        crossCompanyParents++;
      }
    }
  }

  // 2. Cycles & invalid levels
  let cycleOrLevelIssues = 0;
  for (const post of state.posts) {
    const seen = new Set<number>([post.id]);
    let depth = 1;
    let cursor = post.parentId !== null ? postMap.get(post.parentId) : undefined;
    let cycled = false;
    while (cursor) {
      if (seen.has(cursor.id)) {
        cycled = true;
        break;
      }
      seen.add(cursor.id);
      depth++;
      cursor = cursor.parentId !== null ? postMap.get(cursor.parentId) : undefined;
    }
    if (cycled || depth !== post.level || depth > MAX_HIERARCHY_LEVEL) {
      cycleOrLevelIssues++;
    }
  }

  // 3. Duplicate post names within same company
  const seenNames = new Set<string>();
  let duplicatePosts = 0;
  for (const post of state.posts) {
    const key = `${post.companyId}:${post.name.trim().toLowerCase()}`;
    if (seenNames.has(key)) duplicatePosts++;
    seenNames.add(key);
  }

  // 4. Duplicate or cross-company department mappings
  const seenMappings = new Set<string>();
  let mappingIssues = 0;
  for (const m of state.postDepartments) {
    const post = postMap.get(m.postId);
    const dep = depMap.get(m.departmentId);
    const key = `${m.postId}:${m.departmentId}`;
    if (!post || !dep || post.companyId !== dep.companyId || seenMappings.has(key)) {
      mappingIssues++;
    }
    seenMappings.add(key);
  }

  // 5. Employee post assignment preservation
  let employeeAssignmentIssues = 0;
  for (const emp of state.employees) {
    const post = postMap.get(emp.postId);
    const dep = depMap.get(emp.departmentId);
    if (!post || !dep || post.companyId !== emp.companyId || dep.companyId !== emp.companyId) {
      employeeAssignmentIssues++;
    }
  }

  const checks = [
    {
      key: 'cross_company_parents',
      label: 'Same-company parent links',
      passed: crossCompanyParents === 0,
      issueCount: crossCompanyParents,
      message: crossCompanyParents === 0 ? 'All child posts reference a parent within the same company.' : `${crossCompanyParents} invalid cross-company parent links found.`,
    },
    {
      key: 'cycles_and_levels',
      label: 'Acyclic graph & auto-calculated levels (1–4)',
      passed: cycleOrLevelIssues === 0,
      issueCount: cycleOrLevelIssues,
      message: cycleOrLevelIssues === 0 ? 'Every post has a valid acyclic chain and accurate level between 1 and 4.' : `${cycleOrLevelIssues} posts have cycles or mismatched levels.`,
    },
    {
      key: 'unique_company_posts',
      label: 'Zero duplicate posts per company',
      passed: duplicatePosts === 0,
      issueCount: duplicatePosts,
      message: duplicatePosts === 0 ? 'Each designation is defined once per company and reused across departments.' : `${duplicatePosts} duplicate post definitions detected.`,
    },
    {
      key: 'department_mappings',
      label: 'Valid unique post-department mappings',
      passed: mappingIssues === 0,
      issueCount: mappingIssues,
      message: mappingIssues === 0 ? 'All post-department mappings are unique and match company boundaries.' : `${mappingIssues} invalid or duplicate mappings detected.`,
    },
    {
      key: 'employee_assignments',
      label: 'Preserved employee post assignments',
      passed: employeeAssignmentIssues === 0,
      issueCount: employeeAssignmentIssues,
      message: employeeAssignmentIssues === 0 ? `All ${state.employees.length} employee assignments point to valid same-company posts.` : `${employeeAssignmentIssues} orphaned or mismatched employee assignments found.`,
    },
  ];

  return {
    passed: checks.every((c) => c.passed),
    checkedAt: new Date().toISOString(),
    summary: {
      totalCompanies: state.companies.length,
      totalPosts: state.posts.length,
      totalMappings: state.postDepartments.length,
      totalEmployees: state.employees.length,
    },
    checks,
  };
}
