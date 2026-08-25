import type { ProgressRecord, ProgressStatus } from './types';
import { MIN_SCORE, MAX_SCORE } from './types';

export function scoreToStatus(score: number): ProgressStatus {
  if (score === 0) return 'not-started';
  if (score === 1) return 'needs-review';
  if (score === 2) return 'learning';
  if (score === 3) return 'learning';
  if (score === 4) return 'proficient';
  return 'mastered';
}

export function scoreLabel(score: number): string {
  switch (score) {
    case 0: return 'Not Started';
    case 1: return 'Not Mastered';
    case 2: return 'Needs Help';
    case 3: return 'Basic Understanding';
    case 4: return 'Mostly Mastered';
    case 5: return 'Fully Mastered';
    default: return 'Unknown';
  }
}

export function statusLabel(status: ProgressStatus): string {
  switch (status) {
    case 'not-started': return 'Not Started';
    case 'learning': return 'Learning';
    case 'needs-review': return 'Needs Review';
    case 'proficient': return 'Proficient';
    case 'mastered': return 'Mastered';
    default: return 'Unknown';
  }
}

export function statusColor(status: ProgressStatus): string {
  switch (status) {
    case 'not-started': return 'status-not-started';
    case 'learning': return 'status-learning';
    case 'needs-review': return 'status-needs-review';
    case 'proficient': return 'status-proficient';
    case 'mastered': return 'status-mastered';
    default: return '';
  }
}

export function validateScore(score: number): boolean {
  return Number.isInteger(score) && score >= MIN_SCORE && score <= MAX_SCORE;
}

export function createEmptyProgress(
  learnerId: string,
  kbId: string,
  nodeId: string
): Omit<ProgressRecord, 'id' | 'createdAt' | 'updatedAt'> {
  return {
    learnerId,
    knowledgeBaseId: kbId,
    knowledgeNodeId: nodeId,
    score: 0,
    status: 'not-started',
    remarks: '',
    strengths: '',
    weaknesses: '',
    lastReviewedAt: null,
    nextReviewAt: null,
  };
}

export function getScoreBgClass(score: number): string {
  if (score === 0) return 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400';
  if (score === 1) return 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400';
  if (score === 2) return 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400';
  if (score === 3) return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400';
  if (score === 4) return 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400';
  return 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400';
}

export function getStatusBadgeClass(status: ProgressStatus): string {
  switch (status) {
    case 'not-started':
      return 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 border-gray-300 dark:border-gray-600';
    case 'learning':
      return 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-400 border-yellow-300 dark:border-yellow-700';
    case 'needs-review':
      return 'bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-400 border-orange-300 dark:border-orange-700';
    case 'proficient':
      return 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 border-blue-300 dark:border-blue-700';
    case 'mastered':
      return 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 border-green-300 dark:border-green-700';
    default:
      return '';
  }
}
