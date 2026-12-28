import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { runAcceptanceTestSuite } from './server/acceptanceTests.ts';
import { getLaravelBlueprints } from './server/blueprint.ts';
import {
  DomainError,
  buildPostTree,
  createDepartmentInState,
  createEmployeeInState,
  createPostInState,
  createSeedState,
  deletePostInState,
  enrichPost,
  listCompanies,
  listDepartments,
  listEmployees,
  listPosts,
  loadState,
  runIntegrityCheck,
  saveState,
  syncPostDepartmentsInState,
  updateEmployeeInState,
  updatePostInState,
} from './server/store.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Load initial persistent state (seeds file if absent)
  loadState();

  // -------------------------------------------------------------------------
  // Companies & Departments
  // -------------------------------------------------------------------------

  app.get('/api/companies', (_req: Request, res: Response) => {
    const state = loadState();
    res.json({ data: listCompanies(state) });
  });

  app.get('/api/departments', (req: Request, res: Response) => {
    const state = loadState();
    const companyId = req.query.companyId ? Number(req.query.companyId) : undefined;
    res.json({ data: listDepartments(state, companyId) });
  });

  app.post('/api/departments', (req: Request, res: Response) => {
    const state = loadState();
    const created = createDepartmentInState(state, {
      companyId: Number(req.body?.companyId),
      name: req.body?.name,
      code: req.body?.code,
    });
    saveState(state);
    res.status(201).json({ data: created });
  });

  // -------------------------------------------------------------------------
  // Posts & Hierarchy Tree
  // -------------------------------------------------------------------------

  app.get('/api/posts/tree', (req: Request, res: Response) => {
    const state = loadState();
    const companyId = Number(req.query.companyId || state.companies[0]?.id || 1);
    const company = state.companies.find((c) => c.id === companyId);
    if (!company) {
      throw new DomainError(404, 'COMPANY_NOT_FOUND', `Company #${companyId} not found.`);
    }
    res.json({
      company,
      maxAllowedLevel: 4,
      data: buildPostTree(state, companyId),
    });
  });

  app.get('/api/posts', (req: Request, res: Response) => {
    const state = loadState();
    const companyId = req.query.companyId ? Number(req.query.companyId) : undefined;
    const departmentId = req.query.departmentId ? Number(req.query.departmentId) : undefined;
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    res.json({
      data: listPosts(state, { companyId, departmentId, status, search }),
    });
  });

  app.get('/api/posts/:id', (req: Request, res: Response) => {
    const state = loadState();
    const id = Number(req.params.id);
    const post = state.posts.find((p) => p.id === id);
    if (!post) {
      throw new DomainError(404, 'POST_NOT_FOUND', `Post #${id} not found.`);
    }
    res.json({
      data: enrichPost(state, post),
      employees: listEmployees(state, { postId: id }),
    });
  });

  app.post('/api/posts', (req: Request, res: Response) => {
    const state = loadState();
    const created = createPostInState(state, {
      companyId: req.body?.companyId,
      name: req.body?.name,
      code: req.body?.code,
      parentId: req.body?.parentId,
      status: req.body?.status,
      description: req.body?.description,
      departmentIds: req.body?.departmentIds,
      level: req.body?.level, // Server always recalculates and ignores client override
    });
    saveState(state);
    res.status(201).json({ data: created });
  });

  app.put('/api/posts/:id', (req: Request, res: Response) => {
    const state = loadState();
    const id = Number(req.params.id);
    const updated = updatePostInState(state, id, {
      companyId: req.body?.companyId,
      name: req.body?.name,
      code: req.body?.code,
      parentId: req.body?.parentId,
      status: req.body?.status,
      description: req.body?.description,
      departmentIds: req.body?.departmentIds,
      level: req.body?.level,
    });
    saveState(state);
    res.json({ data: updated });
  });

  app.put('/api/posts/:id/departments', (req: Request, res: Response) => {
    const state = loadState();
    const id = Number(req.params.id);
    if (!Array.isArray(req.body?.departmentIds)) {
      throw new DomainError(422, 'INVALID_PAYLOAD', 'departmentIds must be an array of department IDs.', 'departmentIds');
    }
    const updated = syncPostDepartmentsInState(state, id, req.body.departmentIds);
    saveState(state);
    res.json({ data: updated });
  });

  app.delete('/api/posts/:id', (req: Request, res: Response) => {
    const state = loadState();
    const id = Number(req.params.id);
    const deleted = deletePostInState(state, id);
    saveState(state);
    res.json({ data: deleted });
  });

  // -------------------------------------------------------------------------
  // Employees
  // -------------------------------------------------------------------------

  app.get('/api/employees', (req: Request, res: Response) => {
    const state = loadState();
    const companyId = req.query.companyId ? Number(req.query.companyId) : undefined;
    const postId = req.query.postId ? Number(req.query.postId) : undefined;
    const departmentId = req.query.departmentId ? Number(req.query.departmentId) : undefined;
    res.json({
      data: listEmployees(state, { companyId, postId, departmentId }),
    });
  });

  app.post('/api/employees', (req: Request, res: Response) => {
    const state = loadState();
    const created = createEmployeeInState(state, {
      companyId: req.body?.companyId,
      fullName: req.body?.fullName,
      email: req.body?.email,
      departmentId: req.body?.departmentId,
      postId: req.body?.postId,
      employeeCode: req.body?.employeeCode,
    });
    saveState(state);
    res.status(201).json({ data: created });
  });

  app.put('/api/employees/:id', (req: Request, res: Response) => {
    const state = loadState();
    const id = Number(req.params.id);
    const updated = updateEmployeeInState(state, id, {
      departmentId: req.body?.departmentId,
      postId: req.body?.postId,
      status: req.body?.status,
    });
    saveState(state);
    res.json({ data: updated });
  });

  // -------------------------------------------------------------------------
  // Integrity Audit, Automated Acceptance Tests & Blueprint
  // -------------------------------------------------------------------------

  app.get('/api/integrity/check', (_req: Request, res: Response) => {
    const state = loadState();
    res.json({ data: runIntegrityCheck(state) });
  });

  app.post('/api/tests/run', (_req: Request, res: Response) => {
    const state = loadState();
    res.json({ data: runAcceptanceTestSuite(state) });
  });

  app.get('/api/blueprint', (_req: Request, res: Response) => {
    res.json({ data: getLaravelBlueprints() });
  });

  app.post('/api/reset-demo', (_req: Request, res: Response) => {
    const seed = createSeedState();
    saveState(seed);
    res.json({ data: { reset: true, companies: listCompanies(seed) } });
  });

  // API Error Handler
  app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof DomainError) {
      res.status(err.status).json({
        error: err.message,
        code: err.code,
        field: err.field,
        details: err.details,
      });
      return;
    }
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message, code: 'INTERNAL_ERROR' });
  });

  // -------------------------------------------------------------------------
  // Vite Dev Middleware or Static Production Build
  // -------------------------------------------------------------------------

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GreenHeap HRM running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
