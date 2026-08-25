import { BookOpen, Users, Target, TrendingUp, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useApp } from '@/lib/AppContext';
import { statisticsService } from '@/lib/statistics-service';
import { KBSelector } from '@/components/shared/KBSelector';
import { StatusBadge } from '@/components/shared/Badge';
import { format } from 'date-fns';

export function DashboardPage() {
  const {
    knowledgeBases,
    knowledgeNodes,
    learners,
    progressRecords,
    selectedKbId,
  } = useApp();

  const stats = statisticsService.getDashboardStats(
    knowledgeBases,
    knowledgeNodes,
    learners,
    progressRecords,
    selectedKbId ?? undefined
  );

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-1">Dashboard</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">Overview of your knowledge bases and learner progress</p>
      </div>

      {/* KB Selector */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
          Filter by Knowledge Base
        </p>
        <KBSelector showPrompt={false} />
      </div>

      {/* Global stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <StatCard
          icon={<BookOpen className="h-5 w-5" />}
          label="Knowledge Bases"
          value={stats.totalKnowledgeBases}
          color="teal"
        />
        <StatCard
          icon={<Target className="h-5 w-5" />}
          label="Total Nodes"
          value={stats.totalNodes}
          color="blue"
        />
        <StatCard
          icon={<Users className="h-5 w-5" />}
          label="Total Learners"
          value={stats.totalLearners}
          color="purple"
        />
      </div>

      {/* KB-specific stats */}
      {stats.kbStats ? (
        <div className="space-y-5">
          <h3 className="text-base font-semibold text-gray-800 dark:text-gray-200">
            {stats.kbStats.knowledgeBaseName} — Details
          </h3>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard
              icon={<Users className="h-5 w-5" />}
              label="Learners"
              value={stats.kbStats.learnerCount}
              color="teal"
              small
            />
            <StatCard
              icon={<Target className="h-5 w-5" />}
              label="Knowledge Points"
              value={stats.kbStats.nodeCount}
              color="blue"
              small
            />
            <StatCard
              icon={<TrendingUp className="h-5 w-5" />}
              label="Avg Score"
              value={`${stats.kbStats.averageScore.toFixed(1)}/5`}
              color="green"
              small
            />
            <StatCard
              icon={<AlertCircle className="h-5 w-5" />}
              label="Needs Review"
              value={stats.kbStats.needsReviewCount}
              color="orange"
              small
            />
          </div>

          {/* Completion bar */}
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Overall Completion</span>
              <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {stats.kbStats.completionRate.toFixed(1)}%
              </span>
            </div>
            <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden" aria-label={`Completion: ${stats.kbStats.completionRate.toFixed(1)}%`}>
              <div
                className="h-full bg-teal-500 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(stats.kbStats.completionRate, 100)}%` }}
              />
            </div>
            <div className="flex gap-4 mt-3 text-xs text-gray-500 dark:text-gray-400">
              <span className="flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                Mastered: {stats.kbStats.masteredCount}
              </span>
              <span className="flex items-center gap-1">
                <AlertCircle className="h-3.5 w-3.5 text-orange-500" />
                Needs Review: {stats.kbStats.needsReviewCount}
              </span>
            </div>
          </div>

          {/* Chapter completions */}
          {stats.kbStats.chapterCompletions.length > 0 && (
            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
              <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-3">Chapter Progress</h4>
              <div className="space-y-3">
                {stats.kbStats.chapterCompletions.map((c) => (
                  <div key={c.chapterId}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-gray-700 dark:text-gray-300 truncate">{c.chapterTitle}</span>
                      <span className="text-xs text-gray-500 dark:text-gray-400 ml-2 whitespace-nowrap">
                        {c.assessedNodes}/{c.totalNodes} · avg {c.averageScore.toFixed(1)}/5
                      </span>
                    </div>
                    <div className="h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-teal-400 rounded-full"
                        style={{
                          width: c.totalNodes > 0
                            ? `${(c.assessedNodes / c.totalNodes) * 100}%`
                            : '0%',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent updates */}
          {stats.kbStats.recentUpdates.length > 0 && (
            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
              <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-3">Recent Updates</h4>
              <div className="space-y-2">
                {stats.kbStats.recentUpdates.slice(0, 5).map((pr) => {
                  const learner = learners.find((l) => l.id === pr.learnerId);
                  const node = knowledgeNodes.find((n) => n.id === pr.knowledgeNodeId);
                  return (
                    <div key={pr.id} className="flex items-center gap-3 text-sm">
                      <div className="w-6 h-6 rounded-full bg-teal-100 dark:bg-teal-900/40 flex items-center justify-center text-teal-700 dark:text-teal-400 text-xs font-semibold flex-shrink-0">
                        {learner?.name.charAt(0) ?? '?'}
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="font-medium text-gray-900 dark:text-gray-100">{learner?.name ?? 'Unknown'}</span>
                        <span className="text-gray-500 dark:text-gray-400"> — </span>
                        <span className="text-gray-700 dark:text-gray-300 truncate">{node?.title ?? 'Unknown node'}</span>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <StatusBadge status={pr.status} />
                        <span className="text-xs text-gray-400 dark:text-gray-500">
                          {format(new Date(pr.updatedAt), 'MMM d')}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-8 text-center text-gray-500 dark:text-gray-400">
          <BookOpen className="h-10 w-10 mx-auto mb-3 opacity-40" />
          <p className="text-sm">Select a Knowledge Base above to view detailed progress statistics.</p>
        </div>
      )}
    </div>
  );
}

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  color: 'teal' | 'blue' | 'purple' | 'green' | 'orange';
  small?: boolean;
}

const colorClasses = {
  teal: 'bg-teal-50 dark:bg-teal-900/20 text-teal-600 dark:text-teal-400',
  blue: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400',
  purple: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400',
  green: 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400',
  orange: 'bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400',
};

import React from 'react';
function StatCard({ icon, label, value, color, small = false }: StatCardProps) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
      <div className={`inline-flex p-2 rounded-lg mb-3 ${colorClasses[color]}`}>
        {icon}
      </div>
      <div className={`font-bold text-gray-900 dark:text-gray-100 ${small ? 'text-xl' : 'text-2xl'}`}>
        {value}
      </div>
      <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{label}</div>
    </div>
  );
}
