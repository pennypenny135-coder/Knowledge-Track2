import type {
  ExportBundle,
  KnowledgeBaseExport,
  ImportResult,
} from './types';
import { SCHEMA_VERSION } from './types';

// ─── Schema Validators ────────────────────────────────────────────────────────

function isString(v: unknown): v is string {
  return typeof v === 'string';
}
function isNumber(v: unknown): v is number {
  return typeof v === 'number';
}
function isArray(v: unknown): v is unknown[] {
  return Array.isArray(v);
}
function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function validateKnowledgeBase(kb: unknown): string[] {
  const errors: string[] = [];
  if (!isObject(kb)) return ['knowledgeBase must be an object'];
  if (!isString(kb.id)) errors.push('knowledgeBase.id must be a string');
  if (!isString(kb.name)) errors.push('knowledgeBase.name must be a string');
  if (!isString(kb.description)) errors.push('knowledgeBase.description must be a string');
  if (!isString(kb.category)) errors.push('knowledgeBase.category must be a string');
  if (!isString(kb.author)) errors.push('knowledgeBase.author must be a string');
  if (!isString(kb.version)) errors.push('knowledgeBase.version must be a string');
  return errors;
}

function validateKnowledgeNode(node: unknown): string[] {
  const errors: string[] = [];
  if (!isObject(node)) return ['knowledgeNode must be an object'];
  if (!isString(node.id)) errors.push('knowledgeNode.id must be a string');
  if (!isString(node.knowledgeBaseId)) errors.push('knowledgeNode.knowledgeBaseId must be a string');
  if (!isString(node.title)) errors.push('knowledgeNode.title must be a string');
  if (!isNumber(node.level)) errors.push('knowledgeNode.level must be a number');
  if (isNumber(node.level) && (node.level < 0 || node.level > 4)) {
    errors.push('knowledgeNode.level must be between 0 and 4');
  }
  if (!isString(node.nodeType)) errors.push('knowledgeNode.nodeType must be a string');
  return errors;
}

function validateLearner(learner: unknown): string[] {
  const errors: string[] = [];
  if (!isObject(learner)) return ['learner must be an object'];
  if (!isString(learner.id)) errors.push('learner.id must be a string');
  if (!isString(learner.name)) errors.push('learner.name must be a string');
  return errors;
}

function validateLearnerKnowledgeBase(lkb: unknown): string[] {
  const errors: string[] = [];
  if (!isObject(lkb)) return ['learnerKnowledgeBase must be an object'];
  if (!isString(lkb.id)) errors.push('learnerKnowledgeBase.id must be a string');
  if (!isString(lkb.learnerId)) errors.push('learnerKnowledgeBase.learnerId must be a string');
  if (!isString(lkb.knowledgeBaseId))
    errors.push('learnerKnowledgeBase.knowledgeBaseId must be a string');
  return errors;
}

function validateProgressRecord(pr: unknown): string[] {
  const errors: string[] = [];
  if (!isObject(pr)) return ['progressRecord must be an object'];
  if (!isString(pr.id)) errors.push('progressRecord.id must be a string');
  if (!isString(pr.learnerId)) errors.push('progressRecord.learnerId must be a string');
  if (!isString(pr.knowledgeBaseId))
    errors.push('progressRecord.knowledgeBaseId must be a string');
  if (!isString(pr.knowledgeNodeId))
    errors.push('progressRecord.knowledgeNodeId must be a string');
  if (!isNumber(pr.score)) errors.push('progressRecord.score must be a number');
  if (isNumber(pr.score) && (pr.score < 0 || pr.score > 5)) {
    errors.push('progressRecord.score must be between 0 and 5');
  }
  return errors;
}

// ─── Exported validators ──────────────────────────────────────────────────────

export const validationService = {
  validateExportBundle(data: unknown): ImportResult {
    const errors: string[] = [];
    if (!isObject(data)) {
      return { success: false, message: 'Invalid JSON: must be an object', errors: ['Root must be an object'] };
    }

    if (!isString(data.schemaVersion)) errors.push('schemaVersion must be a string');
    if (!isArray(data.knowledgeBases)) errors.push('knowledgeBases must be an array');
    if (!isArray(data.knowledgeNodes)) errors.push('knowledgeNodes must be an array');
    if (!isArray(data.learners)) errors.push('learners must be an array');
    if (!isArray(data.learnerKnowledgeBases)) errors.push('learnerKnowledgeBases must be an array');
    if (!isArray(data.progressRecords)) errors.push('progressRecords must be an array');

    if (errors.length > 0) {
      return { success: false, message: 'Validation failed', errors };
    }

    const bundle = data as unknown as ExportBundle;

    bundle.knowledgeBases.forEach((kb, i) => {
      validateKnowledgeBase(kb).forEach((e) => errors.push(`knowledgeBases[${i}]: ${e}`));
    });
    bundle.knowledgeNodes.forEach((n, i) => {
      validateKnowledgeNode(n).forEach((e) => errors.push(`knowledgeNodes[${i}]: ${e}`));
    });
    bundle.learners.forEach((l, i) => {
      validateLearner(l).forEach((e) => errors.push(`learners[${i}]: ${e}`));
    });
    bundle.learnerKnowledgeBases.forEach((lkb, i) => {
      validateLearnerKnowledgeBase(lkb).forEach((e) =>
        errors.push(`learnerKnowledgeBases[${i}]: ${e}`)
      );
    });
    bundle.progressRecords.forEach((pr, i) => {
      validateProgressRecord(pr).forEach((e) => errors.push(`progressRecords[${i}]: ${e}`));
    });

    if (errors.length > 0) {
      return { success: false, message: `Validation failed with ${errors.length} error(s)`, errors };
    }

    return {
      success: true,
      message: 'Validation successful',
      imported: {
        knowledgeBases: bundle.knowledgeBases.length,
        nodes: bundle.knowledgeNodes.length,
        learners: bundle.learners.length,
        relations: bundle.learnerKnowledgeBases.length,
        progressRecords: bundle.progressRecords.length,
      },
    };
  },

  validateKnowledgeBaseExport(data: unknown): ImportResult {
    const errors: string[] = [];
    if (!isObject(data)) {
      return {
        success: false,
        message: 'Invalid JSON: must be an object',
        errors: ['Root must be an object'],
      };
    }

    if (!isString(data.schemaVersion)) errors.push('schemaVersion must be a string');
    if (!isString(data.exportType)) errors.push('exportType must be a string');
    if (!isObject(data.knowledgeBase)) errors.push('knowledgeBase must be an object');
    if (!isArray(data.knowledgeNodes)) errors.push('knowledgeNodes must be an array');
    if (!isArray(data.learners)) errors.push('learners must be an array');
    if (!isArray(data.learnerKnowledgeBases)) errors.push('learnerKnowledgeBases must be an array');
    if (!isArray(data.progressRecords)) errors.push('progressRecords must be an array');

    if (errors.length > 0) {
      return { success: false, message: 'Validation failed', errors };
    }

    const kbExport = data as unknown as KnowledgeBaseExport;

    validateKnowledgeBase(kbExport.knowledgeBase).forEach((e) =>
      errors.push(`knowledgeBase: ${e}`)
    );
    kbExport.knowledgeNodes.forEach((n, i) => {
      validateKnowledgeNode(n).forEach((e) => errors.push(`knowledgeNodes[${i}]: ${e}`));
    });
    kbExport.learners.forEach((l, i) => {
      validateLearner(l).forEach((e) => errors.push(`learners[${i}]: ${e}`));
    });
    kbExport.learnerKnowledgeBases.forEach((lkb, i) => {
      validateLearnerKnowledgeBase(lkb).forEach((e) =>
        errors.push(`learnerKnowledgeBases[${i}]: ${e}`)
      );
    });
    kbExport.progressRecords.forEach((pr, i) => {
      validateProgressRecord(pr).forEach((e) => errors.push(`progressRecords[${i}]: ${e}`));
    });

    if (errors.length > 0) {
      return {
        success: false,
        message: `Validation failed with ${errors.length} error(s)`,
        errors,
      };
    }

    return {
      success: true,
      message: 'Validation successful',
      imported: {
        knowledgeBases: 1,
        nodes: kbExport.knowledgeNodes.length,
        learners: kbExport.learners.length,
        relations: kbExport.learnerKnowledgeBases.length,
        progressRecords: kbExport.progressRecords.length,
      },
    };
  },

  isCompatibleSchema(schemaVersion: string): boolean {
    // Accept same major version
    const [importMajor] = schemaVersion.split('.');
    const [currentMajor] = SCHEMA_VERSION.split('.');
    return importMajor === currentMajor;
  },
};
