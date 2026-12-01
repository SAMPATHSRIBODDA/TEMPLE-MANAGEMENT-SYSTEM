import React from 'react';
import { Search, RefreshCw, X } from 'lucide-react';

interface ListToolbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  placeholder?: string;
  onRefresh?: () => void;
  isLoading?: boolean;
  totalCount?: number;
  filteredCount?: number;
  children?: React.ReactNode;
  rightSlot?: React.ReactNode;
}

export default function ListToolbar({
  searchQuery,
  onSearchChange,
  placeholder = 'Smart search (typo-tolerant, partial or multi-word)...',
  onRefresh,
  isLoading = false,
  totalCount,
  filteredCount,
  children,
  rightSlot,
}: ListToolbarProps) {
  return (
    <div className="px-3.5 py-2.5 border-b border-[#EDE2CF] dark:border-[#C69A45]/25 bg-[#FAF7EF] dark:bg-[#2B1815] flex flex-wrap items-center justify-between gap-2.5">
      <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#C69A45] pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={placeholder}
            className="w-full h-8 pl-8 pr-7 text-xs rounded-lg border border-[#EDE2CF] dark:border-[#C69A45]/30 bg-[#FFFFFF] dark:bg-[#361E1A] text-[#49332C] dark:text-[#FAF7EF] placeholder:text-[#49332C]/45 focus:outline-none focus:border-[#652D27] focus:ring-1 focus:ring-[#C69A45]/40 transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[#49332C]/50 hover:text-[#652D27]"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {children}

        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="h-8 px-2.5 inline-flex items-center gap-1.5 rounded-lg border border-[#EDE2CF] bg-[#FFFFFF] text-xs font-semibold text-[#652D27] hover:border-[#C69A45] hover:bg-[#FAF7EF] disabled:opacity-60 transition-colors cursor-pointer"
            title="Refresh live data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        )}
      </div>

      <div className="flex items-center gap-2">
        {typeof totalCount === 'number' && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#FFFFFF] border border-[#EDE2CF] text-[#49332C]">
            {typeof filteredCount === 'number' && filteredCount !== totalCount
              ? `${filteredCount.toLocaleString('en-IN')} / ${totalCount.toLocaleString('en-IN')}`
              : `${totalCount.toLocaleString('en-IN')} records`}
          </span>
        )}
        {rightSlot}
      </div>
    </div>
  );
}
