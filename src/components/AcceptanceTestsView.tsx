import { CheckCircle2, Play, ShieldCheck, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../api.ts';
import type { AcceptanceTestSuiteResponse, IntegrityCheckResult } from '../types.ts';

export function AcceptanceTestsView() {
  const [suite, setSuite] = useState<AcceptanceTestSuiteResponse | null>(null);
  const [integrity, setIntegrity] = useState<IntegrityCheckResult | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runAll = async () => {
    setRunning(true);
    setError(null);
    try {
      const [suiteRes, intRes] = await Promise.all([
        api.runAcceptanceTests(),
        api.runIntegrityCheck(),
      ]);
      setSuite(suiteRes.data);
      setIntegrity(intRes.data);
    } catch {
      setError('Failed to execute acceptance tests against the backend API.');
    } finally {
      setRunning(false);
    }
  };

  useEffect(() => {
    runAll();
  }, []);

  return (
    <div className="space-y-6">
      {/* Header action strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#E4E7EC] bg-white p-5">
        <div>
          <h3 className="text-[16px] font-semibold text-[#111827]">
            Task 03 Acceptance Suite &amp; Live Integrity Check
          </h3>
          <p className="mt-1 text-[13px] text-[#4B5563]">
            Executes all 11 required scenarios against the backend validation rules inside an isolated sandbox, plus verifies the live workspace database.
          </p>
        </div>
        <button
          type="button"
          onClick={runAll}
          disabled={running}
          className="inline-flex items-center gap-2 rounded-md bg-[#690524] px-4 py-2 text-[13px] font-medium text-white whitespace-nowrap transition-colors hover:bg-[#4F031B] disabled:opacity-60"
        >
          <Play className="h-3.5 w-3.5" />
          {running ? 'Running suite...' : 'Run All 11 Tests'}
        </button>
      </div>

      {error && (
        <div className="rounded-md border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#991B1B]">
          {error}
        </div>
      )}

      {/* Live Integrity Audit */}
      {integrity && (
        <div className="rounded-lg border border-[#E4E7EC] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E7EC] px-5 py-3.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className={`h-4 w-4 ${integrity.passed ? 'text-[#05A64B]' : 'text-[#DC2626]'}`} />
              <h4 className="text-[14px] font-semibold text-[#111827]">
                Live Workspace Integrity Audit
              </h4>
            </div>
            <div className="text-[12px] text-[#6B7280] tabular-nums">
              {integrity.summary.totalCompanies} companies · {integrity.summary.totalPosts} posts ·{' '}
              {integrity.summary.totalMappings} mappings · {integrity.summary.totalEmployees} employees
            </div>
          </div>
          <div className="divide-y divide-[#E4E7EC]">
            {integrity.checks.map((c) => (
              <div key={c.key} className="flex items-center justify-between gap-4 px-5 py-3 text-[13px]">
                <div className="min-w-0">
                  <div className="font-medium text-[#111827]">{c.label}</div>
                  <div className="text-[12px] text-[#6B7280]">{c.message}</div>
                </div>
                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 font-medium ${
                    c.passed ? 'text-[#05A64B]' : 'text-[#DC2626]'
                  }`}
                >
                  {c.passed ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <XCircle className="h-4 w-4" />
                  )}
                  {c.passed ? 'Passed' : `${c.issueCount} issues`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 11 Acceptance Scenarios */}
      {suite && (
        <div className="overflow-hidden rounded-lg border border-[#E4E7EC] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E7EC] bg-[#F9FAFB] px-5 py-3.5">
            <h4 className="text-[14px] font-semibold text-[#111827]">
              Acceptance Test Scenarios
            </h4>
            <div className="text-[13px] font-medium text-[#111827] tabular-nums">
              <span className={suite.allPassed ? 'text-[#05A64B]' : 'text-[#DC2626]'}>
                {suite.passed}/{suite.total} passed
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E4E7EC] text-[12px] font-semibold text-[#4B5563]">
                  <th className="w-12 px-5 py-2.5">#</th>
                  <th className="px-4 py-2.5">Scenario</th>
                  <th className="px-4 py-2.5">Category</th>
                  <th className="px-4 py-2.5 text-center">HTTP</th>
                  <th className="px-4 py-2.5">Result</th>
                  <th className="px-4 py-2.5 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC] text-[13px]">
                {suite.results.map((t) => (
                  <tr key={t.id} className="align-top hover:bg-[#F9FAFB]">
                    <td className="px-5 py-3 font-mono text-[12px] text-[#6B7280] tabular-nums">
                      {String(t.id).padStart(2, '0')}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#111827]">{t.title}</div>
                      <div className="mt-0.5 text-[12px] text-[#4B5563]">{t.message}</div>
                      {t.sampleOutput && (
                        <div className="mt-1 font-mono text-[11px] text-[#6B7280]">
                          {t.sampleOutput}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[12px] text-[#6B7280] whitespace-nowrap">
                      {t.category}
                    </td>
                    <td className="px-4 py-3 text-center font-mono text-[12px] text-[#374151] tabular-nums">
                      {t.actualStatus}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[12px] font-medium ${
                          t.passed ? 'text-[#05A64B]' : 'text-[#DC2626]'
                        }`}
                      >
                        {t.passed ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5" />
                        )}
                        {t.passed ? 'Pass' : 'Fail'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[12px] text-[#6B7280] tabular-nums whitespace-nowrap">
                      {t.durationMs.toFixed(2)} ms
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
