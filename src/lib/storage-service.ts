import type {
  AppData,
  KnowledgeBase,
  KnowledgeNode,
  Learner,
  LearnerKnowledgeBase,
  ProgressRecord,
  AppSettings,
} from './types';
import { SCHEMA_VERSION } from './types';

// ─── Storage Keys ─────────────────────────────────────────────────────────────

const KEYS = {
  knowledgeBases: 'kt_knowledge_bases',
  knowledgeNodes: 'kt_knowledge_nodes',
  learners: 'kt_learners',
  learnerKnowledgeBases: 'kt_learner_knowledge_bases',
  progressRecords: 'kt_progress_records',
  settings: 'kt_settings',
};

// ─── Default Settings ─────────────────────────────────────────────────────────

const defaultSettings: AppSettings = {
  theme: 'system',
  language: 'en',
  dateFormat: 'YYYY-MM-DD',
  lastBackupReminder: null,
  schemaVersion: SCHEMA_VERSION,
};

// ─── Generic read/write helpers ───────────────────────────────────────────────

function readItem<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeItem<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error(`[StorageService] Failed to write key "${key}"`, e);
  }
}

// ─── Storage Service ──────────────────────────────────────────────────────────

export const storageService = {
  // ── Knowledge Bases ──────────────────────────────────────────────────────

  getKnowledgeBases(): KnowledgeBase[] {
    return readItem<KnowledgeBase[]>(KEYS.knowledgeBases, []);
  },

  saveKnowledgeBases(bases: KnowledgeBase[]): void {
    writeItem(KEYS.knowledgeBases, bases);
  },

  getKnowledgeBase(id: string): KnowledgeBase | undefined {
    return this.getKnowledgeBases().find((kb) => kb.id === id);
  },

  upsertKnowledgeBase(kb: KnowledgeBase): void {
    const all = this.getKnowledgeBases();
    const idx = all.findIndex((x) => x.id === kb.id);
    if (idx >= 0) all[idx] = kb;
    else all.push(kb);
    this.saveKnowledgeBases(all);
  },

  deleteKnowledgeBase(id: string): void {
    this.saveKnowledgeBases(this.getKnowledgeBases().filter((x) => x.id !== id));
    // Cascade: remove nodes, relations, progress records
    this.saveKnowledgeNodes(this.getKnowledgeNodes().filter((x) => x.knowledgeBaseId !== id));
    this.saveLearnerKnowledgeBases(
      this.getLearnerKnowledgeBases().filter((x) => x.knowledgeBaseId !== id)
    );
    this.saveProgressRecords(
      this.getProgressRecords().filter((x) => x.knowledgeBaseId !== id)
    );
  },

  // ── Knowledge Nodes ──────────────────────────────────────────────────────

  getKnowledgeNodes(): KnowledgeNode[] {
    return readItem<KnowledgeNode[]>(KEYS.knowledgeNodes, []);
  },

  saveKnowledgeNodes(nodes: KnowledgeNode[]): void {
    writeItem(KEYS.knowledgeNodes, nodes);
  },

  getNodesByKnowledgeBase(kbId: string): KnowledgeNode[] {
    return this.getKnowledgeNodes().filter((n) => n.knowledgeBaseId === kbId);
  },

  upsertKnowledgeNode(node: KnowledgeNode): void {
    const all = this.getKnowledgeNodes();
    const idx = all.findIndex((x) => x.id === node.id);
    if (idx >= 0) all[idx] = node;
    else all.push(node);
    this.saveKnowledgeNodes(all);
  },

  deleteKnowledgeNode(id: string): void {
    // Recursively find children
    const allNodes = this.getKnowledgeNodes();
    const idsToDelete = new Set<string>();
    const collectDescendants = (nodeId: string) => {
      idsToDelete.add(nodeId);
      allNodes.filter((n) => n.parentId === nodeId).forEach((n) => collectDescendants(n.id));
    };
    collectDescendants(id);
    this.saveKnowledgeNodes(allNodes.filter((n) => !idsToDelete.has(n.id)));
    this.saveProgressRecords(
      this.getProgressRecords().filter((pr) => !idsToDelete.has(pr.knowledgeNodeId))
    );
  },

  // ── Learners ─────────────────────────────────────────────────────────────

  getLearners(): Learner[] {
    return readItem<Learner[]>(KEYS.learners, []);
  },

  saveLearners(learners: Learner[]): void {
    writeItem(KEYS.learners, learners);
  },

  getLearner(id: string): Learner | undefined {
    return this.getLearners().find((l) => l.id === id);
  },

  upsertLearner(learner: Learner): void {
    const all = this.getLearners();
    const idx = all.findIndex((x) => x.id === learner.id);
    if (idx >= 0) all[idx] = learner;
    else all.push(learner);
    this.saveLearners(all);
  },

  deleteLearner(id: string): void {
    this.saveLearners(this.getLearners().filter((x) => x.id !== id));
    this.saveLearnerKnowledgeBases(
      this.getLearnerKnowledgeBases().filter((x) => x.learnerId !== id)
    );
    this.saveProgressRecords(this.getProgressRecords().filter((x) => x.learnerId !== id));
  },

  getLearnersByKnowledgeBase(kbId: string): Learner[] {
    const lkbs = this.getLearnerKnowledgeBases().filter((x) => x.knowledgeBaseId === kbId);
    const learnerIds = new Set(lkbs.map((x) => x.learnerId));
    return this.getLearners().filter((l) => learnerIds.has(l.id));
  },

  // ── Learner ↔ Knowledge Base Relations ───────────────────────────────────

  getLearnerKnowledgeBases(): LearnerKnowledgeBase[] {
    return readItem<LearnerKnowledgeBase[]>(KEYS.learnerKnowledgeBases, []);
  },

  saveLearnerKnowledgeBases(lkbs: LearnerKnowledgeBase[]): void {
    writeItem(KEYS.learnerKnowledgeBases, lkbs);
  },

  getLearnerKnowledgeBase(learnerId: string, kbId: string): LearnerKnowledgeBase | undefined {
    return this.getLearnerKnowledgeBases().find(
      (x) => x.learnerId === learnerId && x.knowledgeBaseId === kbId
    );
  },

  getLearnerKnowledgeBasesByKB(kbId: string): LearnerKnowledgeBase[] {
    return this.getLearnerKnowledgeBases().filter((x) => x.knowledgeBaseId === kbId);
  },

  upsertLearnerKnowledgeBase(lkb: LearnerKnowledgeBase): void {
    const all = this.getLearnerKnowledgeBases();
    const idx = all.findIndex((x) => x.id === lkb.id);
    if (idx >= 0) all[idx] = lkb;
    else all.push(lkb);
    this.saveLearnerKnowledgeBases(all);
  },

  deleteLearnerKnowledgeBase(id: string): void {
    const lkb = this.getLearnerKnowledgeBases().find((x) => x.id === id);
    if (!lkb) return;
    this.saveLearnerKnowledgeBases(this.getLearnerKnowledgeBases().filter((x) => x.id !== id));
    // Remove progress records for this learner-KB combo
    this.saveProgressRecords(
      this.getProgressRecords().filter(
        (pr) => !(pr.learnerId === lkb.learnerId && pr.knowledgeBaseId === lkb.knowledgeBaseId)
      )
    );
  },

  // ── Progress Records ─────────────────────────────────────────────────────

  getProgressRecords(): ProgressRecord[] {
    return readItem<ProgressRecord[]>(KEYS.progressRecords, []);
  },

  saveProgressRecords(records: ProgressRecord[]): void {
    writeItem(KEYS.progressRecords, records);
  },

  getProgressRecord(
    learnerId: string,
    kbId: string,
    nodeId: string
  ): ProgressRecord | undefined {
    return this.getProgressRecords().find(
      (pr) =>
        pr.learnerId === learnerId &&
        pr.knowledgeBaseId === kbId &&
        pr.knowledgeNodeId === nodeId
    );
  },

  getProgressByKB(kbId: string): ProgressRecord[] {
    return this.getProgressRecords().filter((pr) => pr.knowledgeBaseId === kbId);
  },

  getProgressByLearnerAndKB(learnerId: string, kbId: string): ProgressRecord[] {
    return this.getProgressRecords().filter(
      (pr) => pr.learnerId === learnerId && pr.knowledgeBaseId === kbId
    );
  },

  upsertProgressRecord(record: ProgressRecord): void {
    const all = this.getProgressRecords();
    const idx = all.findIndex((x) => x.id === record.id);
    if (idx >= 0) all[idx] = record;
    else all.push(record);
    this.saveProgressRecords(all);
  },

  deleteProgressRecord(id: string): void {
    this.saveProgressRecords(this.getProgressRecords().filter((x) => x.id !== id));
  },

  // ── Settings ─────────────────────────────────────────────────────────────

  getSettings(): AppSettings {
    return readItem<AppSettings>(KEYS.settings, defaultSettings);
  },

  saveSettings(settings: AppSettings): void {
    writeItem(KEYS.settings, settings);
  },

  // ── Full Data ─────────────────────────────────────────────────────────────

  getAllData(): AppData {
    return {
      knowledgeBases: this.getKnowledgeBases(),
      knowledgeNodes: this.getKnowledgeNodes(),
      learners: this.getLearners(),
      learnerKnowledgeBases: this.getLearnerKnowledgeBases(),
      progressRecords: this.getProgressRecords(),
      settings: this.getSettings(),
    };
  },

  replaceAllData(data: AppData): void {
    this.saveKnowledgeBases(data.knowledgeBases);
    this.saveKnowledgeNodes(data.knowledgeNodes);
    this.saveLearners(data.learners);
    this.saveLearnerKnowledgeBases(data.learnerKnowledgeBases);
    this.saveProgressRecords(data.progressRecords);
    this.saveSettings(data.settings);
  },

  clearAllData(): void {
    Object.values(KEYS).forEach((key) => localStorage.removeItem(key));
  },
};

// ─── ID Generator ─────────────────────────────────────────────────────────────

export function generateId(prefix = 'id'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function nowISO(): string {
  return new Date().toISOString();
}
