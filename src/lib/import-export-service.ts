import * as XLSX from 'xlsx';
import { KnowledgeBase } from './types';
import { loadState, saveState } from './storage-service';

// ============================================================================
// JSON Export/Import (existing functionality)
// ============================================================================

export function exportAllDataToJson(
  knowledgeBases: KnowledgeBase[],
  learners: any[],
  progressEntries: any[],
  trees: any[]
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

interface ExcelItem {
  id: string;
  name: string;
  description: string;
  category: string;
  tags: string;
  url: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Export all knowledge bases to Excel - each KB gets its own sheet
 * Items are loaded from localStorage
 */
export function exportToExcel(knowledgeBases: KnowledgeBase[]): void {
  if (knowledgeBases.length === 0) {
    throw new Error('No knowledge bases to export');
  }

  const wb = XLSX.utils.book_new();

  knowledgeBases.forEach((kb) => {
    // Load items for this KB from storage
    const state = loadState();
    const kbItems = state.items.filter((item: any) => item.knowledgeBaseId === kb.id);

    // Convert items to Excel format
    const rows: ExcelItem[] = kbItems.map((item: any) => ({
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
    const ws_data: any[][] = [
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

  // Load items for this KB from storage
  const state = loadState();
  const kbItems = state.items.filter((item: any) => item.knowledgeBaseId === knowledgeBase.id);

  // Convert items to Excel format
  const rows: ExcelItem[] = kbItems.map((item: any) => ({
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
  const ws_data: any[][] = [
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
 * Import knowledge bases and items from Excel file
 * Each sheet becomes a knowledge base with its items
 */
export async function importFromExcel(file: File): Promise<{
  knowledgeBases: KnowledgeBase[];
  items: any[];
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target?.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: 'array' });

        const knowledgeBases: KnowledgeBase[] = [];
        const allItems: any[] = [];

        wb.SheetNames.forEach((sheetName) => {
          const worksheet = wb.Sheets[sheetName];
          const jsonData: any[] = XLSX.utils.sheet_to_json(worksheet);

          if (jsonData.length === 0) return; // Skip empty sheets

          // Create knowledge base from sheet name
          const kbId = `kb-${sheetName.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${Date.now()}`;
          const kb: KnowledgeBase = {
            id: kbId,
            name: sheetName,
            description: `Imported from Excel - ${new Date().toLocaleDateString()}`,
            color: '#3b82f6',
            category: 'General',
            author: 'Imported',
            version: '1.0',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };

          knowledgeBases.push(kb);

          // Convert sheet data to items
          jsonData.forEach((row, index) => {
            const item = {
              id: row.id || `imported-${kbId}-${index}`,
              knowledgeBaseId: kbId,
              name: row.name || `Item ${index + 1}`,
              description: row.description || '',
              category: row.category || '',
              tags: row.tags ? row.tags.split(',').map((t: string) => t.trim()) : [],
              url: row.url || '',
              notes: row.notes || '',
              createdAt: row.createdAt || new Date().toISOString(),
              updatedAt: row.updatedAt || new Date().toISOString(),
            };
            allItems.push(item);
          });
        });

        resolve({ knowledgeBases, items: allItems });
      } catch (error) {
        reject(new Error(`Failed to parse Excel file: ${(error as Error).message}`));
      }
    };

    reader.onerror = () => reject(new Error('Failed to read Excel file'));
    reader.readAsArrayBuffer(file);
  });
}

/**
 * Merge imported knowledge bases and items with existing ones
 */
export function mergeImportedData(
  existingKBs: KnowledgeBase[],
  importedKBs: KnowledgeBase[],
  importedItems: any[]
): { knowledgeBases: KnowledgeBase[]; items: any[] } {
  // For simplicity, we'll add all imported KBs (you can customize merge logic)
  const mergedKBs = [...existingKBs, ...importedKBs];
  
  // Load existing items and add imported ones
  const state = loadState();
  const mergedItems = [...state.items, ...importedItems];
  
  // Save merged data
  saveState({ knowledgeBases: mergedKBs, items: mergedItems });
  
  return { knowledgeBases: mergedKBs, items: mergedItems };
}
