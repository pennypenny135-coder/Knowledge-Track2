// ─── Core Types ───────────────────────────────────────────────────────────────

export type NodeType =
  | 'root'
  | 'chapter'
  | 'topic'
  | 'knowledge-point'
  | 'sop-step'
  | 'checklist';

export type ProgressStatus =
  | 'not-started'
  | 'learning'
  | 'needs-review'
  | 'proficient'
  | 'mastered';

export type LearnerStatus = 'active' | 'inactive' | 'completed';

export type KnowledgeBaseCategory =
  | 'Academic'
  | 'Company SOP'
  | 'Employee Training'
  | 'Professional Qualification'
  | 'Language Learning'
  | 'Customer Service'
  | 'Custom';

// ─── Knowledge Base ───────────────────────────────────────────────────────────

export interface KnowledgeBase {
  id: string;
  name: string;
  description: string;
  category: KnowledgeBaseCategory | string;
  author: string;
  version: string;
  color?: string;
  icon?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Knowledge Node ───────────────────────────────────────────────────────────

export interface KnowledgeNode {
  id: string;
  knowledgeBaseId: string;
  parentId: string | null;
  title: string;
  description: string;
  level: number; // 0 = root, 1–4 = branches
  nodeType: NodeType;
  order: number;
  tags: string[];
  examples: string[];
  resources: string[];
  createdAt: string;
  updatedAt: string;
}

// ─── Learner ──────────────────────────────────────────────────────────────────

export interface Learner {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Learner ↔ Knowledge Base Relation ───────────────────────────────────────

export interface LearnerKnowledgeBase {
  id: string;
  learnerId: string;
  knowledgeBaseId: string;
  group: string;
  joinedAt: string;
  status: LearnerStatus;
  notes: string;
}

// ─── Progress Record ──────────────────────────────────────────────────────────

export interface ProgressRecord {
  id: string;
  learnerId: string;
  knowledgeBaseId: string;
  knowledgeNodeId: string;
  score: number; // 0–5
  status: ProgressStatus;
  remarks: string;
  strengths: string;
  weaknesses: string;
  lastReviewedAt: string | null;
  nextReviewAt: string | null;
  createdAt: string;
  updatedAt: string;
}

// ─── App Settings ─────────────────────────────────────────────────────────────

export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  language: string;
  dateFormat: string;
  lastBackupReminder: string | null;
  schemaVersion: string;
}

// ─── Export / Import Bundles ─────────────────────────────────────────────────

export interface ExportBundle {
  schemaVersion: string;
  exportedAt: string;
  metadata: {
    appName: string;
    exportType: 'all';
    totalKnowledgeBases: number;
    totalNodes: number;
    totalLearners: number;
    totalProgressRecords: number;
  };
  knowledgeBases: KnowledgeBase[];
  knowledgeNodes: KnowledgeNode[];
  learners: Learner[];
  learnerKnowledgeBases: LearnerKnowledgeBase[];
  progressRecords: ProgressRecord[];
  settings: AppSettings;
}

export interface KnowledgeBaseExport {
  schemaVersion: string;
  exportedAt: string;
  exportType: 'knowledge-base';
  metadata: {
    appName: string;
    knowledgeBaseName: string;
    totalNodes: number;
    totalLearners: number;
    totalProgressRecords: number;
  };
  knowledgeBase: KnowledgeBase;
  knowledgeNodes: KnowledgeNode[];
  learners: Learner[];
  learnerKnowledgeBases: LearnerKnowledgeBase[];
  progressRecords: ProgressRecord[];
}

export interface ImportResult {
  success: boolean;
  message: string;
  imported?: {
    knowledgeBases: number;
    nodes: number;
    learners: number;
    relations: number;
    progressRecords: number;
  };
  errors?: string[];
}

// ─── Dashboard Stats ──────────────────────────────────────────────────────────

export interface DashboardStats {
  totalKnowledgeBases: number;
  totalNodes: number;
  totalLearners: number;
  // Per-KB stats (only when KB selected)
  kbStats?: {
    knowledgeBaseId: string;
    knowledgeBaseName: string;
    learnerCount: number;
    nodeCount: number;
    averageScore: number;
    completionRate: number;
    needsReviewCount: number;
    masteredCount: number;
    recentUpdates: ProgressRecord[];
    chapterCompletions: ChapterCompletion[];
  };
}

export interface ChapterCompletion {
  chapterId: string;
  chapterTitle: string;
  totalNodes: number;
  assessedNodes: number;
  averageScore: number;
}

// ─── App State ────────────────────────────────────────────────────────────────

export interface AppData {
  knowledgeBases: KnowledgeBase[];
  knowledgeNodes: KnowledgeNode[];
  learners: Learner[];
  learnerKnowledgeBases: LearnerKnowledgeBase[];
  progressRecords: ProgressRecord[];
  settings: AppSettings;
}

export const SCHEMA_VERSION = '1.0.0';
export const APP_NAME = 'KnowTrack';
export const MAX_BRANCH_LEVEL = 4;
export const MAX_SCORE = 5;
export const MIN_SCORE = 0;
