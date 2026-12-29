import type {
  DatabaseState,
  EnrichedCompany,
  EnrichedDepartment,
  EnrichedEmployee,
  EnrichedPost,
  Post,
  PostStatus,
  PostTreeNode,
} from './types.ts';

const STORAGE_KEY = 'greenheap_hrm_task03_v1';
const MAX_HIERARCHY_LEVEL = 4;

export class LocalDomainError extends Error {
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

function createSeedState(): DatabaseState {
  const now = '2026-11-15T09:00:00.000Z';
  return {
    nextIds: { company: 3, department: 10, post: 13, employee: 13 },
    companies: [
      { id: 1, name: 'GreenHeap Technologies', code: 'GHT', industry: 'Enterprise Software', createdAt: '2025-01-12T08:00:00.000Z' },
      { id: 2, name: 'Solstice Logistics', code: 'SLX', industry: 'Supply Chain & Fleet', createdAt: '2025-03-04T08:00:00.000Z' },
    ],
    departments: [
      { id: 1, companyId: 1, name: 'Engineering', code: 'ENG', createdAt: now },
      { id: 2, companyId: 1, name: 'Product Management', code: 'PRD', createdAt: now },
      { id: 3, companyId: 1, name: 'Operations', code: 'OPS', createdAt: now },
      { id: 4, companyId: 1, name: 'Human Resources', code: 'HRD', createdAt: now },
      { id: 5, companyId: 1, name: 'Finance', code: 'FIN', createdAt: now },
      { id: 6, companyId: 2, name: 'Fleet Operations', code: 'FLT', createdAt: now },
      { id: 7, companyId: 2, name: 'Dispatch Control', code: 'DSP', createdAt: now },
      { id: 8, companyId: 2, name: 'Warehouse', code: 'WHR', createdAt: now },
      { id: 9, companyId: 2, name: 'Compliance', code: 'CMP', createdAt: now },
    ],
    posts: [
      { id: 1, companyId: 1, name: 'Manager', code: 'MGR', parentId: null, level: 1, status: 'active', description: 'Owns departmental strategy, delivery targets, and budget accountability.', createdAt: now, updatedAt: now },
      { id: 2, companyId: 1, name: 'Team Leader', code: 'TLD', parentId: 1, level: 2, status: 'active', description: 'Coordinates sprint execution, reviews output, and mentors individual contributors.', createdAt: now, updatedAt: now },
      { id: 3, companyId: 1, name: 'Senior Employee', code: 'SNR', parentId: 2, level: 3, status: 'active', description: 'Leads complex technical or operational initiatives with minimal supervision.', createdAt: now, updatedAt: now },
      { id: 4, companyId: 1, name: 'Junior Employee', code: 'JNR', parentId: 3, level: 4, status: 'active', description: 'Executes guided tasks and develops domain proficiency under senior mentorship.', createdAt: now, updatedAt: now },
      { id: 5, companyId: 1, name: 'Operations Lead', code: 'OPL', parentId: 1, level: 2, status: 'active', description: 'Cross-functional operational lead coordinating vendors, SLAs, and compliance.', createdAt: now, updatedAt: now },
      { id: 6, companyId: 1, name: 'Associate Analyst', code: 'ASC', parentId: 5, level: 3, status: 'active', description: 'Maintains operational reporting, reconciliations, and recurring workflows.', createdAt: now, updatedAt: now },
      { id: 7, companyId: 1, name: 'Trainee', code: 'TRN', parentId: 6, level: 4, status: 'inactive', description: 'Legacy onboarding designation retained to preserve historical employee assignments.', createdAt: now, updatedAt: now },
      { id: 8, companyId: 2, name: 'Director', code: 'DIR', parentId: null, level: 1, status: 'active', description: 'Oversees regional logistics corridors, fleet safety, and carrier contracts.', createdAt: now, updatedAt: now },
      { id: 9, companyId: 2, name: 'Hub Supervisor', code: 'HSP', parentId: 8, level: 2, status: 'active', description: 'Directs shift throughput across dispatch bays and warehouse zones.', createdAt: now, updatedAt: now },
      { id: 10, companyId: 2, name: 'Shift Coordinator', code: 'SHC', parentId: 9, level: 3, status: 'active', description: 'Schedules drivers, monitors route exceptions, and handles escalations.', createdAt: now, updatedAt: now },
      { id: 11, companyId: 2, name: 'Route Specialist', code: 'RTS', parentId: 10, level: 4, status: 'active', description: 'Executes live load dispatch and delivery confirmation checks.', createdAt: now, updatedAt: now },
      { id: 12, companyId: 2, name: 'Safety Officer', code: 'SFT', parentId: 8, level: 2, status: 'active', description: 'Audits regulatory standards, driver rest logs, and incident responses.', createdAt: now, updatedAt: now },
    ],
    postDepartments: [
      { postId: 1, departmentId: 1, createdAt: now }, { postId: 1, departmentId: 2, createdAt: now }, { postId: 1, departmentId: 3, createdAt: now }, { postId: 1, departmentId: 4, createdAt: now }, { postId: 1, departmentId: 5, createdAt: now },
      { postId: 2, departmentId: 1, createdAt: now }, { postId: 2, departmentId: 2, createdAt: now }, { postId: 2, departmentId: 3, createdAt: now },
      { postId: 3, departmentId: 1, createdAt: now }, { postId: 3, departmentId: 2, createdAt: now }, { postId: 3, departmentId: 4, createdAt: now },
      { postId: 4, departmentId: 1, createdAt: now }, { postId: 4, departmentId: 2, createdAt: now }, { postId: 4, departmentId: 3, createdAt: now }, { postId: 4, departmentId: 5, createdAt: now },
      { postId: 5, departmentId: 3, createdAt: now }, { postId: 5, departmentId: 5, createdAt: now },
      { postId: 6, departmentId: 3, createdAt: now }, { postId: 6, departmentId: 4, createdAt: now }, { postId: 6, departmentId: 5, createdAt: now },
      { postId: 7, departmentId: 3, createdAt: now },
      { postId: 8, departmentId: 6, createdAt: now }, { postId: 8, departmentId: 7, createdAt: now }, { postId: 8, departmentId: 8, createdAt: now },
      { postId: 9, departmentId: 6, createdAt: now }, { postId: 9, departmentId: 8, createdAt: now },
      { postId: 10, departmentId: 7, createdAt: now }, { postId: 10, departmentId: 8, createdAt: now },
      { postId: 11, departmentId: 6, createdAt: now }, { postId: 11, departmentId: 7, createdAt: now },
      { postId: 12, departmentId: 6, createdAt: now }, { postId: 12, departmentId: 9, createdAt: now },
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

function load(): DatabaseState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedState();
      save(seed);
      return seed;
    }
    return JSON.parse(raw) as DatabaseState;
  } catch {
    return createSeedState();
  }
}

function save(state: DatabaseState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

function generateCodeFromName(name: string): string {
  const cleaned = name.trim().toUpperCase().replace(/[^A-Z0-9\s]/g, '').split(/\s+/).filter(Boolean);
  if (cleaned.length === 0) return 'PST';
  if (cleaned.length === 1) return cleaned[0].slice(0, 4);
  return cleaned.slice(0, 3).map((p) => p.slice(0, cleaned.length === 2 ? 2 : 1)).join('');
}

function getDescendantIds(state: DatabaseState, postId: number): Set<number> {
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
      if (kids) for (const k of kids) stack.push(k);
    }
  }
  return result;
}

function getSubtreeMaxRelativeDepth(state: DatabaseState, postId: number): number {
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

function getAncestorPath(state: DatabaseState, postId: number) {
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

function recalculateSubtreeLevels(state: DatabaseState, rootId: number, rootLevel: number, updatedAt: string) {
  const childrenByParent = new Map<number, Post[]>();
  for (const post of state.posts) {
    if (post.parentId !== null) {
      const list = childrenByParent.get(post.parentId) ?? [];
      list.push(post);
      childrenByParent.set(post.parentId, list);
    }
  }
  const visited = new Set<number>();
  const queue = [{ id: rootId, level: rootLevel }];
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
    for (const kid of childrenByParent.get(item.id) ?? []) {
      queue.push({ id: kid.id, level: item.level + 1 });
    }
  }
}

function validateDeptIds(state: DatabaseState, companyId: number, ids: number[]): number[] {
  const unique = Array.from(new Set(ids.map((id) => Number(id))));
  for (const depId of unique) {
    const dep = state.departments.find((d) => d.id === depId);
    if (!dep) throw new LocalDomainError(422, 'DEPARTMENT_NOT_FOUND', `Department #${depId} does not exist.`, 'departmentIds');
    if (dep.companyId !== companyId) {
      throw new LocalDomainError(422, 'CROSS_COMPANY_DEPARTMENT', `Department "${dep.name}" belongs to another company.`, 'departmentIds');
    }
  }
  return unique;
}

function enrichPost(state: DatabaseState, post: Post): EnrichedPost {
  const company = state.companies.find((c) => c.id === post.companyId);
  const parent = post.parentId !== null ? state.posts.find((p) => p.id === post.parentId) : undefined;
  const departments = state.postDepartments
    .filter((m) => m.postId === post.id)
    .map((m) => state.departments.find((d) => d.id === m.departmentId))
    .filter((d): d is NonNullable<typeof d> => Boolean(d))
    .map((d) => ({ id: d.id, name: d.name, code: d.code }));
  return {
    ...post,
    companyName: company?.name ?? 'Unknown Company',
    parentName: parent?.name ?? null,
    childCount: state.posts.filter((p) => p.parentId === post.id).length,
    departmentIds: departments.map((d) => d.id),
    departments,
    employeeCount: state.employees.filter((e) => e.postId === post.id).length,
    ancestorPath: getAncestorPath(state, post.id),
    blockedParentIds: [post.id, ...Array.from(getDescendantIds(state, post.id))],
  };
}

export const localStore = {
  getCompanies(): EnrichedCompany[] {
    const state = load();
    return state.companies.map((company) => {
      const companyPosts = state.posts.filter((p) => p.companyId === company.id);
      const companyPostIds = new Set(companyPosts.map((p) => p.id));
      return {
        ...company,
        departmentCount: state.departments.filter((d) => d.companyId === company.id).length,
        postCount: companyPosts.length,
        activePostCount: companyPosts.filter((p) => p.status === 'active').length,
        employeeCount: state.employees.filter((e) => e.companyId === company.id).length,
        mappingCount: state.postDepartments.filter((m) => companyPostIds.has(m.postId)).length,
        maxLevel: companyPosts.reduce((max, p) => Math.max(max, p.level), 0),
      };
    });
  },

  getDepartments(companyId: number): EnrichedDepartment[] {
    const state = load();
    return state.departments
      .filter((d) => d.companyId === companyId)
      .map((dep) => ({
        ...dep,
        postCount: state.postDepartments.filter((m) => m.departmentId === dep.id).length,
        employeeCount: state.employees.filter((e) => e.departmentId === dep.id).length,
      }));
  },

  createDepartment(input: { companyId: number; name: string; code?: string }): EnrichedDepartment {
    const state = load();
    const company = state.companies.find((c) => c.id === Number(input.companyId));
    if (!company) throw new LocalDomainError(422, 'COMPANY_NOT_FOUND', 'Please select a valid company.', 'companyId');
    const name = input.name.trim();
    if (name.length < 2) throw new LocalDomainError(422, 'INVALID_NAME', 'Department name must be at least 2 characters.', 'name');
    const dup = state.departments.find((d) => d.companyId === company.id && d.name.trim().toLowerCase() === name.toLowerCase());
    if (dup) throw new LocalDomainError(409, 'DUPLICATE_DEPARTMENT', `Department "${dup.name}" already exists in ${company.name}.`, 'name');
    const dep = {
      id: state.nextIds.department++,
      companyId: company.id,
      name,
      code: (input.code?.trim().toUpperCase() || generateCodeFromName(name)).slice(0, 6),
      createdAt: new Date().toISOString(),
    };
    state.departments.push(dep);
    save(state);
    return { ...dep, postCount: 0, employeeCount: 0 };
  },

  getPosts(params: { companyId: number; departmentId?: number; status?: string; search?: string }): EnrichedPost[] {
    const state = load();
    let posts = state.posts.filter((p) => p.companyId === params.companyId);
    if (params.status && (params.status === 'active' || params.status === 'inactive')) {
      posts = posts.filter((p) => p.status === params.status);
    }
    if (params.departmentId) {
      const allowed = new Set(state.postDepartments.filter((m) => m.departmentId === params.departmentId).map((m) => m.postId));
      posts = posts.filter((p) => allowed.has(p.id));
    }
    if (params.search?.trim()) {
      const q = params.search.trim().toLowerCase();
      posts = posts.filter((p) => p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
    }
    return posts.map((p) => enrichPost(state, p)).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
  },

  getPostTree(companyId: number): PostTreeNode[] {
    const state = load();
    const companyPosts = state.posts.filter((p) => p.companyId === companyId).map((p) => enrichPost(state, p));
    const byId = new Map<number, PostTreeNode>();
    for (const post of companyPosts) byId.set(post.id, { ...post, children: [], subtreeEmployeeCount: post.employeeCount });
    const roots: PostTreeNode[] = [];
    for (const node of byId.values()) {
      if (node.parentId !== null && byId.has(node.parentId)) byId.get(node.parentId)!.children.push(node);
      else roots.push(node);
    }
    const sortAndSum = (node: PostTreeNode): number => {
      node.children.sort((a, b) => a.name.localeCompare(b.name));
      let total = node.employeeCount;
      for (const child of node.children) total += sortAndSum(child);
      node.subtreeEmployeeCount = total;
      return total;
    };
    roots.sort((a, b) => a.name.localeCompare(b.name));
    for (const root of roots) sortAndSum(root);
    return roots;
  },

  createPost(input: { companyId: number; name: string; code?: string; parentId: number | null; status: PostStatus; description: string; departmentIds: number[] }): EnrichedPost {
    const state = load();
    const company = state.companies.find((c) => c.id === Number(input.companyId));
    if (!company) throw new LocalDomainError(422, 'COMPANY_NOT_FOUND', 'Please select a valid company.', 'companyId');
    const name = input.name.trim();
    if (name.length < 2) throw new LocalDomainError(422, 'INVALID_NAME', 'Post name must be at least 2 characters long.', 'name');
    const dup = state.posts.find((p) => p.companyId === company.id && p.name.trim().toLowerCase() === name.toLowerCase());
    if (dup) throw new LocalDomainError(409, 'DUPLICATE_POST_NAME', `A post named "${dup.name}" already exists in ${company.name}.`, 'name');

    let computedLevel = 1;
    if (input.parentId !== null) {
      const parent = state.posts.find((p) => p.id === input.parentId);
      if (!parent) throw new LocalDomainError(422, 'PARENT_NOT_FOUND', 'Selected parent post does not exist.', 'parentId');
      if (parent.companyId !== company.id) throw new LocalDomainError(422, 'CROSS_COMPANY_PARENT', 'Parent post belongs to another company.', 'parentId');
      computedLevel = parent.level + 1;
      if (computedLevel > MAX_HIERARCHY_LEVEL) {
        throw new LocalDomainError(422, 'MAX_DEPTH_EXCEEDED', `Maximum hierarchy depth is ${MAX_HIERARCHY_LEVEL} levels.`, 'parentId');
      }
    }

    const validDepts = validateDeptIds(state, company.id, input.departmentIds || []);
    const now = new Date().toISOString();
    const post: Post = {
      id: state.nextIds.post++,
      companyId: company.id,
      name,
      code: (input.code?.trim().toUpperCase() || generateCodeFromName(name)).slice(0, 10),
      parentId: input.parentId,
      level: computedLevel,
      status: input.status === 'inactive' ? 'inactive' : 'active',
      description: input.description.trim().slice(0, 320),
      createdAt: now,
      updatedAt: now,
    };
    state.posts.push(post);
    for (const depId of validDepts) state.postDepartments.push({ postId: post.id, departmentId: depId, createdAt: now });
    save(state);
    return enrichPost(state, post);
  },

  updatePost(postId: number, input: { companyId: number; name: string; code?: string; parentId: number | null; status: PostStatus; description: string; departmentIds: number[] }): EnrichedPost {
    const state = load();
    const post = state.posts.find((p) => p.id === postId);
    if (!post) throw new LocalDomainError(404, 'POST_NOT_FOUND', `Post #${postId} was not found.`);
    const targetCompanyId = Number(input.companyId);
    const company = state.companies.find((c) => c.id === targetCompanyId);
    if (!company) throw new LocalDomainError(422, 'COMPANY_NOT_FOUND', 'Please select a valid company.', 'companyId');

    if (targetCompanyId !== post.companyId) {
      const locked = state.posts.some((p) => p.parentId === post.id) || state.employees.some((e) => e.postId === post.id) || state.postDepartments.some((m) => m.postId === post.id);
      if (locked) throw new LocalDomainError(422, 'COMPANY_CHANGE_BLOCKED', 'Cannot change company while post has children, mappings, or assigned employees.', 'companyId');
    }

    const name = input.name.trim();
    if (name.length < 2) throw new LocalDomainError(422, 'INVALID_NAME', 'Post name must be at least 2 characters long.', 'name');
    const dup = state.posts.find((p) => p.id !== post.id && p.companyId === targetCompanyId && p.name.trim().toLowerCase() === name.toLowerCase());
    if (dup) throw new LocalDomainError(409, 'DUPLICATE_POST_NAME', `Another post named "${dup.name}" already exists in ${company.name}.`, 'name');

    let nextLevel = 1;
    if (input.parentId !== null) {
      if (input.parentId === post.id) throw new LocalDomainError(422, 'CIRCULAR_HIERARCHY', 'A post cannot be its own parent.', 'parentId');
      const parent = state.posts.find((p) => p.id === input.parentId);
      if (!parent) throw new LocalDomainError(422, 'PARENT_NOT_FOUND', 'Selected parent post does not exist.', 'parentId');
      if (parent.companyId !== targetCompanyId) throw new LocalDomainError(422, 'CROSS_COMPANY_PARENT', 'Parent post belongs to another company.', 'parentId');
      if (getDescendantIds(state, post.id).has(parent.id)) {
        throw new LocalDomainError(422, 'CIRCULAR_HIERARCHY', `Cannot set "${parent.name}" as parent because it is a descendant of "${post.name}".`, 'parentId');
      }
      nextLevel = parent.level + 1;
      const rel = getSubtreeMaxRelativeDepth(state, post.id);
      if (nextLevel + rel > MAX_HIERARCHY_LEVEL) {
        throw new LocalDomainError(422, 'SUBTREE_DEPTH_EXCEEDED', `Moving "${post.name}" here would exceed the ${MAX_HIERARCHY_LEVEL}-level limit.`, 'parentId');
      }
    }

    const validDepts = validateDeptIds(state, targetCompanyId, input.departmentIds || []);
    const now = new Date().toISOString();
    post.companyId = targetCompanyId;
    post.name = name;
    post.code = input.code?.trim().toUpperCase().slice(0, 10) || generateCodeFromName(name);
    post.parentId = input.parentId;
    post.status = input.status;
    post.description = input.description.trim().slice(0, 320);
    post.updatedAt = now;
    recalculateSubtreeLevels(state, post.id, nextLevel, now);
    state.postDepartments = state.postDepartments.filter((m) => m.postId !== post.id);
    for (const depId of validDepts) state.postDepartments.push({ postId: post.id, departmentId: depId, createdAt: now });
    save(state);
    return enrichPost(state, post);
  },

  syncPostDepartments(postId: number, departmentIds: number[]): EnrichedPost {
    const state = load();
    const post = state.posts.find((p) => p.id === postId);
    if (!post) throw new LocalDomainError(404, 'POST_NOT_FOUND', `Post #${postId} was not found.`);
    const valid = validateDeptIds(state, post.companyId, departmentIds);
    const now = new Date().toISOString();
    state.postDepartments = state.postDepartments.filter((m) => m.postId !== post.id);
    for (const depId of valid) state.postDepartments.push({ postId: post.id, departmentId: depId, createdAt: now });
    post.updatedAt = now;
    save(state);
    return enrichPost(state, post);
  },

  deletePost(postId: number): { deletedId: number; name: string } {
    const state = load();
    const post = state.posts.find((p) => p.id === postId);
    if (!post) throw new LocalDomainError(404, 'POST_NOT_FOUND', `Post #${postId} was not found.`);
    const childrenCount = state.posts.filter((p) => p.parentId === postId).length;
    if (childrenCount > 0) throw new LocalDomainError(422, 'POST_HAS_CHILDREN', `Cannot delete "${post.name}" because ${childrenCount} child post(s) report to it.`);
    const empCount = state.employees.filter((e) => e.postId === postId).length;
    if (empCount > 0) throw new LocalDomainError(422, 'POST_HAS_EMPLOYEES', `Cannot delete "${post.name}" because ${empCount} employee(s) are assigned to it. Deactivate it instead.`);
    state.postDepartments = state.postDepartments.filter((m) => m.postId !== postId);
    state.posts = state.posts.filter((p) => p.id !== postId);
    save(state);
    return { deletedId: post.id, name: post.name };
  },

  getEmployees(companyId: number): EnrichedEmployee[] {
    const state = load();
    return state.employees
      .filter((e) => e.companyId === companyId)
      .map((emp) => {
        const company = state.companies.find((c) => c.id === emp.companyId);
        const dep = state.departments.find((d) => d.id === emp.departmentId);
        const post = state.posts.find((p) => p.id === emp.postId);
        return {
          ...emp,
          companyName: company?.name ?? 'Unknown',
          departmentName: dep?.name ?? 'Unassigned',
          postName: post?.name ?? 'Missing Post',
          postLevel: post?.level ?? 0,
          postStatus: post?.status ?? 'inactive',
          reportingPath: post ? getAncestorPath(state, post.id).map((a) => a.name) : [],
        };
      })
      .sort((a, b) => a.postLevel - b.postLevel || a.fullName.localeCompare(b.fullName));
  },

  createEmployee(input: { companyId: number; fullName: string; email: string; departmentId: number; postId: number }): EnrichedEmployee {
    const state = load();
    const company = state.companies.find((c) => c.id === Number(input.companyId));
    if (!company) throw new LocalDomainError(422, 'COMPANY_NOT_FOUND', 'Valid company is required.', 'companyId');
    const dep = state.departments.find((d) => d.id === Number(input.departmentId));
    if (!dep || dep.companyId !== company.id) throw new LocalDomainError(422, 'CROSS_COMPANY_DEPARTMENT', 'Department must belong to the selected company.', 'departmentId');
    const post = state.posts.find((p) => p.id === Number(input.postId));
    if (!post || post.companyId !== company.id) throw new LocalDomainError(422, 'CROSS_COMPANY_POST', 'Post must belong to the selected company.', 'postId');
    const id = state.nextIds.employee++;
    state.employees.push({
      id,
      companyId: company.id,
      employeeCode: `${company.code}-${1000 + id}`,
      fullName: input.fullName.trim(),
      email: input.email.trim().toLowerCase(),
      departmentId: dep.id,
      postId: post.id,
      joinedAt: new Date().toISOString().slice(0, 10),
      status: 'active',
    });
    if (!state.postDepartments.some((m) => m.postId === post.id && m.departmentId === dep.id)) {
      state.postDepartments.push({ postId: post.id, departmentId: dep.id, createdAt: new Date().toISOString() });
    }
    save(state);
    return this.getEmployees(company.id).find((e) => e.id === id)!;
  },

  updateEmployee(id: number, input: { departmentId?: number; postId?: number; status?: 'active' | 'inactive' }): EnrichedEmployee {
    const state = load();
    const emp = state.employees.find((e) => e.id === id);
    if (!emp) throw new LocalDomainError(404, 'EMPLOYEE_NOT_FOUND', `Employee #${id} not found.`);
    if (input.departmentId !== undefined) {
      const dep = state.departments.find((d) => d.id === Number(input.departmentId));
      if (!dep || dep.companyId !== emp.companyId) throw new LocalDomainError(422, 'CROSS_COMPANY_DEPARTMENT', 'Department must belong to the employee company.');
      emp.departmentId = dep.id;
    }
    if (input.postId !== undefined) {
      const post = state.posts.find((p) => p.id === Number(input.postId));
      if (!post || post.companyId !== emp.companyId) throw new LocalDomainError(422, 'CROSS_COMPANY_POST', 'Post must belong to the employee company.');
      emp.postId = post.id;
    }
    if (input.status === 'active' || input.status === 'inactive') emp.status = input.status;
    if (!state.postDepartments.some((m) => m.postId === emp.postId && m.departmentId === emp.departmentId)) {
      state.postDepartments.push({ postId: emp.postId, departmentId: emp.departmentId, createdAt: new Date().toISOString() });
    }
    save(state);
    return this.getEmployees(emp.companyId).find((e) => e.id === emp.id)!;
  },

  resetDemo(): void {
    save(createSeedState());
  },
};
