import { Check, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../api.ts';
import type { BlueprintFile } from '../types.ts';

export function BlueprintView() {
  const [files, setFiles] = useState<BlueprintFile[]>([]);
  const [activeId, setActiveId] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getBlueprints()
      .then((res) => {
        setFiles(res.data);
        if (res.data[0]) setActiveId(res.data[0].id);
      })
      .finally(() => setLoading(false));
  }, []);

  const activeFile = files.find((f) => f.id === activeId) ?? files[0] ?? null;

  const copyCode = async (file: BlueprintFile) => {
    try {
      await navigator.clipboard.writeText(file.code);
      setCopiedId(file.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  if (loading) {
    return (
      <div className="rounded-lg border border-[#E4E7EC] bg-white p-8 text-[13px] text-[#6B7280]">
        Loading Laravel &amp; Flutter blueprint files...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-[13px] text-[#4B5563]">
        Copy-ready reference implementation for your local Laravel, MySQL, and Flutter codebase — following the exact safe migration strategy, validation rules, and pivot structure running in this workspace.
      </p>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* File List */}
        <div className="lg:col-span-4">
          <div className="divide-y divide-[#E4E7EC] overflow-hidden rounded-lg border border-[#E4E7EC] bg-white">
            {files.map((file) => {
              const selected = activeFile?.id === file.id;
              return (
                <button
                  key={file.id}
                  type="button"
                  onClick={() => setActiveId(file.id)}
                  className={`block w-full px-4 py-3 text-left transition-colors ${
                    selected ? 'bg-[#FBF2F5]/70' : 'hover:bg-[#F9FAFB]'
                  }`}
                >
                  <div className="text-[11px] font-medium text-[#6B7280]">{file.category}</div>
                  <div className={`mt-0.5 text-[13px] font-semibold ${selected ? 'text-[#4F031B]' : 'text-[#111827]'}`}>
                    {file.title}
                  </div>
                  <div className="mt-0.5 truncate font-mono text-[11px] text-[#6B7280]">
                    {file.path}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Code Viewer */}
        <div className="lg:col-span-8">
          {activeFile && (
            <div className="overflow-hidden rounded-lg border border-[#E4E7EC] bg-white">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E4E7EC] px-5 py-4">
                <div className="min-w-0">
                  <h3 className="text-[15px] font-semibold text-[#111827]">{activeFile.title}</h3>
                  <p className="mt-0.5 font-mono text-[12px] text-[#6B7280]">{activeFile.path}</p>
                  <p className="mt-1.5 text-[13px] text-[#4B5563]">{activeFile.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={() => copyCode(activeFile)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#D0D5DD] bg-white px-3 py-1.5 text-[12px] font-medium text-[#111827] whitespace-nowrap transition-colors hover:bg-[#F5F6FA]"
                >
                  {copiedId === activeFile.id ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#690524]" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy code
                    </>
                  )}
                </button>
              </div>
              <pre className="max-h-[560px] overflow-auto bg-[#0F172A] p-5 font-mono text-[12.5px] leading-relaxed text-[#E2E8F0]">
                <code>{activeFile.code}</code>
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
