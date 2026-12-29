import { LocalDomainError, localStore } from './localStore.ts';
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

// GitHub Pages serves static files only (no Express /api backend).
// Automatically switch to the browser localStorage engine when hosted on *.github.io.
let forceLocalMode =
  typeof window !== 'undefined' && window.location.hostname.endsWith('.github.io');

function runLocal<T>(fn: () => T): Promise<T> {
  try {
    return Promise.resolve(fn());
  } catch (err) {
    if (err instanceof LocalDomainError) {
      return Promise.reject(
        new ApiClientError(err.status, {
          error: err.message,
          code: err.code,
          field: err.field,
          details: err.details,
        }),
      );
    }
    return Promise.reject(
      new ApiClientError(500, {
        error: err instanceof Error ? err.message : 'Local action failed',
        code: 'LOCAL_ERROR',
      }),
    );
  }
}

async function request<T>(url: string, options?: RequestInit, fallback?: () => T): Promise<T> {
  if (forceLocalMode && fallback) {
    return runLocal(fallback);
  }

  try {
    const res = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers ?? {}),
      },
      ...options,
    });

    const contentType = res.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json') && fallback) {
      forceLocalMode = true;
      return runLocal(fallback);
    }

    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 404 && !payload.code && fallback) {
        forceLocalMode = true;
        return runLocal(fallback);
      }
      throw new ApiClientError(res.status, {
        error: payload.error || `Request failed with status ${res.status}`,
        code: payload.code || 'REQUEST_FAILED',
        field: payload.field,
        details: payload.details,
      });
    }
    return payload as T;
  } catch (err) {
    if (err instanceof ApiClientError) throw err;
    if (fallback) {
      forceLocalMode = true;
      return runLocal(fallback);
    }
    throw err;
  }
}

export const api = {
  getCompanies: () =>
    request<{ data: EnrichedCompany[] }>('/api/companies', undefined, () => ({
      data: localStore.getCompanies(),
    })),

  getDepartments: (companyId: number) =>
    request<{ data: EnrichedDepartment[] }>(`/api/departments?companyId=${companyId}`, undefined, () => ({
      data: localStore.getDepartments(companyId),
    })),

  createDepartment: (input: { companyId: number; name: string; code?: string }) =>
    request<{ data: EnrichedDepartment }>(
      '/api/departments',
      { method: 'POST', body: JSON.stringify(input) },
      () => ({ data: localStore.createDepartment(input) }),
    ),

  getPostTree: (companyId: number) =>
    request<{ company: Company; maxAllowedLevel: number; data: PostTreeNode[] }>(
      `/api/posts/tree?companyId=${companyId}`,
      undefined,
      () => {
        const company = localStore.getCompanies().find((c) => c.id === companyId)!;
        return { company, maxAllowedLevel: 4, data: localStore.getPostTree(companyId) };
      },
    ),

  getPosts: (params: { companyId: number; departmentId?: number; status?: string; search?: string }) => {
    const qs = new URLSearchParams({ companyId: String(params.companyId) });
    if (params.departmentId) qs.set('departmentId', String(params.departmentId));
    if (params.status && params.status !== 'all') qs.set('status', params.status);
    if (params.search?.trim()) qs.set('search', params.search.trim());
    return request<{ data: EnrichedPost[] }>(`/api/posts?${qs.toString()}`, undefined, () => ({
      data: localStore.getPosts(params),
    }));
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
    request<{ data: EnrichedPost }>(
      '/api/posts',
      { method: 'POST', body: JSON.stringify(input) },
      () => ({ data: localStore.createPost(input) }),
    ),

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
    request<{ data: EnrichedPost }>(
      `/api/posts/${postId}`,
      { method: 'PUT', body: JSON.stringify(input) },
      () => ({ data: localStore.updatePost(postId, input) }),
    ),

  syncPostDepartments: (postId: number, departmentIds: number[]) =>
    request<{ data: EnrichedPost }>(
      `/api/posts/${postId}/departments`,
      { method: 'PUT', body: JSON.stringify({ departmentIds }) },
      () => ({ data: localStore.syncPostDepartments(postId, departmentIds) }),
    ),

  deletePost: (postId: number) =>
    request<{ data: { deletedId: number; name: string } }>(
      `/api/posts/${postId}`,
      { method: 'DELETE' },
      () => ({ data: localStore.deletePost(postId) }),
    ),

  getEmployees: (companyId: number) =>
    request<{ data: EnrichedEmployee[] }>(`/api/employees?companyId=${companyId}`, undefined, () => ({
      data: localStore.getEmployees(companyId),
    })),

  createEmployee: (input: {
    companyId: number;
    fullName: string;
    email: string;
    departmentId: number;
    postId: number;
  }) =>
    request<{ data: EnrichedEmployee }>(
      '/api/employees',
      { method: 'POST', body: JSON.stringify(input) },
      () => ({ data: localStore.createEmployee(input) }),
    ),

  updateEmployee: (id: number, input: { departmentId?: number; postId?: number; status?: 'active' | 'inactive' }) =>
    request<{ data: EnrichedEmployee }>(
      `/api/employees/${id}`,
      { method: 'PUT', body: JSON.stringify(input) },
      () => ({ data: localStore.updateEmployee(id, input) }),
    ),

  runIntegrityCheck: () => request<{ data: IntegrityCheckResult }>('/api/integrity/check'),

  runAcceptanceTests: () =>
    request<{ data: AcceptanceTestSuiteResponse }>('/api/tests/run', { method: 'POST' }),

  getBlueprints: () => request<{ data: BlueprintFile[] }>('/api/blueprint'),

  resetDemo: () =>
    request<{ data: { reset: boolean } }>(
      '/api/reset-demo',
      { method: 'POST' },
      () => {
        localStore.resetDemo();
        return { data: { reset: true } };
      },
    ),
};
