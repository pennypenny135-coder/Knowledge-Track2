import { useState, useRef } from 'react';
import { Download, Upload, Trash2, AlertTriangle, Sun, Moon, Monitor, Shield } from 'lucide-react';
import { useApp } from '@/lib/AppContext';
import { importExportService } from '@/lib/import-export-service';
import { storageService } from '@/lib/storage-service';
import { Button } from '@/components/shared/Button';
import { Modal } from '@/components/shared/Modal';

type ImportMode = 'replace' | 'merge';

export function SettingsPage() {
  const { settings, updateSettings, reloadAll, knowledgeBases, knowledgeNodes, learners, progressRecords } = useApp();
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importMode, setImportMode] = useState<ImportMode>('merge');
  const [importMsg, setImportMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [importLoading, setImportLoading] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);
  const importKBRef = useRef<HTMLInputElement>(null);
  const [kbImportMsg, setKBImportMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleImportAll = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setShowImportModal(false);
    setImportLoading(true);
    try {
      const result = await importExportService.importAllData(file, importMode);
      setImportMsg({ type: result.success ? 'success' : 'error', text: result.message });
      if (result.success) reloadAll();
    } catch {
      setImportMsg({ type: 'error', text: 'Import failed unexpectedly.' });
    } finally {
      setImportLoading(false);
      if (importRef.current) importRef.current.value = '';
    }
  };

  const handleImportKB = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const result = await importExportService.importKnowledgeBase(file, false);
      setKBImportMsg({ type: result.success ? 'success' : 'error', text: result.message });
      if (result.success) reloadAll();
    } catch {
      setKBImportMsg({ type: 'error', text: 'Import failed.' });
    }
    if (importKBRef.current) importKBRef.current.value = '';
  };

  const handleClearAll = () => {
    storageService.clearAllData();
    reloadAll();
    setShowClearConfirm(false);
  };

  const storageEstimate = () => {
    let total = 0;
    for (const key in localStorage) {
      if (localStorage.hasOwnProperty(key) && key.startsWith('kt_')) {
        total += (localStorage.getItem(key) ?? '').length * 2; // UTF-16
      }
    }
    return (total / 1024).toFixed(1);
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Settings</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">App preferences, data export and import</p>
      </div>

      {/* Theme */}
      <section className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
        <h3 className="font-semibold text-gray-800 dark:text-gray-200 text-sm mb-4">Appearance</h3>
        <div>
          <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">Theme</p>
          <div className="flex gap-3 flex-wrap">
            {([['light', 'Light', Sun], ['dark', 'Dark', Moon], ['system', 'System', Monitor]] as const).map(([value, label, Icon]) => (
              <button
                key={value}
                onClick={() => updateSettings({ theme: value })}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
                  settings.theme === value
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 border-gray-300 dark:border-gray-600 hover:border-teal-400'
                }`}
                aria-pressed={settings.theme === value}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Data overview */}
      <section className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
        <h3 className="font-semibold text-gray-800 dark:text-gray-200 text-sm mb-4">Data Overview</h3>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-gray-500 dark:text-gray-400">Knowledge Bases</p>
            <p className="font-semibold text-gray-900 dark:text-gray-100">{knowledgeBases.length}</p>
          </div>
          <div>
            <p className="text-gray-500 dark:text-gray-400">Knowledge Nodes</p>
            <p className="font-semibold text-gray-900 dark:text-gray-100">{knowledgeNodes.filter((n) => n.level > 0).length}</p>
          </div>
          <div>
            <p className="text-gray-500 dark:text-gray-400">Learners</p>
            <p className="font-semibold text-gray-900 dark:text-gray-100">{learners.length}</p>
          </div>
          <div>
            <p className="text-gray-500 dark:text-gray-400">Progress Records</p>
            <p className="font-semibold text-gray-900 dark:text-gray-100">{progressRecords.length}</p>
          </div>
          <div>
            <p className="text-gray-500 dark:text-gray-400">Storage Used</p>
            <p className="font-semibold text-gray-900 dark:text-gray-100">~{storageEstimate()} KB</p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2 p-2 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded text-xs text-blue-700 dark:text-blue-300">
          <Shield className="h-3.5 w-3.5 flex-shrink-0" />
          All data is stored locally in your browser. Nothing is sent to any server.
        </div>
      </section>

      {/* Export */}
      <section className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
        <h3 className="font-semibold text-gray-800 dark:text-gray-200 text-sm mb-4">Export Data</h3>
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Export All Data</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Download complete data as knowledge-track-all-data.json</p>
            </div>
            <Button
              variant="primary"
              size="sm"
              icon={<Download className="h-4 w-4" />}
              onClick={() => importExportService.exportAllData()}
            >
              Export All
            </Button>
          </div>
        </div>
      </section>

      {/* Import */}
      <section className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
        <h3 className="font-semibold text-gray-800 dark:text-gray-200 text-sm mb-4">Import Data</h3>

        {importMsg && (
          <div className={`mb-4 p-3 rounded-lg text-sm border ${importMsg.type === 'success'
            ? 'bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-300 border-green-200 dark:border-green-700'
            : 'bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-300 border-red-200 dark:border-red-700'
          }`}>
            {importMsg.text}
            <button onClick={() => setImportMsg(null)} className="ml-2 underline text-xs">dismiss</button>
          </div>
        )}

        <div className="space-y-4">
          {/* Import all */}
          <div className="flex flex-col sm:flex-row sm:items-start gap-3">
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Import All Data</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Replace or merge all data from a previously exported file</p>
              <div className="flex gap-3 mt-2">
                <label className="flex items-center gap-2 text-xs text-gray-700 dark:text-gray-300 cursor-pointer">
                  <input type="radio" name="importMode" value="merge" checked={importMode === 'merge'} onChange={() => setImportMode('merge')} className="text-teal-600 focus:ring-teal-500" />
                  Merge (keep existing data)
                </label>
                <label className="flex items-center gap-2 text-xs text-gray-700 dark:text-gray-300 cursor-pointer">
                  <input type="radio" name="importMode" value="replace" checked={importMode === 'replace'} onChange={() => setImportMode('replace')} className="text-teal-600 focus:ring-teal-500" />
                  Replace (overwrite all)
                </label>
              </div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              icon={<Upload className="h-4 w-4" />}
              loading={importLoading}
              onClick={() => {
                if (importMode === 'replace') {
                  setShowImportModal(true);
                } else {
                  importRef.current?.click();
                }
              }}
            >
              Import All
            </Button>
          </div>

          {/* Import KB */}
          <div className="flex flex-col sm:flex-row sm:items-start gap-3">
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Import Knowledge Base</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Add a single knowledge base from a JSON file</p>
              {kbImportMsg && (
                <div className={`mt-2 p-2 rounded text-xs border ${kbImportMsg.type === 'success'
                  ? 'bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-300 border-green-200'
                  : 'bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-300 border-red-200'
                }`}>
                  {kbImportMsg.text}
                </div>
              )}
            </div>
            <Button
              variant="secondary"
              size="sm"
              icon={<Upload className="h-4 w-4" />}
              onClick={() => importKBRef.current?.click()}
            >
              Import KB
            </Button>
          </div>
        </div>

        <input ref={importRef} type="file" accept=".json" className="sr-only" onChange={handleImportAll} aria-label="Import all data JSON file" />
        <input ref={importKBRef} type="file" accept=".json" className="sr-only" onChange={handleImportKB} aria-label="Import knowledge base JSON file" />
      </section>

      {/* Sample downloads */}
      <section className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
        <h3 className="font-semibold text-gray-800 dark:text-gray-200 text-sm mb-4">Sample Files</h3>
        <div className="space-y-3">
          <SampleDownload
            title="Mathematics Knowledge Base"
            desc="Sample math KB with Algebra and Geometry, 3 students, 15 progress records"
            filename="/samples/sample-mathematics-knowledge-base.json"
            downloadName="sample-mathematics-knowledge-base.json"
          />
          <SampleDownload
            title="Company SOP Knowledge Base"
            desc="Sample SOP KB with Order Processing and Customer Support, 3 employees"
            filename="/samples/sample-company-sop.json"
            downloadName="sample-company-sop.json"
          />
        </div>
      </section>

      {/* Danger zone */}
      <section className="bg-white dark:bg-gray-900 rounded-xl border border-red-200 dark:border-red-800 p-4">
        <h3 className="font-semibold text-red-700 dark:text-red-400 text-sm mb-4 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4" />
          Danger Zone
        </h3>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Clear All Data</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Permanently delete all knowledge bases, learners, and progress records</p>
          </div>
          <Button
            variant="danger"
            size="sm"
            icon={<Trash2 className="h-4 w-4" />}
            onClick={() => setShowClearConfirm(true)}
          >
            Clear All
          </Button>
        </div>
      </section>

      {/* Clear confirm modal */}
      <Modal
        open={showClearConfirm}
        onClose={() => setShowClearConfirm(false)}
        title="Clear All Data"
        size="sm"
        footer={
          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => setShowClearConfirm(false)}>Cancel</Button>
            <Button variant="danger" onClick={handleClearAll}>Yes, Delete Everything</Button>
          </div>
        }
      >
        <div className="space-y-3">
          <div className="flex items-start gap-3 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-700">
            <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-700 dark:text-red-300">
              This will permanently delete <strong>ALL</strong> data including {knowledgeBases.length} knowledge base(s), {learners.length} learner(s), and {progressRecords.length} progress record(s). This cannot be undone.
            </p>
          </div>
          <p className="text-sm text-gray-700 dark:text-gray-300">
            Please export your data first if you want to keep a backup.
          </p>
        </div>
      </Modal>

      {/* Replace import confirm modal */}
      <Modal
        open={showImportModal}
        onClose={() => setShowImportModal(false)}
        title="Replace All Data"
        size="sm"
        footer={
          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => setShowImportModal(false)}>Cancel</Button>
            <Button variant="danger" onClick={() => importRef.current?.click()}>
              Yes, Replace All Data
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <div className="flex items-start gap-3 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-700">
            <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-700 dark:text-red-300">
              Replace mode will permanently overwrite ALL existing data with the imported file. Your current {knowledgeBases.length} knowledge base(s) and {progressRecords.length} progress record(s) will be lost.
            </p>
          </div>
          <p className="text-sm text-gray-700 dark:text-gray-300">Are you sure you want to continue?</p>
        </div>
      </Modal>
    </div>
  );
}

interface SampleDownloadProps {
  title: string;
  desc: string;
  filename: string;
  downloadName: string;
}

function SampleDownload({ title, desc, filename, downloadName }: SampleDownloadProps) {
  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = filename;
    a.download = downloadName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
      <div className="flex-1">
        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">{title}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400">{desc}</p>
      </div>
      <Button
        variant="outline"
        size="sm"
        icon={<Download className="h-4 w-4" />}
        onClick={handleDownload}
      >
        Download
      </Button>
    </div>
  );
}
