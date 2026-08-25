import { type ReactNode } from 'react';
import { cn } from '@/utils/cn';
import type { ProgressStatus } from '@/lib/types';
import { statusLabel, getStatusBadgeClass, getScoreBgClass, scoreLabel } from '@/lib/progress-service';

interface BadgeProps {
  children: ReactNode;
  className?: string;
}

export function Badge({ children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border',
        className
      )}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: ProgressStatus }) {
  return (
    <Badge className={cn(getStatusBadgeClass(status))}>
      {statusLabel(status)}
    </Badge>
  );
}

export function ScoreBadge({ score }: { score: number }) {
  return (
    <Badge className={cn(getScoreBgClass(score), 'font-mono')}>
      {score}/5 · {scoreLabel(score)}
    </Badge>
  );
}
