import React from 'react';
import { Inbox } from 'lucide-react';

interface EmptyStateProps {
  icon?: React.ComponentType<{ className?: string; size?: number }>;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon = Inbox,
  title,
  description,
  actionLabel,
  onAction,
  className = '',
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center p-8 sm:p-12 text-center rounded-2xl border border-dashed border-[#EDE2CF] dark:border-[#C69A45]/30 bg-[#FAF7EF]/60 dark:bg-[#2B1815]/40 ${className}`}
    >
      <div className="w-14 h-14 rounded-2xl bg-white dark:bg-[#361E1A] border border-[#C69A45]/30 flex items-center justify-center text-[#652D27] dark:text-[#C69A45] shadow-sm mb-4">
        <Icon className="w-7 h-7" />
      </div>
      <h4 className="text-base font-bold text-[#49332C] dark:text-[#FAF7EF] mb-1">{title}</h4>
      {description && (
        <p className="text-xs text-[#49332C]/70 dark:text-[#FAF7EF]/70 max-w-sm leading-relaxed mb-4">
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#652D27] text-[#FAF7EF] text-xs font-semibold hover:bg-[#49332C] shadow-sm transition-all cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};
