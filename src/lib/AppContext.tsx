import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import type {
  AppData,
  KnowledgeBase,
  KnowledgeNode,
  Learner,
  LearnerKnowledgeBase,
  ProgressRecord,
  AppSettings,
} from './types';
import { storageService, generateId, nowISO } from './storage-service';
import { MAX_BRANCH_LEVEL } from './types';

// ─── Context Type ─────────────────────────────────────────────────────────────

interface AppContextType extends AppData {
  // Selected KB
  selectedKbId: string | null;
  setSelectedKbId: (id: string | null) => void;

  // CRUD: Knowledge Bases
  createKnowledgeBase: (data: Omit<KnowledgeBase, 'id' | 'createdAt' | 'updatedAt'>) => KnowledgeBase;
  updateKnowledgeBase: (id: string, data: Partial<KnowledgeBase>) => void;
  deleteKnowledgeBase: (id: string) => void;
  duplicateKnowledgeBase: (id: string) => KnowledgeBase;

  // CRUD: Knowledge Nodes
  createKnowledgeNode: (
    kbId: string,
    parentId: string | null,
    data: Partial<KnowledgeNode>
  ) => KnowledgeNode | { error: string };
  updateKnowledgeNode: (id: string, data: Partial<KnowledgeNode>) => void;
  deleteKnowledgeNode: (id: string) => void;
  reorderKnowledgeNode: (id: string, newOrder: number) => void;

  // CRUD: Learners
  createLearner: (data: Omit<Learner, 'id' | 'createdAt' | 'updatedAt'>) => Learner;
  updateLearner: (id: string, data: Partial<Learner>) => void;
  deleteLearner: (id: string) => void;

  // Learner ↔ KB
  addLearnerToKB: (learnerId: string, kbId: string, data?: Partial<LearnerKnowledgeBase>) => void;
  removeLearnerFromKB: (learnerId: string, kbId: string) => void;
  updateLearnerKBRelation: (id: string, data: Partial<LearnerKnowledgeBase>) => void;

  // Progress
  upsertProgress: (
    learnerId: string,
    kbId: string,
    nodeId: string,
    data: Partial<ProgressRecord>
  ) => void;
  deleteProgress: (id: string) => void;

  // Settings
  updateSettings: (data: Partial<AppSettings>) => void;

  // Reload
  reloadAll: () => void;
}

// ─── Context ──────────────────────────────────────────────────────────────────

const AppContext = createContext<AppContextType | null>(null);

// ─── Provider ─────────────────────────────────────────────────────────────────

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(() => storageService.getAllData());
  const [selectedKbId, setSelectedKbId] = useState<string | null>(null);

  const reload = useCallback(() => {
    setData(storageService.getAllData());
  }, []);

  // Sync theme
  useEffect(() => {
    const { theme } = data.settings;
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else if (theme === 'light') {
      root.classList.remove('dark');
    } else {
      // system
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      if (mq.matches) root.classList.add('dark');
      else root.classList.remove('dark');
    }
  }, [data.settings]);

  // ── Knowledge Bases ──────────────────────────────────────────────────────

  const createKnowledgeBase = useCallback(
    (d: Omit<KnowledgeBase, 'id' | 'createdAt' | 'updatedAt'>): KnowledgeBase => {
      const kb: KnowledgeBase = {
        ...d,
        id: generateId('kb'),
        createdAt: nowISO(),
        updatedAt: nowISO(),
      };
      storageService.upsertKnowledgeBase(kb);

      // Create root node
      const root: KnowledgeNode = {
        id: generateId('kn'),
        knowledgeBaseId: kb.id,
        parentId: null,
        title: kb.name,
        description: '',
        level: 0,
        nodeType: 'root',
        order: 0,
        tags: [],
        examples: [],
        resources: [],
        createdAt: nowISO(),
        updatedAt: nowISO(),
      };
      storageService.upsertKnowledgeNode(root);
      reload();
      return kb;
    },
    [reload]
  );

  const updateKnowledgeBase = useCallback(
    (id: string, d: Partial<KnowledgeBase>) => {
      const kb = storageService.getKnowledgeBase(id);
      if (!kb) return;
      storageService.upsertKnowledgeBase({ ...kb, ...d, updatedAt: nowISO() });
      reload();
    },
    [reload]
  );

  const deleteKnowledgeBase = useCallback(
    (id: string) => {
      storageService.deleteKnowledgeBase(id);
      if (selectedKbId === id) setSelectedKbId(null);
      reload();
    },
    [reload, selectedKbId]
  );

  const duplicateKnowledgeBase = useCallback(
    (id: string): KnowledgeBase => {
      const original = storageService.getKnowledgeBase(id);
      if (!original) throw new Error('Not found');

      const newKbId = generateId('kb');
      const newKb: KnowledgeBase = {
        ...original,
        id: newKbId,
        name: `${original.name} (Copy)`,
        createdAt: nowISO(),
        updatedAt: nowISO(),
      };
      storageService.upsertKnowledgeBase(newKb);

      // Duplicate nodes with new IDs
      const originalNodes = storageService.getNodesByKnowledgeBase(id);
      const idMap = new Map<string, string>();
      originalNodes.forEach((n) => idMap.set(n.id, generateId('kn')));

      originalNodes.forEach((n) => {
        const newNode: KnowledgeNode = {
          ...n,
          id: idMap.get(n.id)!,
          knowledgeBaseId: newKbId,
          parentId: n.parentId ? (idMap.get(n.parentId) ?? null) : null,
          createdAt: nowISO(),
          updatedAt: nowISO(),
        };
        storageService.upsertKnowledgeNode(newNode);
      });

      reload();
      return newKb;
    },
    [reload]
  );

  // ── Knowledge Nodes ──────────────────────────────────────────────────────

  const createKnowledgeNode = useCallback(
    (
      kbId: string,
      parentId: string | null,
      d: Partial<KnowledgeNode>
    ): KnowledgeNode | { error: string } => {
      const allNodes = storageService.getNodesByKnowledgeBase(kbId);

      // Determine parent level
      let parentLevel = -1;
      if (parentId) {
        const parent = allNodes.find((n) => n.id === parentId);
        if (!parent) return { error: 'Parent node not found' };
        parentLevel = parent.level;
      }

      const newLevel = parentLevel + 1;

      if (newLevel > MAX_BRANCH_LEVEL) {
        return {
          error: `Cannot add node at level ${newLevel}. Maximum branch level is ${MAX_BRANCH_LEVEL}. This knowledge base only supports up to 4 levels of branches.`,
        };
      }

      // Calculate order among siblings
      const siblings = allNodes.filter((n) => n.parentId === parentId);
      const order =
        siblings.length > 0 ? Math.max(...siblings.map((s) => s.order)) + 1 : 1;

      const node: KnowledgeNode = {
        id: generateId('kn'),
        knowledgeBaseId: kbId,
        parentId,
        title: d.title ?? 'New Node',
        description: d.description ?? '',
        level: newLevel,
        nodeType: d.nodeType ?? (newLevel === 1 ? 'chapter' : 'topic'),
        order: d.order ?? order,
        tags: d.tags ?? [],
        examples: d.examples ?? [],
        resources: d.resources ?? [],
        createdAt: nowISO(),
        updatedAt: nowISO(),
      };

      storageService.upsertKnowledgeNode(node);
      reload();
      return node;
    },
    [reload]
  );

  const updateKnowledgeNode = useCallback(
    (id: string, d: Partial<KnowledgeNode>) => {
      const allNodes = storageService.getKnowledgeNodes();
      const node = allNodes.find((n) => n.id === id);
      if (!node) return;
      storageService.upsertKnowledgeNode({ ...node, ...d, updatedAt: nowISO() });
      reload();
    },
    [reload]
  );

  const deleteKnowledgeNode = useCallback(
    (id: string) => {
      storageService.deleteKnowledgeNode(id);
      reload();
    },
    [reload]
  );

  const reorderKnowledgeNode = useCallback(
    (id: string, newOrder: number) => {
      updateKnowledgeNode(id, { order: newOrder });
    },
    [updateKnowledgeNode]
  );

  // ── Learners ─────────────────────────────────────────────────────────────

  const createLearner = useCallback(
    (d: Omit<Learner, 'id' | 'createdAt' | 'updatedAt'>): Learner => {
      const learner: Learner = {
        ...d,
        id: generateId('learner'),
        createdAt: nowISO(),
        updatedAt: nowISO(),
      };
      storageService.upsertLearner(learner);
      reload();
      return learner;
    },
    [reload]
  );

  const updateLearner = useCallback(
    (id: string, d: Partial<Learner>) => {
      const learner = storageService.getLearner(id);
      if (!learner) return;
      storageService.upsertLearner({ ...learner, ...d, updatedAt: nowISO() });
      reload();
    },
    [reload]
  );

  const deleteLearner = useCallback(
    (id: string) => {
      storageService.deleteLearner(id);
      reload();
    },
    [reload]
  );

  // ── Learner ↔ KB ──────────────────────────────────────────────────────────

  const addLearnerToKB = useCallback(
    (learnerId: string, kbId: string, d?: Partial<LearnerKnowledgeBase>) => {
      const existing = storageService.getLearnerKnowledgeBase(learnerId, kbId);
      if (existing) return;
      const lkb: LearnerKnowledgeBase = {
        id: generateId('lkb'),
        learnerId,
        knowledgeBaseId: kbId,
        group: d?.group ?? '',
        joinedAt: d?.joinedAt ?? nowISO(),
        status: d?.status ?? 'active',
        notes: d?.notes ?? '',
      };
      storageService.upsertLearnerKnowledgeBase(lkb);
      reload();
    },
    [reload]
  );

  const removeLearnerFromKB = useCallback(
    (learnerId: string, kbId: string) => {
      const lkb = storageService.getLearnerKnowledgeBase(learnerId, kbId);
      if (!lkb) return;
      storageService.deleteLearnerKnowledgeBase(lkb.id);
      reload();
    },
    [reload]
  );

  const updateLearnerKBRelation = useCallback(
    (id: string, d: Partial<LearnerKnowledgeBase>) => {
      const lkbs = storageService.getLearnerKnowledgeBases();
      const lkb = lkbs.find((x) => x.id === id);
      if (!lkb) return;
      storageService.upsertLearnerKnowledgeBase({ ...lkb, ...d });
      reload();
    },
    [reload]
  );

  // ── Progress ──────────────────────────────────────────────────────────────

  const upsertProgress = useCallback(
    (learnerId: string, kbId: string, nodeId: string, d: Partial<ProgressRecord>) => {
      const existing = storageService.getProgressRecord(learnerId, kbId, nodeId);
      const now = nowISO();
      const record: ProgressRecord = existing
        ? { ...existing, ...d, updatedAt: now }
        : {
            id: generateId('pr'),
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
            createdAt: now,
            updatedAt: now,
            ...d,
          };
      storageService.upsertProgressRecord(record);
      reload();
    },
    [reload]
  );

  const deleteProgress = useCallback(
    (id: string) => {
      storageService.deleteProgressRecord(id);
      reload();
    },
    [reload]
  );

  // ── Settings ──────────────────────────────────────────────────────────────

  const updateSettings = useCallback(
    (d: Partial<AppSettings>) => {
      const settings = storageService.getSettings();
      storageService.saveSettings({ ...settings, ...d });
      reload();
    },
    [reload]
  );

  return (
    <AppContext.Provider
      value={{
        ...data,
        selectedKbId,
        setSelectedKbId,
        createKnowledgeBase,
        updateKnowledgeBase,
        deleteKnowledgeBase,
        duplicateKnowledgeBase,
        createKnowledgeNode,
        updateKnowledgeNode,
        deleteKnowledgeNode,
        reorderKnowledgeNode,
        createLearner,
        updateLearner,
        deleteLearner,
        addLearnerToKB,
        removeLearnerFromKB,
        updateLearnerKBRelation,
        upsertProgress,
        deleteProgress,
        updateSettings,
        reloadAll: reload,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextType {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
