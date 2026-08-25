import { useState, useRef } from 'react';
import { useApp } from '../../lib/AppContext';
import { KnowledgeBase } from '../../lib/types';
import {
  exportToExcel,
  exportKnowledgeBaseToExcel,
  importFromExcel,
  mergeKnowledgeBases,
} from '../../lib/import-export-service';
import { Button } from '../shared/Button';
import { Input } from '../shared/Input';
import { Modal } from '../shared/Modal';
import { Plus, FileDown, FileUp, Trash2, Edit2 } from 'lucide-react';

export function KnowledgeBasesPage() {
  const {
    knowledgeBases,
    setKnowledgeBases,
    selectedKnowledgeBaseId,
    setSelectedKnowledgeBaseId,
  } = useApp();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newKnowledgeBaseName, setNewKnowledgeBaseName] = useState('');
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCreateKnowledgeBase = () => {
    if (!newKnowledgeBaseName.trim()) return;

    const newKnowledgeBase: KnowledgeBase = {
      id: `kb-${Date.now()}`,
      name: newKnowledgeBaseName.trim(),
      description: '',
      color: '#3b82f6',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: [],
    };

    setKnowledgeBases([...knowledgeBases, newKnowledgeBase]);
    setNewKnowledgeBaseName('');
    setIsCreateModalOpen(false);
  };

  const handleDeleteKnowledgeBase = (id: string) => {
    if (confirm('Are you sure you want to delete this knowledge base?')) {
      setKnowledgeBases(knowledgeBases.filter((kb) => kb.id !== id));
      if (selectedKnowledgeBaseId === id) {
        setSelectedKnowledgeBaseId(null);
      }
    }
  };

  const handleExportAllToExcel = () => {
    if (knowledgeBases.length === 0) {
      alert('No knowledge bases to export');
      return;
    }
    exportToExcel(knowledgeBases);
  };

  const handleExportSingleToExcel = (kb: KnowledgeBase) => {
    exportKnowledgeBaseToExcel(kb);
  };

  const handleImportFromExcel = async (file: File) => {
    try {
      const importedKnowledgeBases = await importFromExcel(file);
      
      if (importedKnowledgeBases.length === 0) {
        alert('No knowledge bases found in the Excel file');
        return;
      }

      // Merge with existing knowledge bases
      const merged = mergeKnowledgeBases(knowledgeBases, importedKnowledgeBases);
      setKnowledgeBases(merged);
      
      alert(`Successfully imported ${importedKnowledgeBases.length} knowledge base(s)`);
      setIsImportModalOpen(false);
    } catch (error) {
      alert(`Failed to import: ${(error as Error).message}`);
    }
  };

  const onFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handleImportFromExcel(file);
    }
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Knowledge Bases</h1>
        <div className="flex gap-2">
          <Button
            onClick={() => setIsImportModalOpen(true)}
            variant="outline"
            icon={<FileUp className="w-4 h-4" />}
          >
            Import Excel
          </Button>
          <Button
            onClick={handleExportAllToExcel}
            variant="outline"
            icon={<FileDown className="w-4 h-4" />}
            disabled={knowledgeBases.length === 0}
          >
            Export All Excel
          </Button>
          <Button
            onClick={() => setIsCreateModalOpen(true)}
            icon={<Plus className="w-4 h-4" />}
          >
            New Knowledge Base
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {knowledgeBases.map((kb) => (
          <div
            key={kb.id}
            className={`border rounded-lg p-4 cursor-pointer transition-colors ${
              selectedKnowledgeBaseId === kb.id
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
            onClick={() => setSelectedKnowledgeBaseId(kb.id)}
          >
            <div className="flex justify-between items-start mb-2">
              <h3 className="font-semibold text-lg">{kb.name}</h3>
              <div className="flex gap-1">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleExportSingleToExcel(kb);
                  }}
                  className="p-1 hover:bg-gray-100 rounded"
                  title="Export to Excel"
                >
                  <FileDown className="w-4 h-4 text-gray-600" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteKnowledgeBase(kb.id);
                  }}
                  className="p-1 hover:bg-red-100 rounded"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4 text-red-600" />
                </button>
              </div>
            </div>
            <p className="text-gray-600 text-sm mb-2">
              {kb.description || 'No description'}
            </p>
            <div className="flex justify-between items-center">
              <span className="text-xs text-gray-500">
                {kb.items.length} items
              </span>
              <span
                className="w-4 h-4 rounded"
                style={{ backgroundColor: kb.color }}
              />
            </div>
          </div>
        ))}
      </div>

      {knowledgeBases.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          No knowledge bases yet. Create your first one!
        </div>
      )}

      {/* Create Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create Knowledge Base"
      >
        <div className="space-y-4">
          <Input
            value={newKnowledgeBaseName}
            onChange={(e) => setNewKnowledgeBaseName(e.target.value)}
            placeholder="Knowledge base name"
            label="Name"
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateKnowledgeBase}>Create</Button>
          </div>
        </div>
      </Modal>

      {/* Import Modal */}
      <Modal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        title="Import from Excel"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Select an Excel file (.xlsx) to import. Each sheet will become a
            knowledge base.
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx"
            onChange={onFileSelect}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          />
          <div className="flex justify-end">
            <Button variant="outline" onClick={() => setIsImportModalOpen(false)}>
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
