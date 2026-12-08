import React from 'react';
import { AlertCircle, Inbox, Loader2, RefreshCw } from 'lucide-react';

export const LoadingState: React.FC<{ message?: string }> = ({ message = 'Loading...' }) => (
  <div className="flex flex-col items-center justify-center py-16 text-zinc-500 dark:text-zinc-400">
    <Loader2 className="h-8 w-8 animate-spin text-teal-600 dark:text-teal-400 mb-3" />
    <p className="text-sm font-medium">{message}</p>
  </div>
);

export const ErrorState: React.FC<{ message: string; onRetry?: () => void }> = ({ message, onRetry }) => (
  <div className="rounded-2xl border border-rose-500/25 bg-rose-500/10 backdrop-blur-md p-6 text-center">
    <AlertCircle className="mx-auto h-8 w-8 text-rose-600 dark:text-rose-400 mb-2" />
    <h3 className="text-base font-semibold text-rose-900 dark:text-rose-200">Something went wrong</h3>
    <p className="mt-1 text-sm text-rose-700 dark:text-rose-300">{message}</p>
    {onRetry && (
      <button
        onClick={onRetry}
        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 transition-colors"
      >
        <RefreshCw className="h-4 w-4" />
        Try Again
      </button>
    )}
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-white/60 dark:bg-zinc-900/60 backdrop-blur-md p-12 text-center">
    <Inbox className="mx-auto h-10 w-10 text-zinc-400 dark:text-zinc-500 mb-3" />
    <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">{title}</h3>
    <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">{description}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);
