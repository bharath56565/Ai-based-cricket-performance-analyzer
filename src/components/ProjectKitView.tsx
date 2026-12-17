import { useState } from 'react';
import { Check, Copy, Download, FileCode2, BookOpen, Database, Terminal } from 'lucide-react';
import { FLASK_PROJECT_FILES } from '../data/flaskProjectTemplates';

export function ProjectKitView() {
  const [activeFileId, setActiveFileId] = useState<string>(FLASK_PROJECT_FILES[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeFile =
    FLASK_PROJECT_FILES.find((f) => f.id === activeFileId) ?? FLASK_PROJECT_FILES[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopiedId(activeFile.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard blocked in restricted iframe fallback
    }
  };

  const handleDownload = () => {
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 border-b border-slate-800 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white">
            BCA Project Deliverables & Local Flask + MySQL Kit
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Download or copy every deliverable for your local VS Code setup: installation guide,
            MySQL schema, Flask backend, Scikit-learn predictor, and presentation slides.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span>Python 3.10+</span>
          <span aria-hidden="true">·</span>
          <span>Flask + MySQL</span>
          <span aria-hidden="true">·</span>
          <span>Scikit-learn</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-4">
          {FLASK_PROJECT_FILES.map((file) => {
            const isActive = file.id === activeFile.id;
            const Icon =
              file.id === 'database-sql'
                ? Database
                : file.id === 'setup-guide'
                  ? Terminal
                  : file.id === 'docs-ppt'
                    ? BookOpen
                    : FileCode2;

            return (
              <button
                key={file.id}
                type="button"
                onClick={() => setActiveFileId(file.id)}
                className={`w-full rounded-xl border p-4 text-left transition-colors ${
                  isActive
                    ? 'border-emerald-500/60 bg-emerald-500/10 text-white'
                    : 'border-slate-800 bg-[#0F1A2E] text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-emerald-400' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate font-mono text-xs font-semibold">
                      {file.filename}
                    </span>
                  </div>
                </div>
                <p className="mt-1.5 text-sm font-medium text-slate-100">{file.title}</p>
                <p className="mt-1 text-xs text-slate-400 line-clamp-2">{file.summary}</p>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col rounded-xl border border-slate-800 bg-[#0F1A2E] lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-3.5">
            <div>
              <h3 className="text-sm font-semibold text-white">{activeFile.title}</h3>
              <p className="font-mono text-xs text-slate-400">{activeFile.filename}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#08101E] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-600 hover:text-white whitespace-nowrap"
              >
                {copiedId === activeFile.id ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Code
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                Download File
              </button>
            </div>
          </div>

          <pre className="max-h-[620px] overflow-auto p-5 font-mono text-xs leading-relaxed text-slate-200">
            <code>{activeFile.content}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
