import { useApp } from '../../lib/AppContext';
import { Button } from '../shared/Button';
import { Plus, Trash2 } from 'lucide-react';

export function KnowledgeBasesPage() {
  const { knowledgeBases, selectedKnowledgeBaseId, setSelectedKnowledgeBaseId } = useApp();

  const handleCreateKnowledgeBase = () => {
    const name = prompt('Enter knowledge base name:');
    if (!name?.trim()) return;

    // This would need to be implemented with proper storage service
    alert('Knowledge base creation would be implemented here');
  };

  const handleDeleteKnowledgeBase = (id: string) => {
    if (confirm('Are you sure you want to delete this knowledge base?')) {
      // This would need to be implemented with proper storage service
      alert('Knowledge base deletion would be implemented here');
    }
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Knowledge Bases</h1>
        <Button onClick={handleCreateKnowledgeBase} icon={<Plus className="w-4 h-4" />}>
          New Knowledge Base
        </Button>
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
            <p className="text-gray-600 text-sm mb-2">
              {kb.description || 'No description'}
            </p>
            <div className="flex justify-between items-center">
              <span className="text-xs text-gray-500">Knowledge Base</span>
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
    </div>
  );
}
