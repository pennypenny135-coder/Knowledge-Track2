import { useState } from 'react';
import { Plus, Search, Trash2, Edit2, UserPlus, Users, X } from 'lucide-react';
import { useApp } from '@/lib/AppContext';
import { KBSelector } from '@/components/shared/KBSelector';
import { Button } from '@/components/shared/Button';
import { Modal } from '@/components/shared/Modal';
import { Input } from '@/components/shared/FormField';
import { statisticsService } from '@/lib/statistics-service';
import { StatusBadge } from '@/components/shared/Badge';
import type { Learner, LearnerKnowledgeBase } from '@/lib/types';

export function LearnersPage() {
  const {
    selectedKbId,
    knowledgeBases,
    knowledgeNodes,
    learners,
    learnerKnowledgeBases,
    progressRecords,
    createLearner,
    updateLearner,
    deleteLearner,
    addLearnerToKB,
    removeLearnerFromKB,
    updateLearnerKBRelation,
  } = useApp();

  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingLearner, setEditingLearner] = useState<Learner | null>(null);
  const [deletingLearner, setDeletingLearner] = useState<Learner | null>(null);
  const [showAddExistingModal, setShowAddExistingModal] = useState(false);

  const kb = knowledgeBases.find((k) => k.id === selectedKbId);

  // Only get learners for selected KB
  const kbLearnerRelations = learnerKnowledgeBases.filter((x) => x.knowledgeBaseId === selectedKbId);
  const kbLearnerIds = new Set(kbLearnerRelations.map((x) => x.learnerId));
  const kbLearners = learners.filter((l) => kbLearnerIds.has(l.id));

  // Groups
  const groups = [...new Set(kbLearnerRelations.map((x) => x.group).filter(Boolean))];

  // Filter
  const filtered = kbLearners.filter((l) => {
    const matchSearch = l.name.toLowerCase().includes(search.toLowerCase()) ||
      l.email.toLowerCase().includes(search.toLowerCase());
    const relation = kbLearnerRelations.find((r) => r.learnerId === l.id);
    const matchGroup = !groupFilter || relation?.group === groupFilter;
    return matchSearch && matchGroup;
  });

  // Not in KB
  const notInKB = learners.filter((l) => !kbLearnerIds.has(l.id));

  if (!selectedKbId) {
    return (
      <div className="space-y-5 max-w-4xl mx-auto">
        <div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Learners</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Manage learners and track their progress
          </p>
        </div>
        <KBSelector
          promptText="請先選擇一個知識庫，以查看相關學生及進度。"
        />
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Learners</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            {kb?.name} · {filtered.length} learner(s)
          </p>
        </div>
        <div className="flex gap-2">
          {notInKB.length > 0 && (
            <Button
              variant="secondary"
              size="sm"
              icon={<UserPlus className="h-4 w-4" />}
              onClick={() => setShowAddExistingModal(true)}
            >
              Add Existing
            </Button>
          )}
          <Button
            variant="primary"
            size="sm"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => setShowAddModal(true)}
          >
            Add Learner
          </Button>
        </div>
      </div>

      <KBSelector showPrompt={false} />

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
          <input
            type="search"
            placeholder="Search learners..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500 transition-colors"
            aria-label="Search learners"
          />
        </div>
        {groups.length > 0 && (
          <select
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            className="rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            aria-label="Filter by group"
          >
            <option value="">All Groups</option>
            {groups.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        )}
      </div>

      {/* Learner list */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-10 text-center">
          <Users className="h-10 w-10 mx-auto mb-3 text-gray-300 dark:text-gray-600" />
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {kbLearners.length === 0
              ? '此知識庫目前沒有學生或人員，請加入第一位成員。'
              : 'No learners match your filter.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filtered.map((learner) => {
            const relation = kbLearnerRelations.find((r) => r.learnerId === learner.id);
            const stats = statisticsService.getLearnerStats(
              learner.id,
              selectedKbId!,
              progressRecords,
              knowledgeNodes
            );
            return (
              <LearnerCard
                key={learner.id}
                learner={learner}
                relation={relation}
                stats={stats}
                onEdit={() => setEditingLearner(learner)}
                onRemove={() => {
                  if (confirm(`Remove ${learner.name} from ${kb?.name}?`)) {
                    removeLearnerFromKB(learner.id, selectedKbId!);
                  }
                }}
                onDelete={() => setDeletingLearner(learner)}
                onUpdateRelation={(data) => {
                  if (relation) updateLearnerKBRelation(relation.id, data);
                }}
              />
            );
          })}
        </div>
      )}

      {/* Add new learner modal */}
      {showAddModal && (
        <LearnerFormModal
          open
          onClose={() => setShowAddModal(false)}
          onSubmit={(data, group) => {
            const newLearner = createLearner({ name: data.name, email: data.email });
            if (selectedKbId) {
              addLearnerToKB(newLearner.id, selectedKbId, { group });
            }
            setShowAddModal(false);
          }}
          kbName={kb?.name}
        />
      )}

      {/* Edit learner modal */}
      {editingLearner && (
        <LearnerFormModal
          open
          onClose={() => setEditingLearner(null)}
          initialData={editingLearner}
          onSubmit={(data) => {
            updateLearner(editingLearner.id, { name: data.name, email: data.email });
            setEditingLearner(null);
          }}
          kbName={kb?.name}
        />
      )}

      {/* Delete confirm */}
      {deletingLearner && (
        <Modal
          open
          onClose={() => setDeletingLearner(null)}
          title="Delete Learner"
          size="sm"
          footer={
            <div className="flex gap-2 justify-end">
              <Button variant="secondary" onClick={() => setDeletingLearner(null)}>Cancel</Button>
              <Button variant="danger" onClick={() => {
                deleteLearner(deletingLearner.id);
                setDeletingLearner(null);
              }}>Delete</Button>
            </div>
          }
        >
          <p className="text-sm text-gray-700 dark:text-gray-300">
            Permanently delete <strong>{deletingLearner.name}</strong>? This removes them from all knowledge bases and deletes all their progress records.
          </p>
        </Modal>
      )}

      {/* Add existing learner modal */}
      {showAddExistingModal && (
        <Modal
          open
          onClose={() => setShowAddExistingModal(false)}
          title={`Add Existing Learner to ${kb?.name}`}
          size="md"
          footer={<Button variant="secondary" onClick={() => setShowAddExistingModal(false)}>Close</Button>}
        >
          <div className="space-y-2">
            {notInKB.map((l) => (
              <div key={l.id} className="flex items-center justify-between p-3 rounded-lg border border-gray-200 dark:border-gray-700">
                <div>
                  <p className="font-medium text-sm text-gray-900 dark:text-gray-100">{l.name}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{l.email}</p>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    addLearnerToKB(l.id, selectedKbId!);
                    setShowAddExistingModal(false);
                  }}
                >
                  Add
                </Button>
              </div>
            ))}
          </div>
        </Modal>
      )}
    </div>
  );
}

// ─── Learner Card ─────────────────────────────────────────────────────────────

interface LearnerCardProps {
  learner: Learner;
  relation?: LearnerKnowledgeBase;
  stats: ReturnType<typeof statisticsService.getLearnerStats>;
  onEdit: () => void;
  onRemove: () => void;
  onDelete: () => void;
  onUpdateRelation: (data: Partial<LearnerKnowledgeBase>) => void;
}

function LearnerCard({ learner, relation, stats, onEdit, onRemove, onDelete }: LearnerCardProps) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
      <div className="flex items-start gap-4">
        {/* Avatar */}
        <div className="w-10 h-10 rounded-full bg-teal-100 dark:bg-teal-900/40 flex items-center justify-center text-teal-700 dark:text-teal-300 font-semibold text-sm flex-shrink-0">
          {learner.name.charAt(0).toUpperCase()}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-gray-100 text-sm">{learner.name}</h3>
              {learner.email && (
                <p className="text-xs text-gray-500 dark:text-gray-400">{learner.email}</p>
              )}
              {relation?.group && (
                <span className="inline-flex mt-1 text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700">
                  {relation.group}
                </span>
              )}
            </div>
            <div className="flex gap-1 flex-shrink-0">
              <button
                onClick={onEdit}
                className="p-1.5 rounded text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
                aria-label={`Edit ${learner.name}`}
              >
                <Edit2 className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={onRemove}
                className="p-1.5 rounded text-gray-400 hover:text-orange-600 dark:hover:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-900/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
                aria-label={`Remove ${learner.name} from knowledge base`}
                title="Remove from this KB"
              >
                <X className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={onDelete}
                className="p-1.5 rounded text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                aria-label={`Delete ${learner.name}`}
                title="Delete learner permanently"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Stats */}
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatItem label="Assessed" value={`${stats.assessedCount}/${stats.totalNodes}`} />
            <StatItem label="Avg Score" value={stats.avgScore > 0 ? `${stats.avgScore.toFixed(1)}/5` : '—'} />
            <StatItem label="Completion" value={`${stats.completionPct.toFixed(0)}%`} />
            <StatItem label="Needs Review" value={stats.needsReviewCount} />
          </div>

          {/* Progress bar */}
          <div className="mt-2">
            <div className="h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden" aria-label={`Completion: ${stats.completionPct.toFixed(0)}%`}>
              <div
                className="h-full bg-teal-400 rounded-full transition-all"
                style={{ width: `${Math.min(stats.completionPct, 100)}%` }}
              />
            </div>
          </div>

          {/* Status breakdown */}
          <div className="mt-2 flex gap-2 flex-wrap">
            {Object.entries(stats.statusCounts)
              .filter(([, count]) => count > 0)
              .map(([status, count]) => (
                <span key={status} className="text-xs text-gray-500 dark:text-gray-400">
                  <StatusBadge status={status as any} /> ×{count}
                </span>
              ))}
          </div>

          {relation?.notes && (
            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400 italic">{relation.notes}</p>
          )}
        </div>
      </div>
    </div>
  );
}

function StatItem({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <div className="text-xs text-gray-500 dark:text-gray-400">{label}</div>
      <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">{value}</div>
    </div>
  );
}

// ─── Learner Form Modal ───────────────────────────────────────────────────────

interface LearnerFormModalProps {
  open: boolean;
  onClose: () => void;
  initialData?: Learner;
  kbName?: string;
  onSubmit: (data: { name: string; email: string }, group?: string) => void;
}

function LearnerFormModal({ open, onClose, initialData, kbName, onSubmit }: LearnerFormModalProps) {
  const [form, setForm] = useState({
    name: initialData?.name ?? '',
    email: initialData?.email ?? '',
    group: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = 'Name is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({ name: form.name.trim(), email: form.email.trim() }, form.group.trim());
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialData ? 'Edit Learner' : `Add Learner${kbName ? ` to ${kbName}` : ''}`}
      footer={
        <div className="flex gap-2 justify-end">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={handleSubmit}>{initialData ? 'Save' : 'Add'}</Button>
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
          placeholder="Full name"
        />
        <Input
          label="Email"
          type="email"
          value={form.email}
          onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          placeholder="email@example.com"
        />
        {!initialData && (
          <Input
            label="Group / Class"
            value={form.group}
            onChange={(e) => setForm((f) => ({ ...f, group: e.target.value }))}
            placeholder="e.g. Class A, Team 1"
            hint="Optional: assign to a group or class"
          />
        )}
      </form>
    </Modal>
  );
}
