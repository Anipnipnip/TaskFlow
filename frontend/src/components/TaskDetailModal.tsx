import React from 'react';
import { Calendar, Clock, FolderKanban, X } from 'lucide-react';
import type { Project, Task } from '../types';
import { TaskPriorityBadge, TaskStatusBadge } from './Badges';

interface TaskDetailModalProps {
  task: Task | null;
  project?: Project;
  onClose: () => void;
  onEdit: (task: Task) => void;
}

export const TaskDetailModal: React.FC<TaskDetailModalProps> = ({
  task,
  project,
  onClose,
  onEdit,
}) => {
  if (!task) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-md">
      <div className="w-full max-w-lg rounded-2xl bg-white/90 dark:bg-zinc-900/90 backdrop-blur-xl p-6 shadow-2xl border border-zinc-200 dark:border-zinc-800">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-zinc-100 dark:border-zinc-800">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <TaskStatusBadge status={task.status} />
              <TaskPriorityBadge priority={task.priority} />
            </div>
            <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
              {task.title}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-600 dark:hover:text-zinc-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-1">
              Description
            </h4>
            <p className="text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap leading-relaxed">
              {task.description || 'No description provided.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-zinc-100/70 dark:bg-zinc-800/60 p-4 border border-zinc-200/60 dark:border-zinc-700/60 text-sm">
            <div className="flex items-center gap-2.5 text-zinc-700 dark:text-zinc-300">
              <FolderKanban className="h-4 w-4 text-zinc-400" />
              <div>
                <div className="text-xs text-zinc-400">Project</div>
                <div className="font-medium flex items-center gap-1.5">
                  {project?.color && (
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: project.color }}
                    />
                  )}
                  {project?.name || 'Unknown Project'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 text-zinc-700 dark:text-zinc-300">
              <Calendar className="h-4 w-4 text-zinc-400" />
              <div>
                <div className="text-xs text-zinc-400">Deadline</div>
                <div className="font-mono text-xs font-medium">
                  {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No deadline'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 text-zinc-700 dark:text-zinc-300 sm:col-span-2">
              <Clock className="h-4 w-4 text-zinc-400" />
              <div>
                <div className="text-xs text-zinc-400">Timestamps</div>
                <div className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                  Created {new Date(task.createdAt).toLocaleString()} · Updated{' '}
                  {new Date(task.updatedAt).toLocaleString()}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-zinc-100 dark:border-zinc-800">
          <button
            onClick={onClose}
            className="rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-700"
          >
            Close
          </button>
          <button
            onClick={() => {
              onClose();
              onEdit(task);
            }}
            className="rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-4 py-2 text-sm font-medium text-white active:scale-[0.98] transition-all"
          >
            Edit Task
          </button>
        </div>
      </div>
    </div>
  );
};
