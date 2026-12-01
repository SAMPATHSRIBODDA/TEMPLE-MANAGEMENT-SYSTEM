import React from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
}

export default function Pagination({
  currentPage,
  totalItems,
  itemsPerPage,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50, 100],
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  if (totalItems === 0 && !onPageSizeChange) return null;

  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  const visiblePages: number[] = [];
  const windowSize = 5;
  let startPage = Math.max(1, currentPage - 2);
  let endPage = Math.min(totalPages, startPage + windowSize - 1);
  if (endPage - startPage + 1 < windowSize) {
    startPage = Math.max(1, endPage - windowSize + 1);
  }
  for (let p = startPage; p <= endPage; p++) visiblePages.push(p);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between px-3.5 py-2.5 border-t border-[#EDE2CF] dark:border-[#C69A45]/25 bg-[#FAF7EF] dark:bg-[#2B1815] rounded-b-xl gap-2.5 text-xs">
      <div className="flex items-center gap-3 text-[#49332C]/80 dark:text-[#FAF7EF]/80">
        <span>
          Showing <span className="font-bold text-[#652D27] dark:text-[#C69A45]">{startItem.toLocaleString('en-IN')}</span>–
          <span className="font-bold text-[#652D27] dark:text-[#C69A45]">{endItem.toLocaleString('en-IN')}</span> of{' '}
          <span className="font-bold text-[#49332C] dark:text-[#FAF7EF]">{totalItems.toLocaleString('en-IN')}</span>
        </span>

        {onPageSizeChange && (
          <label className="flex items-center gap-1.5">
            <span className="text-[#49332C]/65">Rows:</span>
            <select
              value={itemsPerPage}
              onChange={(e) => {
                onPageSizeChange(Number(e.target.value));
                onPageChange(1);
              }}
              className="h-7 rounded-lg border border-[#EDE2CF] dark:border-[#C69A45]/30 bg-[#FFFFFF] dark:bg-[#361E1A] px-2 text-xs font-semibold text-[#49332C] dark:text-[#FAF7EF] outline-none focus:border-[#652D27]"
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button
            onClick={() => onPageChange(1)}
            disabled={currentPage <= 1}
            className="h-7 w-7 flex items-center justify-center rounded-lg border border-[#EDE2CF] bg-[#FFFFFF] text-[#49332C] hover:border-[#C69A45] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            title="First Page"
          >
            <ChevronsLeft className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage <= 1}
            className="h-7 w-7 flex items-center justify-center rounded-lg border border-[#EDE2CF] bg-[#FFFFFF] text-[#49332C] hover:border-[#C69A45] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            title="Previous Page"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          {visiblePages.map((pageNum) => (
            <button
              key={pageNum}
              onClick={() => onPageChange(pageNum)}
              className={`h-7 min-w-7 px-2 rounded-lg text-xs font-bold transition-colors border ${
                currentPage === pageNum
                  ? 'bg-[#652D27] text-[#FAF7EF] border-[#652D27] shadow-xs'
                  : 'bg-[#FFFFFF] text-[#49332C] border-[#EDE2CF] hover:border-[#C69A45]'
              }`}
            >
              {pageNum}
            </button>
          ))}

          <button
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage >= totalPages}
            className="h-7 w-7 flex items-center justify-center rounded-lg border border-[#EDE2CF] bg-[#FFFFFF] text-[#49332C] hover:border-[#C69A45] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            title="Next Page"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onPageChange(totalPages)}
            disabled={currentPage >= totalPages}
            className="h-7 w-7 flex items-center justify-center rounded-lg border border-[#EDE2CF] bg-[#FFFFFF] text-[#49332C] hover:border-[#C69A45] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            title="Last Page"
          >
            <ChevronsRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
