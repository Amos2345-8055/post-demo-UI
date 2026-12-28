import type {
  AcceptanceTestSuiteResponse,
  ApiErrorBody,
  BlueprintFile,
  Company,
  EnrichedCompany,
  EnrichedDepartment,
  EnrichedEmployee,
  EnrichedPost,
  IntegrityCheckResult,
  PostStatus,
  PostTreeNode,
} from './types.ts';

export class ApiClientError extends Error {
  status: number;
  code: string;
  field?: string;
  details?: Record<string, unknown>;

  constructor(status: number, body: ApiErrorBody) {
    super(body.error || 'Request failed');
    this.status = status;
    this.code = body.code || 'ERROR';
    this.field = body.field;
    this.details = body.details;
  }
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
    ...options,
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiClientError(res.status, {
      error: payload.error || `Request failed with status ${res.status}`,
      code: payload.code || 'REQUEST_FAILED',
      field: payload.field,
      details: payload.details,
    });
  }
  return payload as T;
}

export const api = {
  getCompanies: () => request<{ data: EnrichedCompany[] }>('/api/companies'),

  getDepartments: (companyId: number) =>
    request<{ data: EnrichedDepartment[] }>(`/api/departments?companyId=${companyId}`),

  createDepartment: (input: { companyId: number; name: string; code?: string }) =>
    request<{ data: EnrichedDepartment }>('/api/departments', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  getPostTree: (companyId: number) =>
    request<{ company: Company; maxAllowedLevel: number; data: PostTreeNode[] }>(
      `/api/posts/tree?companyId=${companyId}`,
    ),

  getPosts: (params: { companyId: number; departmentId?: number; status?: string; search?: string }) => {
    const qs = new URLSearchParams({ companyId: String(params.companyId) });
    if (params.departmentId) qs.set('departmentId', String(params.departmentId));
    if (params.status && params.status !== 'all') qs.set('status', params.status);
    if (params.search?.trim()) qs.set('search', params.search.trim());
    return request<{ data: EnrichedPost[] }>(`/api/posts?${qs.toString()}`);
  },

  createPost: (input: {
    companyId: number;
    name: string;
    code?: string;
    parentId: number | null;
    status: PostStatus;
    description: string;
    departmentIds: number[];
  }) =>
    request<{ data: EnrichedPost }>('/api/posts', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  updatePost: (
    postId: number,
    input: {
      companyId: number;
      name: string;
      code?: string;
      parentId: number | null;
      status: PostStatus;
      description: string;
      departmentIds: number[];
    },
  ) =>
    request<{ data: EnrichedPost }>(`/api/posts/${postId}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    }),

  syncPostDepartments: (postId: number, departmentIds: number[]) =>
    request<{ data: EnrichedPost }>(`/api/posts/${postId}/departments`, {
      method: 'PUT',
      body: JSON.stringify({ departmentIds }),
    }),

  deletePost: (postId: number) =>
    request<{ data: { deletedId: number; name: string } }>(`/api/posts/${postId}`, {
      method: 'DELETE',
    }),

  getEmployees: (companyId: number) =>
    request<{ data: EnrichedEmployee[] }>(`/api/employees?companyId=${companyId}`),

  createEmployee: (input: {
    companyId: number;
    fullName: string;
    email: string;
    departmentId: number;
    postId: number;
  }) =>
    request<{ data: EnrichedEmployee }>('/api/employees', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  updateEmployee: (id: number, input: { departmentId?: number; postId?: number; status?: 'active' | 'inactive' }) =>
    request<{ data: EnrichedEmployee }>(`/api/employees/${id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    }),

  runIntegrityCheck: () => request<{ data: IntegrityCheckResult }>('/api/integrity/check'),

  runAcceptanceTests: () =>
    request<{ data: AcceptanceTestSuiteResponse }>('/api/tests/run', { method: 'POST' }),

  getBlueprints: () => request<{ data: BlueprintFile[] }>('/api/blueprint'),

  resetDemo: () => request<{ data: { reset: boolean } }>('/api/reset-demo', { method: 'POST' }),
};
