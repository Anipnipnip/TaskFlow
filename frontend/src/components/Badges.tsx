import React from 'react';
import type { ProjectStatus, TaskPriority, TaskStatus } from '../types';

export const TaskStatusBadge: React.FC<{ status: TaskStatus }> = ({ status }) => {
  const styles: Record<TaskStatus, string> = {
    Todo: 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700',
    'In Progress':
      'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
    Done: 'bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/25',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${styles[status]}`}
    >
      {status}
    </span>
  );
};

export const TaskPriorityBadge: React.FC<{ priority: TaskPriority }> = ({ priority }) => {
  const styles: Record<TaskPriority, string> = {
    Low: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25',
    Medium: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
    High: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-mono text-[11px] font-medium border ${styles[priority]}`}
    >
      {priority}
    </span>
  );
};

export const ProjectStatusBadge: React.FC<{ status: ProjectStatus }> = ({ status }) => {
  const style =
    status === 'Active'
      ? 'bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/25'
      : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700';

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${style}`}
    >
      {status}
    </span>
  );
};
