import { useState } from 'react';
import { ChevronDown, ChevronRight, Edit2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useApp } from '@/lib/AppContext';
import { KBSelector } from '@/components/shared/KBSelector';
import { Button } from '@/components/shared/Button';
import { Modal } from '@/components/shared/Modal';
import { Input, Textarea, Select } from '@/components/shared/FormField';
import { StatusBadge } from '@/components/shared/Badge';
import { buildTree, type TreeNode } from '@/lib/tree-service';
import { scoreToStatus, getScoreBgClass, scoreLabel } from '@/lib/progress-service';
import type { ProgressRecord, ProgressStatus, KnowledgeNode } from '@/lib/types';
import { MIN_SCORE, MAX_SCORE } from '@/lib/types';
import { cn } from '@/utils/cn';
import { format } from 'date-fns';

const STATUS_OPTIONS: { value: ProgressStatus; label: string }[] = [
  { value: 'not-started', label: 'Not Started' },
  { value: 'learning', label: 'Learning' },
  { value: 'needs-review', label: 'Needs Review' },
  { value: 'proficient', label: 'Proficient' },
  { value: 'mastered', label: 'Mastered' },
];

export function ProgressPage() {
  const {
    selectedKbId,
    knowledgeBases,
    knowledgeNodes,
    learners,
    learnerKnowledgeBases,
    progressRecords,
    upsertProgress,
  } = useApp();

  const [selectedLearnerId, setSelectedLearnerId] = useState<string | null>(null);
  const [editingRecord, setEditingRecord] = useState<{
    node: KnowledgeNode;
    record: ProgressRecord | null;
  } | null>(null);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const kb = knowledgeBases.find((k) => k.id === selectedKbId);

  // Only learners in selected KB
  const kbLearnerIds = new Set(
    learnerKnowledgeBases
      .filter((x) => x.knowledgeBaseId === selectedKbId)
      .map((x) => x.learnerId)
  );
  const kbLearners = learners.filter((l) => kbLearnerIds.has(l.id));

  const selectedLearner = kbLearners.find((l) => l.id === selectedLearnerId);

  const kbNodes = knowledgeNodes.filter((n) => n.knowledgeBaseId === selectedKbId);

  const getRecord = (nodeId: string) =>
    progressRecords.find(
      (pr) =>
        pr.learnerId === selectedLearnerId &&
        pr.knowledgeBaseId === selectedKbId &&
        pr.knowledgeNodeId === nodeId
    );

  const tree = buildTree(kbNodes);
  const rootNode = kbNodes.find((n) => n.level === 0);
  const topLevelNodes = rootNode
    ? (tree.find((n) => n.id === rootNode.id)?.children ?? [])
    : tree.filter((n) => n.level === 1);

  const toggleCollapse = (id: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (!selectedKbId) {
    return (
      <div className="space-y-5 max-w-5xl mx-auto">
        <div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Progress</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Track learner progress across knowledge points</p>
        </div>
        <KBSelector promptText="請先選擇一個知識庫，以查看相關學生及進度。" />
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Progress</h2>
        {kb && <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{kb.name}</p>}
      </div>

      <KBSelector showPrompt={false} />

      {/* Learner selector */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
        <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Select Learner</p>
        {kbLearners.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">
            No learners in this knowledge base. Add learners in the Learners section.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {kbLearners.map((l) => (
              <button
                key={l.id}
                onClick={() => setSelectedLearnerId(l.id === selectedLearnerId ? null : l.id)}
                className={cn(
                  'flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500',
                  selectedLearnerId === l.id
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 border-gray-300 dark:border-gray-600 hover:border-teal-400 dark:hover:border-teal-500'
                )}
              >
                <span className="w-6 h-6 rounded-full bg-current/20 flex items-center justify-center text-xs font-bold flex-shrink-0">
                  {l.name.charAt(0)}
                </span>
                {l.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Progress tree — only show when both KB and learner are selected */}
      {!selectedLearnerId ? (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-8 text-center text-gray-500 dark:text-gray-400">
          <p className="text-sm">Select a learner above to view and edit their progress.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Learner header */}
          <div className="flex items-center gap-3 p-3 bg-teal-50 dark:bg-teal-900/20 border border-teal-200 dark:border-teal-700 rounded-lg">
            <div className="w-8 h-8 rounded-full bg-teal-100 dark:bg-teal-900/40 flex items-center justify-center text-teal-700 dark:text-teal-300 font-semibold text-sm">
              {selectedLearner?.name.charAt(0)}
            </div>
            <div>
              <p className="font-medium text-sm text-teal-800 dark:text-teal-200">{selectedLearner?.name}</p>
              <p className="text-xs text-teal-600 dark:text-teal-400">{selectedLearner?.email}</p>
            </div>
          </div>

          {/* Knowledge tree with progress */}
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
            {topLevelNodes.length === 0 ? (
              <div className="p-8 text-center text-gray-500 dark:text-gray-400 text-sm">
                No knowledge nodes. Build the knowledge tree first.
              </div>
            ) : (
              <ul role="tree" aria-label="Progress tree" className="p-2">
                {topLevelNodes.map((node) => (
                  <ProgressTreeNode
                    key={node.id}
                    node={node}
                    getRecord={getRecord}
                    collapsed={collapsed}
                    onToggle={toggleCollapse}
                    onEdit={(n) => setEditingRecord({ node: n, record: getRecord(n.id) ?? null })}
                  />
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Progress editor modal */}
      {editingRecord && selectedLearnerId && selectedKbId && (
        <ProgressEditorModal
          open
          onClose={() => setEditingRecord(null)}
          node={editingRecord.node}
          record={editingRecord.record}
          learnerName={selectedLearner?.name ?? ''}
          onSave={(data) => {
            upsertProgress(selectedLearnerId, selectedKbId, editingRecord.node.id, data);
            setEditingRecord(null);
          }}
        />
      )}
    </div>
  );
}

// ─── Progress Tree Node ───────────────────────────────────────────────────────

interface ProgressTreeNodeProps {
  node: TreeNode;
  getRecord: (nodeId: string) => ProgressRecord | undefined;
  collapsed: Set<string>;
  onToggle: (id: string) => void;
  onEdit: (node: KnowledgeNode) => void;
}

const levelIndent = [0, 0, 20, 40, 60];

function ProgressTreeNode({ node, getRecord, collapsed, onToggle, onEdit }: ProgressTreeNodeProps) {
  const record = getRecord(node.id);
  const isCollapsed = collapsed.has(node.id);
  const hasChildren = node.children.length > 0;

  const scoreClass = record ? getScoreBgClass(record.score) : 'bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500';
  const scoreDisplay = record ? `${record.score}/5` : '—';

  return (
    <li role="treeitem" aria-expanded={hasChildren ? !isCollapsed : undefined} style={{ paddingLeft: `${levelIndent[node.level] ?? 60}px` }}>
      <div className="flex items-center gap-2 py-1.5 px-2 rounded-md group hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
        {/* Toggle */}
        <button
          onClick={() => hasChildren && onToggle(node.id)}
          className={cn(
            'flex-shrink-0 w-5 h-5 flex items-center justify-center rounded text-gray-400',
            hasChildren ? 'hover:text-gray-700 dark:hover:text-gray-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500' : 'cursor-default'
          )}
          tabIndex={hasChildren ? 0 : -1}
          aria-label={hasChildren ? (isCollapsed ? 'Expand' : 'Collapse') : undefined}
        >
          {hasChildren
            ? isCollapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />
            : <span className="w-2 h-2 rounded-full bg-gray-200 dark:bg-gray-700 block" aria-hidden />}
        </button>

        {/* Level */}
        <span className="text-xs text-gray-400 dark:text-gray-500 font-mono flex-shrink-0 w-5">L{node.level}</span>

        {/* Title */}
        <span className="text-sm text-gray-900 dark:text-gray-100 flex-1 min-w-0 truncate">
          {node.title}
        </span>

        {/* Score */}
        <span className={cn('text-xs px-2 py-0.5 rounded-full font-mono flex-shrink-0 border', scoreClass)}>
          {scoreDisplay}
        </span>

        {/* Status */}
        {record && record.status !== 'not-started' && (
          <div className="flex-shrink-0">
            <StatusBadge status={record.status} />
          </div>
        )}

        {/* Review indicator */}
        {record?.nextReviewAt && new Date(record.nextReviewAt) <= new Date() && (
          <AlertCircle className="h-3.5 w-3.5 text-orange-500 flex-shrink-0" aria-label="Review overdue" />
        )}
        {record?.status === 'mastered' && (
          <CheckCircle2 className="h-3.5 w-3.5 text-green-500 flex-shrink-0" aria-label="Mastered" />
        )}

        {/* Edit */}
        <button
          onClick={() => onEdit(node)}
          className="p-1 rounded text-gray-400 hover:text-teal-600 dark:hover:text-teal-400 opacity-0 group-hover:opacity-100 focus:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 transition-opacity flex-shrink-0"
          aria-label={`Edit progress for ${node.title}`}
        >
          <Edit2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {hasChildren && !isCollapsed && (
        <ul role="group">
          {node.children.map((child) => (
            <ProgressTreeNode
              key={child.id}
              node={child}
              getRecord={getRecord}
              collapsed={collapsed}
              onToggle={onToggle}
              onEdit={onEdit}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

// ─── Progress Editor Modal ────────────────────────────────────────────────────

interface ProgressEditorModalProps {
  open: boolean;
  onClose: () => void;
  node: KnowledgeNode;
  record: ProgressRecord | null;
  learnerName: string;
  onSave: (data: Partial<ProgressRecord>) => void;
}

function ProgressEditorModal({ open, onClose, node, record, learnerName, onSave }: ProgressEditorModalProps) {
  const [form, setForm] = useState({
    score: record?.score ?? 0,
    status: (record?.status ?? 'not-started') as ProgressStatus,
    remarks: record?.remarks ?? '',
    strengths: record?.strengths ?? '',
    weaknesses: record?.weaknesses ?? '',
    lastReviewedAt: record?.lastReviewedAt ? record.lastReviewedAt.split('T')[0] : '',
    nextReviewAt: record?.nextReviewAt ? record.nextReviewAt.split('T')[0] : '',
  });
  const [scoreError, setScoreError] = useState('');

  const handleScoreChange = (val: number) => {
    if (val < MIN_SCORE || val > MAX_SCORE) {
      setScoreError(`Score must be between ${MIN_SCORE} and ${MAX_SCORE}`);
    } else {
      setScoreError('');
      setForm((f) => ({
        ...f,
        score: val,
        status: scoreToStatus(val),
      }));
    }
  };

  const handleSave = () => {
    if (scoreError) return;
    onSave({
      score: form.score,
      status: form.status,
      remarks: form.remarks,
      strengths: form.strengths,
      weaknesses: form.weaknesses,
      lastReviewedAt: form.lastReviewedAt ? new Date(form.lastReviewedAt).toISOString() : null,
      nextReviewAt: form.nextReviewAt ? new Date(form.nextReviewAt).toISOString() : null,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit Progress"
      size="lg"
      footer={
        <div className="flex gap-2 justify-end">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={handleSave} disabled={!!scoreError}>Save Progress</Button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Header */}
        <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
          <p className="text-xs text-gray-500 dark:text-gray-400">Editing progress for</p>
          <p className="font-semibold text-gray-900 dark:text-gray-100">{node.title}</p>
          <p className="text-sm text-gray-600 dark:text-gray-400">Learner: {learnerName}</p>
          {record && (
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
              Last updated: {format(new Date(record.updatedAt), 'MMM d, yyyy HH:mm')}
            </p>
          )}
        </div>

        {/* Score */}
        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-2">
            Score (0–5) <span className="text-red-500">*</span>
          </label>
          <div className="flex gap-2 flex-wrap">
            {[0, 1, 2, 3, 4, 5].map((s) => (
              <button
                key={s}
                onClick={() => handleScoreChange(s)}
                className={cn(
                  'flex flex-col items-center px-3 py-2 rounded-lg border text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 min-w-[70px]',
                  form.score === s
                    ? 'border-teal-500 ring-2 ring-teal-500'
                    : 'border-gray-200 dark:border-gray-700',
                  getScoreBgClass(s)
                )}
                aria-pressed={form.score === s}
              >
                <span className="text-lg font-bold">{s}</span>
                <span className="text-xs leading-tight text-center">{scoreLabel(s)}</span>
              </button>
            ))}
          </div>
          {scoreError && <p className="text-xs text-red-600 dark:text-red-400 mt-1" role="alert">{scoreError}</p>}
        </div>

        {/* Status */}
        <Select
          label="Status"
          value={form.status}
          onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as ProgressStatus }))}
          options={STATUS_OPTIONS}
        />

        {/* Remarks */}
        <Textarea
          label="Remarks"
          value={form.remarks}
          onChange={(e) => setForm((f) => ({ ...f, remarks: e.target.value }))}
          placeholder="General remarks about progress..."
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Textarea
            label="Strengths"
            value={form.strengths}
            onChange={(e) => setForm((f) => ({ ...f, strengths: e.target.value }))}
            placeholder="What the learner does well..."
          />
          <Textarea
            label="Weaknesses"
            value={form.weaknesses}
            onChange={(e) => setForm((f) => ({ ...f, weaknesses: e.target.value }))}
            placeholder="Areas needing improvement..."
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Last Reviewed"
            type="date"
            value={form.lastReviewedAt}
            onChange={(e) => setForm((f) => ({ ...f, lastReviewedAt: e.target.value }))}
          />
          <Input
            label="Next Review Date"
            type="date"
            value={form.nextReviewAt}
            onChange={(e) => setForm((f) => ({ ...f, nextReviewAt: e.target.value }))}
          />
        </div>
      </div>
    </Modal>
  );
}
