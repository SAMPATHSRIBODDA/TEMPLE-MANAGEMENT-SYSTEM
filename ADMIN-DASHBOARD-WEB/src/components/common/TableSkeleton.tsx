import React from 'react';

interface TableSkeletonProps {
  rows?: number;
  columns?: number;
  className?: string;
}

export const TableSkeleton: React.FC<TableSkeletonProps> = ({
  rows = 5,
  columns = 5,
  className = '',
}) => {
  return (
    <div className={`w-full overflow-hidden rounded-xl border border-[#EDE2CF] dark:border-[#C69A45]/20 bg-white dark:bg-[#2B1815] shadow-sm animate-pulse ${className}`}>
      {/* Table Header Skeleton */}
      <div className="bg-[#FAF7EF] dark:bg-[#361E1A] px-4 py-3.5 border-b border-[#EDE2CF] dark:border-[#C69A45]/20 flex items-center justify-between gap-4">
        {Array.from({ length: columns }).map((_, i) => (
          <div
            key={`th-${i}`}
            className="h-4 bg-[#EDE2CF] dark:bg-[#49332C]/60 rounded-md"
            style={{ width: `${Math.max(12, Math.floor(80 / columns))}%` }}
          />
        ))}
      </div>

      {/* Table Rows Skeleton */}
      <div className="divide-y divide-[#EDE2CF]/60 dark:divide-[#C69A45]/10">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={`tr-${r}`} className="px-4 py-3.5 flex items-center justify-between gap-4">
            {Array.from({ length: columns }).map((_, c) => (
              <div
                key={`td-${r}-${c}`}
                className="h-3.5 bg-[#FAF7EF] dark:bg-[#361E1A] rounded"
                style={{
                  width: `${Math.max(10, Math.floor(75 / columns) + ((r + c) % 3) * 5)}%`,
                  opacity: 0.8 + ((r + c) % 3) * 0.1,
                }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};
