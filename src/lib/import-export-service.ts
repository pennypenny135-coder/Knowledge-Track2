import * as XLSX from 'xlsx';
import {
  KnowledgeBase,
  KnowledgeItem,
  Learner,
  ProgressEntry,
  LearningTree,
  TreeNode,
} from './types';

// ============================================================================
// JSON Export/Import (existing functionality)
// ============================================================================

export function exportAllDataToJson(
  knowledgeBases: KnowledgeBase[],
  learners: Learner[],
  progressEntries: ProgressEntry[],
  trees: LearningTree[]
): string {
  const data = {
    knowledgeBases,
    learners,
    progressEntries,
    trees,
    exportedAt: new Date().toISOString(),
  };
  return JSON.stringify(data, null, 2);
}

export function downloadJsonFile(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function importFromJsonFile(file: File): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        resolve(data);
      } catch (error) {
        reject(new Error('Invalid JSON file'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsText(file);
  });
}

// ============================================================================
// Excel Export/Import (new functionality)
// ============================================================================

/**
 * Export all knowledge bases to Excel - each KB gets its own sheet
 */
export function exportToExcel(knowledgeBases: KnowledgeBase[]): void {
  const wb = XLSX.utils.book_new();

  knowledgeBases.forEach((kb) => {
    // Prepare data for this knowledge base
    const rows = kb.items.map((item) => ({
      id: item.id,
      name: item.name,
      description: item.description || '',
      category: item.category || '',
      tags: Array.isArray(item.tags) ? item.tags.join(', ') : (item.tags || ''),
      url: item.url || '',
      notes: item.notes || '',
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    }));

    // Add header row
    const ws_data = [
      ['id', 'name', 'description', 'category', 'tags', 'url', 'notes', 'createdAt', 'updatedAt'],
      ...rows.map((row) => [
        row.id,
        row.name,
        row.description,
        row.category,
        row.tags,
        row.url,
        row.notes,
        row.createdAt,
        row.updatedAt,
      ]),
    ];

    const ws = XLSX.utils.aoa_to_sheet(ws_data);

    // Use KB name as sheet name (max 31 chars for Excel)
    const sheetName = kb.name.substring(0, 31);
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
  });

  // Generate filename with timestamp
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
  const filename = `knowledge-bases-${timestamp}.xlsx`;

  // Download the file
  XLSX.writeFile(wb, filename);
}

/**
 * Export a single knowledge base to Excel
 */
export function exportKnowledgeBaseToExcel(knowledgeBase: KnowledgeBase): void {
  const wb = XLSX.utils.book_new();

  // Prepare data
  const rows = knowledgeBase.items.map((item) => ({
    id: item.id,
    name: item.name,
    description: item.description || '',
    category: item.category || '',
    tags: Array.isArray(item.tags) ? item.tags.join(', ') : (item.tags || ''),
    url: item.url || '',
    notes: item.notes || '',
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  }));

  // Add header row
  const ws_data = [
    ['id', 'name', 'description', 'category', 'tags', 'url', 'notes', 'createdAt', 'updatedAt'],
    ...rows.map((row) => [
      row.id,
      row.name,
      row.description,
      row.category,
      row.tags,
      row.url,
      row.notes,
      row.createdAt,
      row.updatedAt,
    ]),
  ];

  const ws = XLSX.utils.aoa_to_sheet(ws_data);
  const sheetName = knowledgeBase.name.substring(0, 31);
  XLSX.utils.book_append_sheet(wb, ws, sheetName);

  // Generate filename with timestamp
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
  const filename = `${knowledgeBase.name.replace(/[^a-z0-9]/gi, '-')}-${timestamp}.xlsx`;

  // Download the file
  XLSX.writeFile(wb, filename);
}

/**
 * Import knowledge bases from Excel file
 * Each sheet becomes a knowledge base
 * Sheet name = KB name, first row = headers, subsequent rows = items
 */
export async function importFromExcel(file: File): Promise<KnowledgeBase[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target?.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: 'array' });

        const knowledgeBases: KnowledgeBase[] = [];

        wb.SheetNames.forEach((sheetName) => {
          const worksheet = wb.Sheets[sheetName];
          const jsonData = XLSX.utils.sheet_to_json<any[]>(worksheet);

          if (jsonData.length === 0) return; // Skip empty sheets

          // Convert sheet data to knowledge items
          const items: KnowledgeItem[] = jsonData.map((row, index) => ({
            id: row.id || `imported-${sheetName}-${index}`,
            name: row.name || `Item ${index + 1}`,
            description: row.description || '',
            category: row.category || '',
            tags: row.tags ? row.tags.split(',').map((t: string) => t.trim()) : [],
            url: row.url || '',
            notes: row.notes || '',
            createdAt: row.createdAt || new Date().toISOString(),
            updatedAt: row.updatedAt || new Date().toISOString(),
          }));

          // Create knowledge base from sheet
          const kb: KnowledgeBase = {
            id: `kb-${sheetName.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
            name: sheetName,
            description: `Imported from Excel - ${new Date().toLocaleDateString()}`,
            color: '#3b82f6',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            items,
          };

          knowledgeBases.push(kb);
        });

        resolve(knowledgeBases);
      } catch (error) {
        reject(new Error(`Failed to parse Excel file: ${(error as Error).message}`));
      }
    };

    reader.onerror = () => reject(new Error('Failed to read Excel file'));
    reader.readAsArrayBuffer(file);
  });
}

/**
 * Merge imported knowledge bases with existing ones
 * - If KB name exists, merge items (skip duplicates by name)
 * - If KB name doesn't exist, add as new KB
 */
export function mergeKnowledgeBases(
  existing: KnowledgeBase[],
  imported: KnowledgeBase[]
): KnowledgeBase[] {
  const result = [...existing];

  imported.forEach((importedKb) => {
    const existingKbIndex = result.findIndex((kb) => kb.name === importedKb.name);

    if (existingKbIndex === -1) {
      // KB doesn't exist, add it
      result.push(importedKb);
    } else {
      // KB exists, merge items (skip duplicates by name)
      const existingKb = result[existingKbIndex];
      const existingItemNames = new Set(existingKb.items.map((item) => item.name));

      const newItems = importedKb.items.filter((item) => !existingItemNames.has(item.name));
      existingKb.items = [...existingKb.items, ...newItems];
      existingKb.updatedAt = new Date().toISOString();

      result[existingKbIndex] = existingKb;
    }
  });

  return result;
}
