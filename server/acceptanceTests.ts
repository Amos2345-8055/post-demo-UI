import type { AcceptanceTestResult, AcceptanceTestSuiteResponse, DatabaseState } from '../src/types.ts';
import {
  DomainError,
  cloneState,
  createPostInState,
  createSeedState,
  deletePostInState,
  syncPostDepartmentsInState,
  updatePostInState,
} from './store.ts';

function runCase(
  id: number,
  title: string,
  category: AcceptanceTestResult['category'],
  expectedStatus: number,
  fn: () => { actualStatus: number; ruleCode: string; message: string; passed: boolean; sampleOutput?: string },
): AcceptanceTestResult {
  const started = performance.now();
  try {
    const out = fn();
    return {
      id,
      title,
      category,
      expectedStatus,
      actualStatus: out.actualStatus,
      ruleCode: out.ruleCode,
      message: out.message,
      passed: out.passed,
      sampleOutput: out.sampleOutput,
      durationMs: Number((performance.now() - started).toFixed(2)),
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unexpected error';
    return {
      id,
      title,
      category,
      expectedStatus,
      actualStatus: 500,
      ruleCode: 'UNEXPECTED_ERROR',
      message: msg,
      passed: false,
      durationMs: Number((performance.now() - started).toFixed(2)),
    };
  }
}

export function runAcceptanceTestSuite(liveState: DatabaseState): AcceptanceTestSuiteResponse {
  // Run hierarchy creation tests on a fresh isolated sandbox with Company 1 & 2 departments
  const sandbox: DatabaseState = createSeedState();
  sandbox.posts = [];
  sandbox.postDepartments = [];
  sandbox.employees = [];
  sandbox.nextIds.post = 1;
  sandbox.nextIds.employee = 1;

  let managerId = 0;
  let teamLeaderId = 0;
  let seniorId = 0;
  let juniorId = 0;

  const results: AcceptanceTestResult[] = [];

  // 1. Create Manager as root post
  results.push(
    runCase(1, 'Create Manager as a root post', 'Hierarchy', 201, () => {
      const created = createPostInState(sandbox, {
        companyId: 1,
        name: 'Manager',
        parentId: null,
        status: 'active',
        level: 4, // Deliberately send wrong level to verify server ignores client level
      });
      managerId = created.id;
      const ok = created.parentId === null && created.level === 1;
      return {
        passed: ok,
        actualStatus: 201,
        ruleCode: 'ROOT_CREATED',
        message: ok
          ? 'Created "Manager" with parent_id = null and auto-calculated level 1 (ignored client level override).'
          : `Expected level 1 & null parent, got level ${created.level}.`,
        sampleOutput: `id=${created.id}, parentId=null, level=${created.level}`,
      };
    }),
  );

  // 2. Create Team Leader under Manager
  results.push(
    runCase(2, 'Create Team Leader under Manager', 'Hierarchy', 201, () => {
      const created = createPostInState(sandbox, {
        companyId: 1,
        name: 'Team Leader',
        parentId: managerId,
        status: 'active',
      });
      teamLeaderId = created.id;
      const ok = created.parentId === managerId && created.level === 2;
      return {
        passed: ok,
        actualStatus: 201,
        ruleCode: 'CHILD_CREATED',
        message: `Created "Team Leader" under Manager; level automatically set to ${created.level}.`,
        sampleOutput: `id=${created.id}, parentId=${created.parentId}, level=${created.level}`,
      };
    }),
  );

  // 3. Create Senior Employee under Team Leader
  results.push(
    runCase(3, 'Create Senior Employee under Team Leader', 'Hierarchy', 201, () => {
      const created = createPostInState(sandbox, {
        companyId: 1,
        name: 'Senior Employee',
        parentId: teamLeaderId,
        status: 'active',
      });
      seniorId = created.id;
      const ok = created.parentId === teamLeaderId && created.level === 3;
      return {
        passed: ok,
        actualStatus: 201,
        ruleCode: 'CHILD_CREATED',
        message: `Created "Senior Employee" under Team Leader; level automatically set to ${created.level}.`,
        sampleOutput: `id=${created.id}, parentId=${created.parentId}, level=${created.level}`,
      };
    }),
  );

  // 4. Create Junior Employee under Senior Employee
  results.push(
    runCase(4, 'Create Junior Employee under Senior Employee', 'Hierarchy', 201, () => {
      const created = createPostInState(sandbox, {
        companyId: 1,
        name: 'Junior Employee',
        parentId: seniorId,
        status: 'active',
      });
      juniorId = created.id;
      const ok = created.parentId === seniorId && created.level === 4;
      return {
        passed: ok,
        actualStatus: 201,
        ruleCode: 'CHILD_CREATED',
        message: `Created "Junior Employee" under Senior Employee; level automatically set to ${created.level}.`,
        sampleOutput: `id=${created.id}, parentId=${created.parentId}, level=${created.level}`,
      };
    }),
  );

  // 5. Verify automatic levels across chain
  results.push(
    runCase(5, 'Verify levels are calculated automatically (1 → 2 → 3 → 4)', 'Hierarchy', 200, () => {
      const chain = [managerId, teamLeaderId, seniorId, juniorId].map(
        (id) => sandbox.posts.find((p) => p.id === id)!,
      );
      const levels = chain.map((p) => p.level);
      const ok = levels.join(',') === '1,2,3,4';
      return {
        passed: ok,
        actualStatus: 200,
        ruleCode: 'LEVEL_CHAIN_VALID',
        message: `Verified full chain levels: ${chain.map((p) => `${p.name} (L${p.level})`).join(' → ')}.`,
        sampleOutput: `levels=[${levels.join(', ')}]`,
      };
    }),
  );

  // 6. Reject invalid parent / max depth (Level 5)
  results.push(
    runCase(6, 'Reject invalid parent relationship exceeding 4 levels', 'Validation', 422, () => {
      try {
        createPostInState(sandbox, {
          companyId: 1,
          name: 'Intern Level 5',
          parentId: juniorId,
          status: 'active',
        });
        return {
          passed: false,
          actualStatus: 201,
          ruleCode: 'VALIDATION_MISSED',
          message: 'Server unexpectedly allowed a 5th hierarchy level.',
        };
      } catch (err) {
        if (err instanceof DomainError && err.code === 'MAX_DEPTH_EXCEEDED') {
          return {
            passed: true,
            actualStatus: err.status,
            ruleCode: err.code,
            message: err.message,
          };
        }
        throw err;
      }
    }),
  );

  // 7. Reject circular relationship (Manager → child Junior Employee)
  results.push(
    runCase(7, 'Reject circular parent-child relationship', 'Validation', 422, () => {
      try {
        updatePostInState(sandbox, managerId, { parentId: juniorId });
        return {
          passed: false,
          actualStatus: 200,
          ruleCode: 'CYCLE_ALLOWED',
          message: 'Server unexpectedly allowed a circular parent reference.',
        };
      } catch (err) {
        if (err instanceof DomainError && err.code === 'CIRCULAR_HIERARCHY') {
          return {
            passed: true,
            actualStatus: err.status,
            ruleCode: err.code,
            message: err.message,
          };
        }
        throw err;
      }
    }),
  );

  // 8. Map one post to multiple departments without duplicates
  results.push(
    runCase(8, 'Map one post to multiple departments without duplicates', 'Multi-Department', 200, () => {
      const mapped = syncPostDepartmentsInState(sandbox, managerId, [1, 2, 3, 2, 1]);
      let duplicateRejected = false;
      try {
        createPostInState(sandbox, { companyId: 1, name: 'manager', parentId: null });
      } catch (err) {
        if (err instanceof DomainError && err.code === 'DUPLICATE_POST_NAME') {
          duplicateRejected = true;
        }
      }
      const ok = mapped.departmentIds.length === 3 && sandbox.posts.filter((p) => p.name.toLowerCase() === 'manager').length === 1 && duplicateRejected;
      return {
        passed: ok,
        actualStatus: 200,
        ruleCode: 'MULTI_DEPT_UNIQUE',
        message: 'Mapped single "Manager" record to 3 departments (deduplicated [1,2,3,2,1] → 3) and blocked duplicate "manager" creation (409).',
        sampleOutput: `postId=${managerId}, mappedDepts=[${mapped.departmentIds.join(',')}]`,
      };
    }),
  );

  // 9. Reject cross-company parent links and department mappings
  results.push(
    runCase(9, 'Reject cross-company parent links and department mappings', 'Multi-Company', 422, () => {
      let parentBlocked = false;
      let deptBlocked = false;
      try {
        createPostInState(sandbox, {
          companyId: 2,
          name: 'Cross Company Child',
          parentId: managerId, // Company 1 post
        });
      } catch (err) {
        if (err instanceof DomainError && err.code === 'CROSS_COMPANY_PARENT') {
          parentBlocked = true;
        }
      }
      try {
        syncPostDepartmentsInState(sandbox, managerId, [1, 6]); // 6 belongs to Company 2
      } catch (err) {
        if (err instanceof DomainError && err.code === 'CROSS_COMPANY_DEPARTMENT') {
          deptBlocked = true;
        }
      }
      const ok = parentBlocked && deptBlocked;
      return {
        passed: ok,
        actualStatus: 422,
        ruleCode: ok ? 'CROSS_COMPANY_BLOCKED' : 'CHECK_FAILED',
        message: ok
          ? 'Blocked both Company 2 → Company 1 parent link and Company 1 post → Company 2 department mapping.'
          : `parentBlocked=${parentBlocked}, deptBlocked=${deptBlocked}`,
      };
    }),
  );

  // 10. Different companies maintain independent hierarchies
  results.push(
    runCase(10, 'Allow different companies to maintain independent hierarchies', 'Multi-Company', 201, () => {
      const c2Root = createPostInState(sandbox, {
        companyId: 2,
        name: 'Manager', // Same name allowed in Company 2!
        parentId: null,
        departmentIds: [6, 7],
      });
      const c2Child = createPostInState(sandbox, {
        companyId: 2,
        name: 'Operations Lead',
        parentId: c2Root.id,
        departmentIds: [6],
      });
      const ok = c2Root.companyId === 2 && c2Root.level === 1 && c2Child.level === 2 && c2Root.id !== managerId;
      return {
        passed: ok,
        actualStatus: 201,
        ruleCode: 'TENANT_ISOLATION_OK',
        message: 'Company 2 created its own "Manager" (L1) → "Operations Lead" (L2) without colliding with Company 1.',
        sampleOutput: `company1Manager=#${managerId}, company2Manager=#${c2Root.id}`,
      };
    }),
  );

  // 11. Preserve existing employee post assignments against live workspace state
  results.push(
    runCase(11, 'Preserve existing employee post assignments during updates', 'Data Safety', 200, () => {
      const liveCopy = cloneState(liveState);
      const assignedEmp = liveCopy.employees[0];
      if (!assignedEmp) {
        return {
          passed: true,
          actualStatus: 200,
          ruleCode: 'NO_EMPLOYEES',
          message: 'No employees present to check.',
        };
      }
      let deleteBlocked = false;
      try {
        deletePostInState(liveCopy, assignedEmp.postId);
      } catch (err) {
        if (err instanceof DomainError && (err.code === 'POST_HAS_EMPLOYEES' || err.code === 'POST_HAS_CHILDREN')) {
          deleteBlocked = true;
        }
      }
      const stillValid = liveCopy.employees.every((e) => {
        const post = liveCopy.posts.find((p) => p.id === e.postId);
        return Boolean(post && post.companyId === e.companyId);
      });
      const ok = deleteBlocked && stillValid;
      return {
        passed: ok,
        actualStatus: 200,
        ruleCode: ok ? 'ASSIGNMENTS_PRESERVED' : 'ASSIGNMENT_RISK',
        message: ok
          ? `All ${liveCopy.employees.length} live employee assignments remain valid and destructive delete on assigned post #${assignedEmp.postId} was blocked.`
          : 'Detected assignment integrity issue.',
        sampleOutput: `employeesVerified=${liveCopy.employees.length}, deleteProtected=${deleteBlocked}`,
      };
    }),
  );

  const passed = results.filter((r) => r.passed).length;
  return {
    runAt: new Date().toISOString(),
    total: results.length,
    passed,
    failed: results.length - passed,
    allPassed: passed === results.length,
    results,
  };
}
