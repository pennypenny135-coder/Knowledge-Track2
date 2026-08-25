import { useState, useMemo } from 'react';
import { useApp } from '@/lib/AppContext';
import { KBSelector } from '@/components/shared/KBSelector';
import { getScoreBgClass, statusLabel } from '@/lib/progress-service';
import type { ProgressStatus } from '@/lib/types';
import { cn } from '@/utils/cn';
import { AlertCircle } from 'lucide-react';

export function ProgressMatrixPage() {
  const {
    selectedKbId,
    knowledgeBases,
    knowledgeNodes,
    learners,
    learnerKnowledgeBases,
    progressRecords,
  } = useApp();

  const [chapterFilter, setChapterFilter] = useState('');
  // statusFilter reserved for future use
  const [showNotAssessed, setShowNotAssessed] = useState(false);
  const [showNeedsReview, setShowNeedsReview] = useState(false);

  const kb = knowledgeBases.find((k) => k.id === selectedKbId);

  // KB learners
  const kbLearnerIds = new Set(
    learnerKnowledgeBases.filter((x) => x.knowledgeBaseId === selectedKbId).map((x) => x.learnerId)
  );
  const kbLearners = learners.filter((l) => kbLearnerIds.has(l.id));

  // KB nodes (non-root, non-chapter for leaf-level display)
  const kbNodes = knowledgeNodes.filter((n) => n.knowledgeBaseId === selectedKbId && n.level > 0);
  const chapters = kbNodes.filter((n) => n.level === 1);

  // Filter nodes
  const filteredNodes = useMemo(() => {
    let nodes = kbNodes;
    if (chapterFilter) {
      // Get all descendants of selected chapter
      const descIds = new Set<string>();
      const traverse = (parentId: string) => {
        kbNodes.filter((n) => n.parentId === parentId).forEach((n) => {
          descIds.add(n.id);
          traverse(n.id);
        });
      };
      traverse(chapterFilter);
      descIds.add(chapterFilter);
      nodes = nodes.filter((n) => descIds.has(n.id));
    }
    return nodes.sort((a, b) => {
      if (a.level !== b.level) return a.level - b.level;
      return a.order - b.order;
    });
  }, [kbNodes, chapterFilter]);

  const getRecord = (learnerId: string, nodeId: string) =>
    progressRecords.find(
      (pr) =>
        pr.learnerId === learnerId &&
        pr.knowledgeBaseId === selectedKbId &&
        pr.knowledgeNodeId === nodeId
    );

  const finalNodes = filteredNodes.filter((node) => {
    if (showNotAssessed) {
      const hasAnyRecord = kbLearners.some((l) => {
        const r = getRecord(l.id, node.id);
        return r && r.score > 0;
      });
      return !hasAnyRecord;
    }
    if (showNeedsReview) {
      return kbLearners.some((l) => {
        const r = getRecord(l.id, node.id);
        return r?.status === 'needs-review';
      });
    }
    return true;
  });

  if (!selectedKbId) {
    return (
      <div className="space-y-5 max-w-5xl mx-auto">
        <div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Progress Matrix</h2>
        </div>
        <KBSelector promptText="請先選擇一個知識庫，以查看進度矩陣。" />
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Progress Matrix</h2>
        {kb && <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{kb.name}</p>}
      </div>

      <KBSelector showPrompt={false} />

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <select
          value={chapterFilter}
          onChange={(e) => setChapterFilter(e.target.value)}
          className="rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
          aria-label="Filter by chapter"
        >
          <option value="">All Chapters</option>
          {chapters.map((c) => (
            <option key={c.id} value={c.id}>{c.title}</option>
          ))}
        </select>

        <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
          <input
            type="checkbox"
            checked={showNotAssessed}
            onChange={(e) => { setShowNotAssessed(e.target.checked); if (e.target.checked) setShowNeedsReview(false); }}
            className="rounded border-gray-300 text-teal-600 focus:ring-teal-500"
          />
          Show unassessed only
        </label>

        <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
          <input
            type="checkbox"
            checked={showNeedsReview}
            onChange={(e) => { setShowNeedsReview(e.target.checked); if (e.target.checked) setShowNotAssessed(false); }}
            className="rounded border-gray-300 text-teal-600 focus:ring-teal-500"
          />
          Show needs review only
        </label>
      </div>

      {kbLearners.length === 0 ? (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-8 text-center text-gray-500 dark:text-gray-400">
          <p className="text-sm">No learners in this knowledge base.</p>
        </div>
      ) : finalNodes.length === 0 ? (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-8 text-center text-gray-500 dark:text-gray-400">
          <p className="text-sm">No nodes match the selected filters.</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm" aria-label="Progress matrix">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
                  <th
                    scope="col"
                    className="sticky left-0 bg-gray-50 dark:bg-gray-800 px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide min-w-[200px] z-10"
                  >
                    Knowledge Point
                  </th>
                  {kbLearners.map((l) => (
                    <th
                      key={l.id}
                      scope="col"
                      className="px-3 py-3 text-center text-xs font-semibold text-gray-600 dark:text-gray-400 min-w-[100px] whitespace-nowrap"
                    >
                      {l.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {finalNodes.map((node) => (
                  <tr key={node.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                    <td className="sticky left-0 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800/50 px-4 py-2 z-10">
                      <div style={{ paddingLeft: `${(node.level - 1) * 16}px` }}>
                        <span
                          className={cn(
                            'inline-block text-xs px-1.5 py-0.5 rounded mr-2 font-mono',
                            getLevelClass(node.level)
                          )}
                        >
                          L{node.level}
                        </span>
                        <span className="text-gray-900 dark:text-gray-100 text-xs">{node.title}</span>
                      </div>
                    </td>
                    {kbLearners.map((l) => {
                      const record = getRecord(l.id, node.id);
                      return (
                        <MatrixCell
                          key={l.id}
                          record={record}
                          learnerId={l.id}
                          nodeTitle={node.title}
                          learnerName={l.name}
                        />
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Legend */}
          <div className="px-4 py-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
            <div className="flex flex-wrap gap-3 text-xs text-gray-600 dark:text-gray-400">
              <span className="font-medium">Score:</span>
              {[0, 1, 2, 3, 4, 5].map((s) => (
                <span
                  key={s}
                  className={cn('px-2 py-0.5 rounded border', getScoreBgClass(s))}
                >
                  {s}
                </span>
              ))}
              <span className="ml-4 font-medium">Status:</span>
              <span className="flex items-center gap-1">
                <AlertCircle className="h-3 w-3 text-orange-500" /> needs-review
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function getLevelClass(level: number) {
  const classes = [
    '',
    'bg-teal-100 dark:bg-teal-900/30 text-teal-700 dark:text-teal-400',
    'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400',
    'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400',
    'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400',
  ];
  return classes[level] ?? classes[4];
}

interface MatrixCellProps {
  record?: import('@/lib/types').ProgressRecord;
  learnerId: string;
  nodeTitle: string;
  learnerName: string;
}

function MatrixCell({ record, nodeTitle, learnerName }: MatrixCellProps) {
  const score = record?.score ?? null;
  const status = record?.status;
  const needsReview = status === 'needs-review';
  const hasNextReview = record?.nextReviewAt && new Date(record.nextReviewAt) <= new Date();

  if (score === null || score === 0) {
    return (
      <td className="px-3 py-2 text-center">
        <span
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-xs font-mono bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500 border border-gray-200 dark:border-gray-700"
          aria-label={`${learnerName}: ${nodeTitle} — not assessed`}
          title={`${learnerName}: ${nodeTitle} — not assessed`}
        >
          —
        </span>
      </td>
    );
  }

  return (
    <td className="px-3 py-2 text-center">
      <div className="relative inline-flex">
        <span
          className={cn(
            'inline-flex items-center justify-center w-8 h-8 rounded-lg text-xs font-mono border',
            getScoreBgClass(score),
            needsReview && 'ring-2 ring-orange-400'
          )}
          aria-label={`${learnerName}: ${nodeTitle} — Score: ${score}/5, ${statusLabel(status as ProgressStatus)}`}
          title={`${learnerName}: ${nodeTitle}\nScore: ${score}/5\nStatus: ${statusLabel(status as ProgressStatus)}${record?.remarks ? '\n' + record.remarks : ''}`}
        >
          {score}
        </span>
        {(needsReview || hasNextReview) && (
          <AlertCircle className="absolute -top-1 -right-1 h-3 w-3 text-orange-500" aria-hidden="true" />
        )}
      </div>
    </td>
  );
}
