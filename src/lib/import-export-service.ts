import type {
  ExportBundle,
  KnowledgeBaseExport,
  ImportResult,
  AppData,
  KnowledgeBase,
  KnowledgeNode,
  LearnerKnowledgeBase,
  ProgressRecord,
} from './types';
import { SCHEMA_VERSION, APP_NAME } from './types';
import { storageService, generateId, nowISO } from './storage-service';
import { validationService } from './validation-service';

// ─── Download Helper ──────────────────────────────────────────────────────────

function downloadJson(data: unknown, filename: string): void {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function safeName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

// ─── Export Service ───────────────────────────────────────────────────────────

export const importExportService = {
  exportAllData(): void {
    const data = storageService.getAllData();
    const bundle: ExportBundle = {
      schemaVersion: SCHEMA_VERSION,
      exportedAt: nowISO(),
      metadata: {
        appName: APP_NAME,
        exportType: 'all',
        totalKnowledgeBases: data.knowledgeBases.length,
        totalNodes: data.knowledgeNodes.length,
        totalLearners: data.learners.length,
        totalProgressRecords: data.progressRecords.length,
      },
      knowledgeBases: data.knowledgeBases,
      knowledgeNodes: data.knowledgeNodes,
      learners: data.learners,
      learnerKnowledgeBases: data.learnerKnowledgeBases,
      progressRecords: data.progressRecords,
      settings: data.settings,
    };
    downloadJson(bundle, 'knowledge-track-all-data.json');
  },

  exportKnowledgeBase(kbId: string): void {
    const kb = storageService.getKnowledgeBase(kbId);
    if (!kb) throw new Error(`Knowledge base ${kbId} not found`);

    const nodes = storageService.getNodesByKnowledgeBase(kbId);
    const lkbs = storageService.getLearnerKnowledgeBasesByKB(kbId);
    const learnerIds = [...new Set(lkbs.map((x) => x.learnerId))];
    const learners = storageService.getLearners().filter((l) => learnerIds.includes(l.id));
    const progressRecords = storageService.getProgressByKB(kbId);

    const kbExport: KnowledgeBaseExport = {
      schemaVersion: SCHEMA_VERSION,
      exportedAt: nowISO(),
      exportType: 'knowledge-base',
      metadata: {
        appName: APP_NAME,
        knowledgeBaseName: kb.name,
        totalNodes: nodes.length,
        totalLearners: learners.length,
        totalProgressRecords: progressRecords.length,
      },
      knowledgeBase: kb,
      knowledgeNodes: nodes,
      learners,
      learnerKnowledgeBases: lkbs,
      progressRecords,
    };

    downloadJson(kbExport, `knowledge-base-${safeName(kb.name)}.json`);
  },

  // ── Import All Data ──────────────────────────────────────────────────────

  async importAllData(
    file: File,
    mode: 'replace' | 'merge'
  ): Promise<ImportResult> {
    let parsed: unknown;
    try {
      const text = await file.text();
      parsed = JSON.parse(text);
    } catch {
      return { success: false, message: 'Invalid JSON file. Please check the file format.', errors: ['JSON parse error'] };
    }

    const validation = validationService.validateExportBundle(parsed);
    if (!validation.success) return validation;

    const bundle = parsed as ExportBundle;

    if (!validationService.isCompatibleSchema(bundle.schemaVersion)) {
      return {
        success: false,
        message: `Schema version mismatch. Expected ${SCHEMA_VERSION}, got ${bundle.schemaVersion}`,
        errors: [`Incompatible schema version: ${bundle.schemaVersion}`],
      };
    }

    if (mode === 'replace') {
      storageService.replaceAllData({
        knowledgeBases: bundle.knowledgeBases,
        knowledgeNodes: bundle.knowledgeNodes,
        learners: bundle.learners,
        learnerKnowledgeBases: bundle.learnerKnowledgeBases,
        progressRecords: bundle.progressRecords,
        settings: bundle.settings ?? storageService.getSettings(),
      });
    } else {
      // Merge: avoid duplicate IDs
      mergeData({
        knowledgeBases: bundle.knowledgeBases,
        knowledgeNodes: bundle.knowledgeNodes,
        learners: bundle.learners,
        learnerKnowledgeBases: bundle.learnerKnowledgeBases,
        progressRecords: bundle.progressRecords,
        settings: storageService.getSettings(),
      });
    }

    return {
      success: true,
      message: `Successfully ${mode === 'replace' ? 'replaced' : 'merged'} data`,
      imported: validation.imported,
    };
  },

  // ── Import Knowledge Base ────────────────────────────────────────────────

  async importKnowledgeBase(file: File, forceNewId = false): Promise<ImportResult> {
    let parsed: unknown;
    try {
      const text = await file.text();
      parsed = JSON.parse(text);
    } catch {
      return { success: false, message: 'Invalid JSON file. Please check the file format.', errors: ['JSON parse error'] };
    }

    // Support both full bundle and KB export formats
    let kbExport: KnowledgeBaseExport | null = null;

    if (typeof parsed === 'object' && parsed !== null) {
      const p = parsed as Record<string, unknown>;
      if (p.exportType === 'knowledge-base' && p.knowledgeBase) {
        const validation = validationService.validateKnowledgeBaseExport(parsed);
        if (!validation.success) return validation;
        kbExport = parsed as KnowledgeBaseExport;
      } else if (Array.isArray(p.knowledgeBases)) {
        // It's a full bundle; take first KB
        const validation = validationService.validateExportBundle(parsed);
        if (!validation.success) return validation;
        const bundle = parsed as ExportBundle;
        if (bundle.knowledgeBases.length === 0) {
          return { success: false, message: 'No knowledge bases found in the export file', errors: [] };
        }
        const kb = bundle.knowledgeBases[0];
        kbExport = {
          schemaVersion: bundle.schemaVersion,
          exportedAt: bundle.exportedAt,
          exportType: 'knowledge-base',
          metadata: {
            appName: APP_NAME,
            knowledgeBaseName: kb.name,
            totalNodes: bundle.knowledgeNodes.filter((n) => n.knowledgeBaseId === kb.id).length,
            totalLearners: bundle.learnerKnowledgeBases.filter((x) => x.knowledgeBaseId === kb.id).length,
            totalProgressRecords: bundle.progressRecords.filter((p) => p.knowledgeBaseId === kb.id).length,
          },
          knowledgeBase: kb,
          knowledgeNodes: bundle.knowledgeNodes.filter((n) => n.knowledgeBaseId === kb.id),
          learners: bundle.learners,
          learnerKnowledgeBases: bundle.learnerKnowledgeBases.filter((x) => x.knowledgeBaseId === kb.id),
          progressRecords: bundle.progressRecords.filter((p) => p.knowledgeBaseId === kb.id),
        };
      }
    }

    if (!kbExport) {
      return { success: false, message: 'Unrecognized file format', errors: ['Could not determine file type'] };
    }

    const existing = storageService.getKnowledgeBase(kbExport.knowledgeBase.id);
    let newKbId = kbExport.knowledgeBase.id;

    if (existing && forceNewId) {
      newKbId = generateId('kb');
    }

    const idMap: Record<string, string> = {};
    if (newKbId !== kbExport.knowledgeBase.id) {
      idMap[kbExport.knowledgeBase.id] = newKbId;
    }

    // Remap node IDs if needed
    const remappedNodes: KnowledgeNode[] = kbExport.knowledgeNodes.map((n) => ({
      ...n,
      id: idMap[n.id] ?? n.id,
      knowledgeBaseId: newKbId,
      parentId: n.parentId ? (idMap[n.parentId] ?? n.parentId) : null,
    }));

    // Remap LKB IDs
    const remappedLKBs: LearnerKnowledgeBase[] = kbExport.learnerKnowledgeBases.map((lkb) => ({
      ...lkb,
      knowledgeBaseId: newKbId,
    }));

    // Remap progress records
    const remappedProgress: ProgressRecord[] = kbExport.progressRecords.map((pr) => ({
      ...pr,
      knowledgeBaseId: newKbId,
      knowledgeNodeId: idMap[pr.knowledgeNodeId] ?? pr.knowledgeNodeId,
    }));

    // Merge in without duplicating
    const kbToSave: KnowledgeBase = { ...kbExport.knowledgeBase, id: newKbId };
    storageService.upsertKnowledgeBase(kbToSave);

    const existingNodes = storageService.getKnowledgeNodes();
    const existingNodeIds = new Set(existingNodes.map((n) => n.id));
    const newNodes = remappedNodes.filter((n) => !existingNodeIds.has(n.id));
    storageService.saveKnowledgeNodes([...existingNodes, ...newNodes]);

    const existingLearners = storageService.getLearners();
    const existingLearnerIds = new Set(existingLearners.map((l) => l.id));
    const newLearners = kbExport.learners.filter((l) => !existingLearnerIds.has(l.id));
    storageService.saveLearners([...existingLearners, ...newLearners]);

    const existingLKBs = storageService.getLearnerKnowledgeBases();
    const existingLKBIds = new Set(existingLKBs.map((x) => x.id));
    const newLKBs = remappedLKBs.filter((x) => !existingLKBIds.has(x.id));
    storageService.saveLearnerKnowledgeBases([...existingLKBs, ...newLKBs]);

    const existingProgress = storageService.getProgressRecords();
    const existingProgressIds = new Set(existingProgress.map((p) => p.id));
    const newProgress = remappedProgress.filter((p) => !existingProgressIds.has(p.id));
    storageService.saveProgressRecords([...existingProgress, ...newProgress]);

    return {
      success: true,
      message: `Successfully imported knowledge base: ${kbToSave.name}`,
      imported: {
        knowledgeBases: 1,
        nodes: newNodes.length,
        learners: newLearners.length,
        relations: newLKBs.length,
        progressRecords: newProgress.length,
      },
    };
  },
};

// ─── Merge Helper ─────────────────────────────────────────────────────────────

function mergeData(incoming: AppData): void {
  const existing = storageService.getAllData();

  const mergeById = <T extends { id: string }>(existing: T[], incoming: T[]): T[] => {
    const map = new Map<string, T>(existing.map((x) => [x.id, x]));
    incoming.forEach((x) => {
      if (!map.has(x.id)) map.set(x.id, x);
    });
    return [...map.values()];
  };

  storageService.replaceAllData({
    knowledgeBases: mergeById(existing.knowledgeBases, incoming.knowledgeBases),
    knowledgeNodes: mergeById(existing.knowledgeNodes, incoming.knowledgeNodes),
    learners: mergeById(existing.learners, incoming.learners),
    learnerKnowledgeBases: mergeById(existing.learnerKnowledgeBases, incoming.learnerKnowledgeBases),
    progressRecords: mergeById(existing.progressRecords, incoming.progressRecords),
    settings: existing.settings,
  });
}
