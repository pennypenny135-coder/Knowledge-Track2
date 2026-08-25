import { BookOpen, ChevronDown } from 'lucide-react';
import { useApp } from '@/lib/AppContext';
import { cn } from '@/utils/cn';

interface KBSelectorProps {
  className?: string;
  showPrompt?: boolean;
  promptText?: string;
}

export function KBSelector({
  className,
  showPrompt = true,
  promptText = '請先選擇一個知識庫，以查看相關學生及進度。',
}: KBSelectorProps) {
  const { knowledgeBases, selectedKbId, setSelectedKbId } = useApp();

  const selectedKb = knowledgeBases.find((kb) => kb.id === selectedKbId);

  return (
    <div className={cn('space-y-4', className)}>
      {/* Selector */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        <label
          htmlFor="kb-selector"
          className="text-sm font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap"
        >
          Knowledge Base:
        </label>
        <div className="relative w-full sm:max-w-sm">
          <select
            id="kb-selector"
            value={selectedKbId ?? ''}
            onChange={(e) => setSelectedKbId(e.target.value || null)}
            className="w-full appearance-none rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 pr-9 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-colors"
            aria-label="Select a knowledge base"
          >
            <option value="">— Select a Knowledge Base —</option>
            {knowledgeBases.map((kb) => (
              <option key={kb.id} value={kb.id}>
                {kb.name} ({kb.category})
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        </div>
      </div>

      {/* Selected KB pill */}
      {selectedKb && (
        <div className="flex items-center gap-2 px-3 py-2 bg-teal-50 dark:bg-teal-900/20 border border-teal-200 dark:border-teal-700 rounded-lg w-fit">
          <BookOpen className="h-4 w-4 text-teal-600 dark:text-teal-400 flex-shrink-0" />
          <span className="text-sm font-medium text-teal-700 dark:text-teal-300">
            {selectedKb.name}
          </span>
          <span className="text-xs text-teal-500 dark:text-teal-400 hidden sm:inline">
            · {selectedKb.category}
          </span>
        </div>
      )}

      {/* Prompt when not selected */}
      {!selectedKbId && showPrompt && (
        <div className="flex items-start gap-3 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-lg">
          <BookOpen className="h-5 w-5 text-amber-500 dark:text-amber-400 mt-0.5 flex-shrink-0" />
          <p className="text-sm text-amber-800 dark:text-amber-300">{promptText}</p>
        </div>
      )}
    </div>
  );
}
