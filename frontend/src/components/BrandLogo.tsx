import React from 'react';

interface BrandLogoProps {
  collapsed?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ collapsed = false }) => {
  return (
    <div className="flex items-center gap-3 select-none">
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 shadow-sm ring-1 ring-black/10 dark:ring-white/15">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          {/* Precision interlocking flow-bars */}
          <rect x="3" y="4" width="11" height="4" rx="1.5" fill="currentColor" />
          <rect x="3" y="10" width="18" height="4" rx="1.5" fill="#14B8A6" />
          <rect x="10" y="16" width="11" height="4" rx="1.5" fill="currentColor" fillOpacity="0.65" />
          <circle cx="19" cy="6" r="2" fill="#F59E0B" />
        </svg>
      </div>

      {!collapsed && (
        <div className="flex flex-col leading-none">
          <div className="flex items-center gap-1.5">
            <span className="text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              TaskFlow
            </span>
            <span className="rounded-md bg-teal-500/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-teal-700 dark:text-teal-300 border border-teal-500/20">
              v2.1
            </span>
          </div>
          <span className="mt-0.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            Workspace
          </span>
        </div>
      )}
    </div>
  );
};
