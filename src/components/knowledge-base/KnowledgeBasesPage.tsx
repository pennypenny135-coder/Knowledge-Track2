import { useState, useRef } from 'react';
import {
  Plus,
  Download,
  Upload,
  Copy,
  Trash2,
  Edit2,
  BookOpen,
  Search,
  FolderOpen,
} from 'lucide-react';
import { useApp } from '@/lib/AppContext';
import { importExportService } from '@/lib/import-export-service';
import { Button } from '@/components/shared/Button';
import { Modal } from '@/components/shared/Modal';
import { Input, Textarea, Select } from '@/components/shared/FormField';
import type { KnowledgeBase } from '@/lib/types';
import { format } from 'date-fns';

type Page = 'knowledge-bases' | 'knowledge-tree';

interface KBPageProps {
  onNavigate: (page: Page, kbId?: string) => void;
}

export function KnowledgeBasesPage({ onNavigate }: KBPageProps) {
  const { knowledgeBases, knowledgeNodes, learnerKnowledgeBases, progressRecords,
    createKnowledgeBase, updateKnowledgeBase, deleteKnowledgeBase, duplicateKnowledgeBase,
    setSelectedKbId, reloadAll } = useApp();

  const [search, setSearch] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingKb, setEditingKb] = useState<KnowledgeBase | null>(null);
  const [deletingKb, setDeletingKb] = useState<KnowledgeBase | null>(null);
  const [importMsg, setImportMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  const filtered = knowledgeBases.filter((kb) =>
    kb.name.toLowerCase().includes(search.toLowerCase()) ||
    kb.category.toLowerCase().includes(search.toLowerCase())
  );

  const getNodeCount = (kbId: string) =>
    knowledgeNodes.filter((n) => n.knowledgeBaseId === kbId && n.level > 0).length;

  const getLearnerCount = (kbId: string) =>
    learnerKnowledgeBases.filter((x) => x.knowledgeBaseId === kbId).length;

  const getAvgScore = (kbId: string) => {
    const records = progressRecords.filter((pr) => pr.knowledgeBaseId === kbId && pr.score > 0);
    if (!records.length) return null;
    return (records.reduce((s, r) => s + r.score, 0) / records.length).toFixed(1);
  };

  const handleImportKB = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const result = await importExportService.importKnowledgeBase(file, false);
      setImportMsg({ type: result.success ? 'success' : 'error', text: result.message });
      if (result.success) reloadAll();
    } catch {
      setImportMsg({ type: 'error', text: 'Import failed. Please check the file.' });
    }
    if (importRef.current) importRef.current.value = '';
  };

  const downloadSample = (type: 'math' | 'sop') => {
    const filename =
      type === 'math'
        ? '/samples/sample-mathematics-knowledge-base.json'
        : '/samples/sample-company-sop.json';
    const a = document.createElement('a');
    a.href = filename;
    a.download = filename.split('/').pop()!;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Knowledge Bases</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{knowledgeBases.length} knowledge base(s)</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            icon={<Download className="h-4 w-4" />}
            onClick={() => downloadSample('math')}
          >
            Download Math Sample
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={<Download className="h-4 w-4" />}
            onClick={() => downloadSample('sop')}
          >
            Download SOP Sample
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<Upload className="h-4 w-4" />}
            onClick={() => importRef.current?.click()}
          >
            Import KB
          </Button>
          <input
            ref={importRef}
            type="file"
            accept=".json"
            className="sr-only"
            onChange={handleImportKB}
            aria-label="Import knowledge base JSON file"
          />
          <Button
            variant="primary"
            size="sm"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => setShowCreateModal(true)}
          >
            New Knowledge Base
          </Button>
        </div>
      </div>

      {/* Import result */}
      {importMsg && (
        <div className={`p-3 rounded-lg text-sm ${importMsg.type === 'success' ? 'bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-300 border border-green-200 dark:border-green-700' : 'bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-700'}`}>
          {importMsg.text}
          <button onClick={() => setImportMsg(null)} className="ml-2 underline text-xs">dismiss</button>
        </div>
      )}

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
        <input
          type="search"
          placeholder="Search knowledge bases..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-2 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500 transition-colors"
          aria-label="Search knowledge bases"
        />
      </div>

      {/* Sample downloads info */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-lg p-3 text-sm text-blue-800 dark:text-blue-300">
        <strong>Sample files:</strong> Download sample JSON files to explore KnowTrack's format, then import them to get started quickly.
      </div>

      {/* KB list */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-12 text-center">
          <BookOpen className="h-12 w-12 mx-auto mb-3 text-gray-300 dark:text-gray-600" />
          <p className="text-gray-500 dark:text-gray-400 text-sm">
            {search ? 'No matching knowledge bases.' : 'No knowledge bases yet. Create one or import a sample.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filtered.map((kb) => (
            <KBCard
              key={kb.id}
              kb={kb}
              nodeCount={getNodeCount(kb.id)}
              learnerCount={getLearnerCount(kb.id)}
              avgScore={getAvgScore(kb.id)}
              onOpen={() => {
                setSelectedKbId(kb.id);
                onNavigate('knowledge-tree', kb.id);
              }}
              onEdit={() => setEditingKb(kb)}
              onDuplicate={() => { duplicateKnowledgeBase(kb.id); }}
              onExport={() => { try { importExportService.exportKnowledgeBase(kb.id); } catch (e) { console.error(e); } }}
              onDelete={() => setDeletingKb(kb)}
            />
          ))}
        </div>
      )}

      {/* Create Modal */}
      <KBFormModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={(data) => {
          createKnowledgeBase(data);
          setShowCreateModal(false);
        }}
      />

      {/* Edit Modal */}
      {editingKb && (
        <KBFormModal
          open={true}
          onClose={() => setEditingKb(null)}
          initialData={editingKb}
          onSubmit={(data) => {
            updateKnowledgeBase(editingKb.id, data);
            setEditingKb(null);
          }}
        />
      )}

      {/* Delete Confirm */}
      {deletingKb && (
        <Modal
          open={true}
          onClose={() => setDeletingKb(null)}
          title="Delete Knowledge Base"
          size="sm"
          footer={
            <div className="flex gap-2 justify-end">
              <Button variant="secondary" onClick={() => setDeletingKb(null)}>Cancel</Button>
              <Button
                variant="danger"
                onClick={() => {
                  deleteKnowledgeBase(deletingKb.id);
                  setDeletingKb(null);
                }}
              >
                Delete
              </Button>
            </div>
          }
        >
          <p className="text-sm text-gray-700 dark:text-gray-300">
            Are you sure you want to delete <strong>"{deletingKb.name}"</strong>? This will also delete all associated nodes, learner associations, and progress records. This action cannot be undone.
          </p>
        </Modal>
      )}
    </div>
  );
}

// ─── KB Card ──────────────────────────────────────────────────────────────────

interface KBCardProps {
  kb: KnowledgeBase;
  nodeCount: number;
  learnerCount: number;
  avgScore: string | null;
  onOpen: () => void;
  onEdit: () => void;
  onDuplicate: () => void;
  onExport: () => void;
  onDelete: () => void;
}

function KBCard({ kb, nodeCount, learnerCount, avgScore, onOpen, onEdit, onDuplicate, onExport, onDelete }: KBCardProps) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-4 hover:border-teal-300 dark:hover:border-teal-600 transition-colors">
      <div className="flex flex-col sm:flex-row sm:items-start gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-start gap-2 flex-wrap">
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-700">
              {kb.category}
            </span>
            <span className="text-xs text-gray-400 dark:text-gray-500">v{kb.version}</span>
          </div>
          <h3 className="font-semibold text-gray-900 dark:text-gray-100 mt-1">{kb.name}</h3>
          {kb.description && (
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2">{kb.description}</p>
          )}
          <div className="flex gap-4 mt-2 text-xs text-gray-500 dark:text-gray-400">
            <span>{nodeCount} nodes</span>
            <span>{learnerCount} learner{learnerCount !== 1 ? 's' : ''}</span>
            {avgScore && <span>avg {avgScore}/5</span>}
            <span>Updated {format(new Date(kb.updatedAt), 'MMM d, yyyy')}</span>
          </div>
        </div>
        <div className="flex gap-1.5 flex-wrap sm:flex-nowrap">
          <Button variant="primary" size="sm" icon={<FolderOpen className="h-3.5 w-3.5" />} onClick={onOpen}>
            Open
          </Button>
          <Button variant="ghost" size="sm" icon={<Edit2 className="h-3.5 w-3.5" />} onClick={onEdit} aria-label={`Edit ${kb.name}`}>
            Edit
          </Button>
          <Button variant="ghost" size="sm" icon={<Copy className="h-3.5 w-3.5" />} onClick={onDuplicate} aria-label={`Duplicate ${kb.name}`}>
            Copy
          </Button>
          <Button variant="ghost" size="sm" icon={<Download className="h-3.5 w-3.5" />} onClick={onExport} aria-label={`Export ${kb.name}`}>
            Export
          </Button>
          <Button variant="ghost" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />} onClick={onDelete} aria-label={`Delete ${kb.name}`} className="text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20">
            Delete
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── KB Form Modal ────────────────────────────────────────────────────────────

interface KBFormModalProps {
  open: boolean;
  onClose: () => void;
  initialData?: KnowledgeBase;
  onSubmit: (data: Omit<KnowledgeBase, 'id' | 'createdAt' | 'updatedAt'>) => void;
}

const CATEGORIES = [
  'Academic', 'Company SOP', 'Employee Training', 'Professional Qualification',
  'Language Learning', 'Customer Service', 'Custom',
];

function KBFormModal({ open, onClose, initialData, onSubmit }: KBFormModalProps) {
  const [form, setForm] = useState({
    name: initialData?.name ?? '',
    description: initialData?.description ?? '',
    category: initialData?.category ?? 'Academic',
    author: initialData?.author ?? '',
    version: initialData?.version ?? '1.0.0',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = 'Name is required';
    if (!form.category) e.category = 'Category is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({ ...form, name: form.name.trim(), description: form.description.trim() } as any);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialData ? 'Edit Knowledge Base' : 'Create Knowledge Base'}
      footer={
        <div className="flex gap-2 justify-end">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={handleSubmit}>
            {initialData ? 'Save Changes' : 'Create'}
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Name"
          required
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          error={errors.name}
          placeholder="e.g. Mathematics Fundamentals"
        />
        <Textarea
          label="Description"
          value={form.description}
          onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          placeholder="Brief description of this knowledge base..."
        />
        <Select
          label="Category"
          required
          value={form.category}
          onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
          error={errors.category}
          options={CATEGORIES.map((c) => ({ value: c, label: c }))}
        />
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Author"
            value={form.author}
            onChange={(e) => setForm((f) => ({ ...f, author: e.target.value }))}
            placeholder="Author name"
          />
          <Input
            label="Version"
            value={form.version}
            onChange={(e) => setForm((f) => ({ ...f, version: e.target.value }))}
            placeholder="1.0.0"
          />
        </div>
      </form>
    </Modal>
  );
}
