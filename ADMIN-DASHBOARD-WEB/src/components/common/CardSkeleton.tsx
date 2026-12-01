import React from 'react';

interface CardSkeletonProps {
  count?: number;
  className?: string;
}

export const CardSkeleton: React.FC<CardSkeletonProps> = ({ count = 4, className = '' }) => {
  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 ${className}`}>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={`card-skel-${i}`}
          className="p-5 rounded-2xl border border-[#EDE2CF] dark:border-[#C69A45]/20 bg-white dark:bg-[#2B1815] shadow-sm animate-pulse flex flex-col justify-between h-[120px]"
        >
          <div className="flex items-center justify-between">
            <div className="h-3.5 w-24 bg-[#EDE2CF] dark:bg-[#49332C]/60 rounded" />
            <div className="h-8 w-8 bg-[#FAF7EF] dark:bg-[#361E1A] rounded-xl border border-[#EDE2CF]/60" />
          </div>
          <div className="space-y-2">
            <div className="h-6 w-32 bg-[#EDE2CF] dark:bg-[#49332C]/60 rounded-md" />
            <div className="h-3 w-16 bg-[#FAF7EF] dark:bg-[#361E1A] rounded" />
          </div>
        </div>
      ))}
    </div>
  );
};
