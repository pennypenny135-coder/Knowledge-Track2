import { useApp } from '@/lib/AppContext';
import { exportAllDataToJson, downloadJsonFile, importFromJsonFile, exportToExcel, importFromExcel } from '@/lib/import-export-service';
import { loadState } from '@/lib/storage-service';
import { Button } from '@/components/shared/Button';
import { FileDown, Download, Upload } from 'lucide-react';
import { useState, useRef } from 'react';

export function SettingsPage() {
  const { knowledgeBases } = useApp();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isImporting, setIsImporting] = useState(false);

  const handleExportJson = () => {
    const state = loadState();
    const jsonContent = exportAllDataToJson(
      knowledgeBases,
      state.learners,
      state.progressEntries,
      state.trees
    );
    downloadJsonFile(jsonContent, `knowledge-track-backup-${new Date().toISOString().slice(0, 10)}.json`);
  };

  const handleExportExcel = () => {
    try {
      exportToExcel(knowledgeBases);
    } catch (error) {
      alert(`Export failed: ${(error as Error).message}`);
    }
  };

  const handleImportJson = async (file: File) => {
    setIsImporting(true);
    try {
      await importFromJsonFile(file);
      alert('JSON import would be implemented here');
    } catch (error) {
      alert(`Import failed: ${(error as Error).message}`);
    } finally {
      setIsImporting(false);
    }
  };

  const handleImportExcel = async (file: File) => {
    setIsImporting(true);
    try {
      const { knowledgeBases: importedKBs, items } = await importFromExcel(file);
      alert(`Successfully imported ${importedKBs.length} knowledge base(s) with ${items.length} items`);
    } catch (error) {
      alert(`Import failed: ${(error as Error).message}`);
    } finally {
      setIsImporting(false);
    }
  };

  const onFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.name.endsWith('.xlsx')) {
        handleImportExcel(file);
      } else if (file.name.endsWith('.json')) {
        handleImportJson(file);
      }
    }
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Settings</h1>

      <div className="space-y-6">
        {/* Data Management Section */}
        <div className="border rounded-lg p-6">
          <h2 className="text-lg font-semibold mb-4">Data Management</h2>
          <p className="text-gray-600 mb-4">
            Export your data for backup or import from a backup file.
          </p>
          
          <div className="flex gap-3 flex-wrap">
            <Button
              onClick={handleExportJson}
              variant="outline"
              icon={<Download className="w-4 h-4" />}
            >
              Export JSON
            </Button>
            
            <Button
              onClick={handleExportExcel}
              variant="outline"
              icon={<FileDown className="w-4 h-4" />}
              disabled={knowledgeBases.length === 0}
            >
              Export Excel
            </Button>
            
            <Button
              onClick={() => fileInputRef.current?.click()}
              variant="outline"
              icon={<Upload className="w-4 h-4" />}
              disabled={isImporting}
            >
              Import JSON/Excel
            </Button>
            
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.xlsx"
              onChange={onFileSelect}
              className="hidden"
            />
          </div>
          
          {isImporting && (
            <p className="text-sm text-gray-500 mt-2">Importing...</p>
          )}
        </div>

        {/* Other settings sections would go here */}
        <div className="border rounded-lg p-6">
          <h2 className="text-lg font-semibold mb-4">Application</h2>
          <p className="text-gray-600">
            More settings coming soon...
          </p>
        </div>
      </div>
    </div>
  );
}
