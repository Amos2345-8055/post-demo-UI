export type PostStatus = 'active' | 'inactive';

export interface Company {
  id: number;
  name: string;
  code: string;
  industry: string;
  createdAt: string;
}

export interface Department {
  id: number;
  companyId: number;
  name: string;
  code: string;
  createdAt: string;
}

export interface Post {
  id: number;
  companyId: number;
  name: string;
  code: string;
  parentId: number | null;
  level: number;
  status: PostStatus;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface PostDepartmentMapping {
  postId: number;
  departmentId: number;
  createdAt: string;
}

export interface Employee {
  id: number;
  companyId: number;
  employeeCode: string;
  fullName: string;
  email: string;
  departmentId: number;
  postId: number;
  joinedAt: string;
  status: 'active' | 'inactive';
}

export interface DatabaseState {
  nextIds: {
    company: number;
    department: number;
    post: number;
    employee: number;
  };
  companies: Company[];
  departments: Department[];
  posts: Post[];
  postDepartments: PostDepartmentMapping[];
  employees: Employee[];
}

export interface EnrichedCompany extends Company {
  departmentCount: number;
  postCount: number;
  activePostCount: number;
  employeeCount: number;
  mappingCount: number;
  maxLevel: number;
}

export interface EnrichedDepartment extends Department {
  postCount: number;
  employeeCount: number;
}

export interface EnrichedPost extends Post {
  companyName: string;
  parentName: string | null;
  childCount: number;
  departmentIds: number[];
  departments: Array<{ id: number; name: string; code: string }>;
  employeeCount: number;
  ancestorPath: Array<{ id: number; name: string; level: number }>;
  blockedParentIds: number[];
}

export interface PostTreeNode extends EnrichedPost {
  children: PostTreeNode[];
  subtreeEmployeeCount: number;
}

export interface EnrichedEmployee extends Employee {
  companyName: string;
  departmentName: string;
  postName: string;
  postLevel: number;
  postStatus: PostStatus;
  reportingPath: string[];
}

export interface ApiErrorBody {
  error: string;
  code: string;
  field?: string;
  details?: Record<string, unknown>;
}

export interface IntegrityCheckResult {
  passed: boolean;
  checkedAt: string;
  summary: {
    totalCompanies: number;
    totalPosts: number;
    totalMappings: number;
    totalEmployees: number;
  };
  checks: Array<{
    key: string;
    label: string;
    passed: boolean;
    issueCount: number;
    message: string;
  }>;
}

export interface AcceptanceTestResult {
  id: number;
  title: string;
  category: 'Hierarchy' | 'Validation' | 'Multi-Department' | 'Multi-Company' | 'Data Safety';
  passed: boolean;
  expectedStatus: number;
  actualStatus: number;
  ruleCode: string;
  message: string;
  durationMs: number;
  sampleOutput?: string;
}

export interface AcceptanceTestSuiteResponse {
  runAt: string;
  total: number;
  passed: number;
  failed: number;
  allPassed: boolean;
  results: AcceptanceTestResult[];
}

export interface BlueprintFile {
  id: string;
  title: string;
  path: string;
  language: 'php' | 'dart' | 'bash' | 'sql';
  category: 'Migration' | 'Model' | 'Validation' | 'Controller' | 'Routes' | 'Flutter' | 'Commands';
  summary: string;
  code: string;
}
