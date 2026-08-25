import { useState } from 'react';
import {
  ChevronRight,
  ChevronDown,
  Plus,
  Edit2,
  Trash2,
  PlusCircle,
  Info,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { useApp } from '@/lib/AppContext';
import { buildTree, canAddChild, type TreeNode } from '@/lib/tree-service';
import { KBSelector } from '@/components/shared/KBSelector';
import { Button } from '@/components/shared/Button';
import { Modal } from '@/components/shared/Modal';
import { Input, Textarea, Select } from '@/components/shared/FormField';
import type { KnowledgeNode } from '@/lib/types';
import { MAX_BRANCH_LEVEL } from '@/lib/types';
import { cn } from '@/utils/cn';

const NODE_TYPES = [
  { value: 'chapter', label: 'Chapter' },
  { value: 'topic', label: 'Topic' },
  { value: 'knowledge-point', label: 'Knowledge Point' },
  { value: 'sop-step', label: 'SOP Step' },
  { value: 'checklist', label: 'Checklist' },
];

export function KnowledgeTreePage() {
  const { selectedKbId, knowledgeBases, knowledgeNodes, createKnowledgeNode, updateKnowledgeNode, deleteKnowledgeNode } = useApp();
  const kb = knowledgeBases.find((k) => k.id === selectedKbId);
  const kbNodes = knowledgeNodes.filter((n) => n.knowledgeBaseId === selectedKbId);

  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [addingNode, setAddingNode] = useState<{ parentId: string | null; parentLevel: number; mode: 'child' | 'sibling'; siblingParentId: string | null } | null>(null);
  const [editingNode, setEditingNode] = useState<KnowledgeNode | null>(null);
  const [deletingNode, setDeletingNode] = useState<KnowledgeNode | null>(null);
  const [nodeError, setNodeError] = useState<string | null>(null);

  const tree = buildTree(kbNodes);
  // Show root's children as top-level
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

  const handleAddChild = (node: TreeNode) => {
    if (!canAddChild(node)) {
      setNodeError(`Cannot add child to Level ${node.level} node. Maximum branch level is ${MAX_BRANCH_LEVEL}.`);
      return;
    }
    setNodeError(null);
    setAddingNode({ parentId: node.id, parentLevel: node.level, mode: 'child', siblingParentId: null });
  };

  const handleAddSibling = (node: TreeNode) => {
    setNodeError(null);
    setAddingNode({ parentId: node.parentId, parentLevel: node.level - 1, mode: 'sibling', siblingParentId: node.parentId });
  };

  const handleAddRoot = () => {
    if (!rootNode) return;
    setNodeError(null);
    setAddingNode({ parentId: rootNode.id, parentLevel: 0, mode: 'child', siblingParentId: null });
  };

  const handleCreateNode = (data: Partial<KnowledgeNode>) => {
    if (!selectedKbId || addingNode === null) return;
    const result = createKnowledgeNode(selectedKbId, addingNode.parentId, data);
    if ('error' in result) {
      setNodeError(result.error);
    } else {
      setAddingNode(null);
    }
  };

  const handleMoveUp = (node: KnowledgeNode) => {
    const siblings = kbNodes.filter((n) => n.parentId === node.parentId).sort((a, b) => a.order - b.order);
    const idx = siblings.findIndex((n) => n.id === node.id);
    if (idx <= 0) return;
    const prev = siblings[idx - 1];
    updateKnowledgeNode(node.id, { order: prev.order });
    updateKnowledgeNode(prev.id, { order: node.order });
  };

  const handleMoveDown = (node: KnowledgeNode) => {
    const siblings = kbNodes.filter((n) => n.parentId === node.parentId).sort((a, b) => a.order - b.order);
    const idx = siblings.findIndex((n) => n.id === node.id);
    if (idx >= siblings.length - 1) return;
    const next = siblings[idx + 1];
    updateKnowledgeNode(node.id, { order: next.order });
    updateKnowledgeNode(next.id, { order: node.order });
  };

  if (!selectedKbId) {
    return (
      <div className="space-y-5 max-w-4xl mx-auto">
        <div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Knowledge Tree</h2>
        </div>
        <KBSelector />
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Knowledge Tree</h2>
          {kb && <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{kb.name}</p>}
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => setCollapsed(new Set())}>Expand All</Button>
          <Button variant="secondary" size="sm" onClick={() => {
            const ids = new Set(kbNodes.filter((n) => n.level > 0).map((n) => n.id));
            setCollapsed(ids);
          }}>Collapse All</Button>
          <Button variant="primary" size="sm" icon={<Plus className="h-4 w-4" />} onClick={handleAddRoot}>
            Add Chapter
          </Button>
        </div>
      </div>

      <KBSelector showPrompt={false} />

      {/* Level info */}
      <div className="flex gap-2 flex-wrap">
        {[1, 2, 3, 4].map((l) => (
          <span key={l} className={cn('text-xs px-2 py-1 rounded border', getLevelBadgeClass(l))}>
            Level {l} {l === MAX_BRANCH_LEVEL ? '(max)' : ''}
          </span>
        ))}
        <span className="text-xs px-2 py-1 rounded border bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-700 flex items-center gap-1">
          <Info className="h-3 w-3" /> Max {MAX_BRANCH_LEVEL} levels
        </span>
      </div>

      {nodeError && (
        <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-lg text-sm text-red-700 dark:text-red-300" role="alert">
          <strong>Error:</strong> {nodeError}
          <button onClick={() => setNodeError(null)} className="ml-2 underline text-xs">dismiss</button>
        </div>
      )}

      {/* Tree */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        {topLevelNodes.length === 0 ? (
          <div className="p-8 text-center text-gray-500 dark:text-gray-400">
            <p className="text-sm">No chapters yet. Click "Add Chapter" to get started.</p>
          </div>
        ) : (
          <ul role="tree" aria-label="Knowledge tree" className="p-2">
            {topLevelNodes.map((node) => (
              <TreeNodeItem
                key={node.id}
                node={node}
                collapsed={collapsed}
                onToggle={toggleCollapse}
                onAddChild={handleAddChild}
                onAddSibling={handleAddSibling}
                onEdit={setEditingNode}
                onDelete={setDeletingNode}
                onMoveUp={handleMoveUp}
                onMoveDown={handleMoveDown}
              />
            ))}
          </ul>
        )}
      </div>

      {/* Add Node Modal */}
      {addingNode !== null && (
        <NodeFormModal
          open={true}
          onClose={() => { setAddingNode(null); setNodeError(null); }}
          mode={addingNode.mode}
          parentLevel={addingNode.parentLevel}
          newLevel={addingNode.parentLevel + 1}
          onSubmit={handleCreateNode}
        />
      )}

      {/* Edit Node Modal */}
      {editingNode && (
        <NodeFormModal
          open={true}
          onClose={() => setEditingNode(null)}
          initialData={editingNode}
          mode="child"
          parentLevel={editingNode.level - 1}
          newLevel={editingNode.level}
          onSubmit={(data) => {
            updateKnowledgeNode(editingNode.id, data);
            setEditingNode(null);
          }}
        />
      )}

      {/* Delete Confirm */}
      {deletingNode && (
        <Modal
          open={true}
          onClose={() => setDeletingNode(null)}
          title="Delete Node"
          size="sm"
          footer={
            <div className="flex gap-2 justify-end">
              <Button variant="secondary" onClick={() => setDeletingNode(null)}>Cancel</Button>
              <Button variant="danger" onClick={() => {
                deleteKnowledgeNode(deletingNode.id);
                setDeletingNode(null);
              }}>Delete</Button>
            </div>
          }
        >
          <p className="text-sm text-gray-700 dark:text-gray-300">
            Delete <strong>"{deletingNode.title}"</strong>? All child nodes and progress records for this node will also be deleted.
          </p>
        </Modal>
      )}
    </div>
  );
}

// ─── Tree Node Item ───────────────────────────────────────────────────────────

const levelIndent = [0, 0, 20, 40, 60];
const levelColors = [
  '',
  'border-l-teal-500',
  'border-l-blue-500',
  'border-l-purple-500',
  'border-l-orange-500',
];

function getLevelBadgeClass(level: number) {
  const colors = [
    '',
    'bg-teal-50 dark:bg-teal-900/20 text-teal-700 dark:text-teal-400 border-teal-200 dark:border-teal-700',
    'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-700',
    'bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-700',
    'bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-400 border-orange-200 dark:border-orange-700',
  ];
  return colors[level] ?? colors[4];
}

interface TreeNodeItemProps {
  node: TreeNode;
  collapsed: Set<string>;
  onToggle: (id: string) => void;
  onAddChild: (node: TreeNode) => void;
  onAddSibling: (node: TreeNode) => void;
  onEdit: (node: KnowledgeNode) => void;
  onDelete: (node: KnowledgeNode) => void;
  onMoveUp: (node: KnowledgeNode) => void;
  onMoveDown: (node: KnowledgeNode) => void;
}

function TreeNodeItem({
  node,
  collapsed,
  onToggle,
  onAddChild,
  onAddSibling,
  onEdit,
  onDelete,
  onMoveUp,
  onMoveDown,
}: TreeNodeItemProps) {
  const isCollapsed = collapsed.has(node.id);
  const hasChildren = node.children.length > 0;
  const canAddChildHere = canAddChild(node);

  return (
    <li
      role="treeitem"
      aria-expanded={hasChildren ? !isCollapsed : undefined}
      style={{ paddingLeft: `${levelIndent[node.level] ?? 60}px` }}
    >
      <div
        className={cn(
          'flex items-center gap-2 py-1.5 px-2 rounded-md group hover:bg-gray-50 dark:hover:bg-gray-800 border-l-2',
          levelColors[node.level] ?? levelColors[4]
        )}
      >
        {/* Expand/Collapse */}
        <button
          onClick={() => hasChildren && onToggle(node.id)}
          className={cn(
            'flex-shrink-0 w-5 h-5 flex items-center justify-center rounded text-gray-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500',
            hasChildren ? 'hover:text-gray-700 dark:hover:text-gray-200' : 'cursor-default'
          )}
          aria-label={hasChildren ? (isCollapsed ? 'Expand' : 'Collapse') : undefined}
          tabIndex={hasChildren ? 0 : -1}
        >
          {hasChildren ? (
            isCollapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <span className="w-2 h-2 rounded-full bg-gray-200 dark:bg-gray-700 block" aria-hidden="true" />
          )}
        </button>

        {/* Level badge */}
        <span className={cn('text-xs px-1.5 py-0.5 rounded font-mono flex-shrink-0', getLevelBadgeClass(node.level))}>
          L{node.level}
        </span>

        {/* Title */}
        <div className="flex-1 min-w-0">
          <span className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate block">
            {node.title}
          </span>
          {node.description && (
            <span className="text-xs text-gray-500 dark:text-gray-400 truncate block">{node.description}</span>
          )}
        </div>

        {/* Child count */}
        {hasChildren && (
          <span className="text-xs text-gray-400 dark:text-gray-500 flex-shrink-0">
            {node.childCount}
          </span>
        )}

        {/* Node type */}
        <span className="text-xs text-gray-400 dark:text-gray-500 flex-shrink-0 hidden md:inline">
          {node.nodeType}
        </span>

        {/* Actions */}
        <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
          <button
            onClick={() => onMoveUp(node)}
            className="p-1 rounded text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
            aria-label={`Move ${node.title} up`}
          >
            <ArrowUp className="h-3 w-3" />
          </button>
          <button
            onClick={() => onMoveDown(node)}
            className="p-1 rounded text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
            aria-label={`Move ${node.title} down`}
          >
            <ArrowDown className="h-3 w-3" />
          </button>
          {canAddChildHere && (
            <button
              onClick={() => onAddChild(node)}
              className="p-1 rounded text-teal-500 hover:text-teal-700 dark:hover:text-teal-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
              aria-label={`Add child to ${node.title}`}
              title={`Add child (Level ${node.level + 1})`}
            >
              <PlusCircle className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            onClick={() => onAddSibling(node)}
            className="p-1 rounded text-blue-500 hover:text-blue-700 dark:hover:text-blue-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
            aria-label={`Add sibling to ${node.title}`}
            title="Add sibling"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => onEdit(node)}
            className="p-1 rounded text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
            aria-label={`Edit ${node.title}`}
          >
            <Edit2 className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => onDelete(node)}
            className="p-1 rounded text-gray-400 hover:text-red-600 dark:hover:text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
            aria-label={`Delete ${node.title}`}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Children */}
      {hasChildren && !isCollapsed && (
        <ul role="group">
          {node.children.map((child) => (
            <TreeNodeItem
              key={child.id}
              node={child}
              collapsed={collapsed}
              onToggle={onToggle}
              onAddChild={onAddChild}
              onAddSibling={onAddSibling}
              onEdit={onEdit}
              onDelete={onDelete}
              onMoveUp={onMoveUp}
              onMoveDown={onMoveDown}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

// ─── Node Form Modal ──────────────────────────────────────────────────────────

interface NodeFormModalProps {
  open: boolean;
  onClose: () => void;
  initialData?: KnowledgeNode;
  mode: 'child' | 'sibling';
  parentLevel: number;
  newLevel: number;
  onSubmit: (data: Partial<KnowledgeNode>) => void;
}

function NodeFormModal({ open, onClose, initialData, mode, newLevel, onSubmit }: NodeFormModalProps) {
  const [form, setForm] = useState({
    title: initialData?.title ?? '',
    description: initialData?.description ?? '',
    nodeType: initialData?.nodeType ?? (newLevel === 1 ? 'chapter' : 'topic'),
    tags: initialData?.tags.join(', ') ?? '',
    examples: initialData?.examples.join('\n') ?? '',
    resources: initialData?.resources.join('\n') ?? '',
  });
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) { setError('Title is required'); return; }
    onSubmit({
      title: form.title.trim(),
      description: form.description.trim(),
      nodeType: form.nodeType as any,
      tags: form.tags ? form.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
      examples: form.examples ? form.examples.split('\n').map((e) => e.trim()).filter(Boolean) : [],
      resources: form.resources ? form.resources.split('\n').map((r) => r.trim()).filter(Boolean) : [],
    });
  };

  const title = initialData
    ? 'Edit Node'
    : mode === 'child'
    ? `Add Child Node (Level ${newLevel})`
    : `Add Sibling Node (Level ${newLevel})`;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="md"
      footer={
        <div className="flex gap-2 justify-end">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={handleSubmit}>{initialData ? 'Save' : 'Add Node'}</Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {!initialData && (
          <div className="flex items-center gap-2 p-2 bg-gray-50 dark:bg-gray-800 rounded text-xs text-gray-600 dark:text-gray-400">
            <Info className="h-3.5 w-3.5 flex-shrink-0" />
            Adding at <strong>Level {newLevel}</strong> {newLevel >= MAX_BRANCH_LEVEL ? '(maximum level — no children can be added)' : ''}
          </div>
        )}
        {error && <p className="text-sm text-red-600 dark:text-red-400" role="alert">{error}</p>}
        <Input
          label="Title"
          required
          value={form.title}
          onChange={(e) => { setForm((f) => ({ ...f, title: e.target.value })); setError(''); }}
          placeholder="Node title"
          error={error}
        />
        <Textarea
          label="Description"
          value={form.description}
          onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          placeholder="Optional description"
        />
        <Select
          label="Node Type"
          value={form.nodeType}
          onChange={(e) => setForm((f) => ({ ...f, nodeType: e.target.value as import('@/lib/types').NodeType }))}
          options={NODE_TYPES}
        />
        <Input
          label="Tags"
          value={form.tags}
          onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
          placeholder="comma, separated, tags"
          hint="Separate tags with commas"
        />
        <Textarea
          label="Examples"
          value={form.examples}
          onChange={(e) => setForm((f) => ({ ...f, examples: e.target.value }))}
          placeholder="One example per line"
          hint="One example per line"
        />
        <Textarea
          label="Resources"
          value={form.resources}
          onChange={(e) => setForm((f) => ({ ...f, resources: e.target.value }))}
          placeholder="One resource per line"
          hint="One resource per line"
        />
      </form>
    </Modal>
  );
}
