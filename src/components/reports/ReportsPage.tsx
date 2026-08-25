import { useMemo } from 'react';
import { useApp } from '@/lib/AppContext';
import { KBSelector } from '@/components/shared/KBSelector';
import { getScoreBgClass } from '@/lib/progress-service';
import { cn } from '@/utils/cn';
import { TrendingUp, AlertCircle, CheckCircle2, Star, Clock } from 'lucide-react';
import { format } from 'date-fns';

export function ReportsPage() {
  const {
    selectedKbId,
    knowledgeBases,
    knowledgeNodes,
    learners,
    learnerKnowledgeBases,
    progressRecords,
  } = useApp();

  const kb = knowledgeBases.find((k) => k.id === selectedKbId);

  const kbLearnerIds = useMemo(() => new Set(
    learnerKnowledgeBases.filter((x) => x.knowledgeBaseId === selectedKbId).map((x) => x.learnerId)
  ), [learnerKnowledgeBases, selectedKbId]);

  const kbLearners = useMemo(() => learners.filter((l) => kbLearnerIds.has(l.id)), [learners, kbLearnerIds]);
  const kbNodes = useMemo(() => knowledgeNodes.filter((n) => n.knowledgeBaseId === selectedKbId && n.level > 0), [knowledgeNodes, selectedKbId]);
  const kbProgress = useMemo(() => progressRecords.filter((pr) => pr.knowledgeBaseId === selectedKbId), [progressRecords, selectedKbId]);

  // Overdue reviews
  const overdueReviews = useMemo(() =>
    kbProgress.filter((pr) => pr.nextReviewAt && new Date(pr.nextReviewAt) <= new Date()),
    [kbProgress]
  );

  // Top scorers per node
  const nodeAverages = useMemo(() =>
    kbNodes.map((node) => {
      const records = kbProgress.filter((pr) => pr.knowledgeNodeId === node.id && pr.score > 0);
      const avg = records.length > 0
        ? records.reduce((s, r) => s + r.score, 0) / records.length
        : null;
      return { node, avg, count: records.length };
    }).filter((x) => x.avg !== null).sort((a, b) => (b.avg ?? 0) - (a.avg ?? 0)),
    [kbNodes, kbProgress]
  );

  // Learner leaderboard
  const learnerAverages = useMemo(() =>
    kbLearners.map((l) => {
      const records = kbProgress.filter((pr) => pr.learnerId === l.id && pr.score > 0);
      const avg = records.length > 0
        ? records.reduce((s, r) => s + r.score, 0) / records.length
        : null;
      const mastered = kbProgress.filter((pr) => pr.learnerId === l.id && pr.status === 'mastered').length;
      const needsReview = kbProgress.filter((pr) => pr.learnerId === l.id && pr.status === 'needs-review').length;
      return { learner: l, avg, count: records.length, mastered, needsReview };
    }).filter((x) => x.avg !== null).sort((a, b) => (b.avg ?? 0) - (a.avg ?? 0)),
    [kbLearners, kbProgress]
  );

  // Needs review breakdown
  const needsReviewRecords = useMemo(() =>
    kbProgress.filter((pr) => pr.status === 'needs-review'),
    [kbProgress]
  );

  if (!selectedKbId) {
    return (
      <div className="space-y-5 max-w-4xl mx-auto">
        <div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Reports</h2>
        </div>
        <KBSelector promptText="請先選擇一個知識庫，以查看報告。" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Reports</h2>
        {kb && <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{kb.name}</p>}
      </div>

      <KBSelector showPrompt={false} />

      {/* Overdue reviews */}
      {overdueReviews.length > 0 && (
        <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-700 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <AlertCircle className="h-5 w-5 text-orange-600 dark:text-orange-400" />
            <h3 className="font-semibold text-orange-800 dark:text-orange-300">
              Overdue Reviews ({overdueReviews.length})
            </h3>
          </div>
          <div className="space-y-2">
            {overdueReviews.slice(0, 5).map((pr) => {
              const l = learners.find((x) => x.id === pr.learnerId);
              const n = knowledgeNodes.find((x) => x.id === pr.knowledgeNodeId);
              return (
                <div key={pr.id} className="flex items-center gap-3 text-sm">
                  <span className="font-medium text-orange-800 dark:text-orange-300">{l?.name ?? '?'}</span>
                  <span className="text-orange-600 dark:text-orange-400">—</span>
                  <span className="text-orange-700 dark:text-orange-300">{n?.title ?? '?'}</span>
                  <span className="ml-auto text-xs text-orange-500 dark:text-orange-400">
                    Due: {pr.nextReviewAt ? format(new Date(pr.nextReviewAt), 'MMM d') : '—'}
                  </span>
                </div>
              );
            })}
            {overdueReviews.length > 5 && (
              <p className="text-xs text-orange-600 dark:text-orange-400">…and {overdueReviews.length - 5} more</p>
            )}
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* Learner leaderboard */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center gap-2 mb-4">
            <Star className="h-4 w-4 text-teal-600 dark:text-teal-400" />
            <h3 className="font-semibold text-gray-800 dark:text-gray-200 text-sm">Learner Performance</h3>
          </div>
          {learnerAverages.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">No progress records yet.</p>
          ) : (
            <div className="space-y-3">
              {learnerAverages.map((entry, idx) => (
                <div key={entry.learner.id} className="flex items-center gap-3">
                  <span className={cn('w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0',
                    idx === 0 ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400' :
                    idx === 1 ? 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400' :
                    idx === 2 ? 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400' :
                    'bg-gray-50 dark:bg-gray-800 text-gray-500 dark:text-gray-400'
                  )}>
                    {idx + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">{entry.learner.name}</p>
                    <div className="flex gap-3 text-xs text-gray-500 dark:text-gray-400">
                      <span>{entry.count} assessed</span>
                      <span className="flex items-center gap-0.5"><CheckCircle2 className="h-3 w-3 text-green-500" />{entry.mastered} mastered</span>
                      {entry.needsReview > 0 && <span className="flex items-center gap-0.5"><AlertCircle className="h-3 w-3 text-orange-500" />{entry.needsReview} review</span>}
                    </div>
                  </div>
                  <span className={cn('text-sm font-bold px-2 py-1 rounded border', getScoreBgClass(Math.round(entry.avg ?? 0)))}>
                    {(entry.avg ?? 0).toFixed(1)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Node performance */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <h3 className="font-semibold text-gray-800 dark:text-gray-200 text-sm">Knowledge Point Performance</h3>
          </div>
          {nodeAverages.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">No progress records yet.</p>
          ) : (
            <div className="space-y-2">
              {nodeAverages.slice(0, 8).map((entry) => (
                <div key={entry.node.id} className="flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-700 dark:text-gray-300 truncate">{entry.node.title}</p>
                    <div className="h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full mt-1 overflow-hidden">
                      <div
                        className="h-full bg-blue-400 dark:bg-blue-500 rounded-full"
                        style={{ width: `${((entry.avg ?? 0) / 5) * 100}%` }}
                      />
                    </div>
                  </div>
                  <span className={cn('text-xs font-bold px-1.5 py-0.5 rounded border flex-shrink-0', getScoreBgClass(Math.round(entry.avg ?? 0)))}>
                    {(entry.avg ?? 0).toFixed(1)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Needs review breakdown */}
      {needsReviewRecords.length > 0 && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center gap-2 mb-4">
            <Clock className="h-4 w-4 text-orange-500 dark:text-orange-400" />
            <h3 className="font-semibold text-gray-800 dark:text-gray-200 text-sm">
              Needs Review ({needsReviewRecords.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm" aria-label="Needs review list">
              <thead>
                <tr className="text-left text-xs text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-700">
                  <th scope="col" className="pb-2 pr-4 font-semibold">Learner</th>
                  <th scope="col" className="pb-2 pr-4 font-semibold">Knowledge Point</th>
                  <th scope="col" className="pb-2 pr-4 font-semibold">Score</th>
                  <th scope="col" className="pb-2 pr-4 font-semibold">Weaknesses</th>
                  <th scope="col" className="pb-2 font-semibold">Next Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {needsReviewRecords.slice(0, 10).map((pr) => {
                  const l = learners.find((x) => x.id === pr.learnerId);
                  const n = knowledgeNodes.find((x) => x.id === pr.knowledgeNodeId);
                  return (
                    <tr key={pr.id}>
                      <td className="py-2 pr-4 font-medium text-gray-900 dark:text-gray-100">{l?.name ?? '?'}</td>
                      <td className="py-2 pr-4 text-gray-700 dark:text-gray-300 max-w-[200px] truncate">{n?.title ?? '?'}</td>
                      <td className="py-2 pr-4">
                        <span className={cn('px-2 py-0.5 rounded text-xs font-mono border', getScoreBgClass(pr.score))}>
                          {pr.score}/5
                        </span>
                      </td>
                      <td className="py-2 pr-4 text-xs text-gray-500 dark:text-gray-400 max-w-[200px] truncate">
                        {pr.weaknesses || '—'}
                      </td>
                      <td className="py-2 text-xs text-gray-500 dark:text-gray-400">
                        {pr.nextReviewAt ? format(new Date(pr.nextReviewAt), 'MMM d, yyyy') : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
