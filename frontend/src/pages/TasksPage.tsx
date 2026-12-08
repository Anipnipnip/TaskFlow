import React, { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Eye,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { extractErrorMessage, projectApi, taskApi } from '../services/api';
import type { PaginatedTasks, Project, Task, TaskPriority, TaskStatus } from '../types';
import { useToast } from '../hooks/useToast';
import { useTheme } from '../hooks/useTheme';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { TaskPriorityBadge, TaskStatusBadge } from '../components/Badges';
import { TaskModal } from '../components/TaskModal';
import { TaskDetailModal } from '../components/TaskDetailModal';
import { ConfirmDialog } from '../components/ConfirmDialog';

export const TasksPage: React.FC = () => {
  const { showToast } = useToast();
  const { isGlass } = useTheme();

  const [projects, setProjects] = useState<Project[]>([]);
  const [tasksPage, setTasksPage] = useState<PaginatedTasks | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [projectId, setProjectId] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [sortBy, setSortBy] = useState<'createdAt' | 'dueDate'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [detailTask, setDetailTask] = useState<Task | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const cardSurface = isGlass
    ? 'bg-white/75 dark:bg-zinc-900/65 backdrop-blur-xl border-zinc-200/80 dark:border-zinc-800/80'
    : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800';

  const inputSurface =
    'rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white/90 dark:bg-zinc-950/80 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20';

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [projList, tasksRes] = await Promise.all([
        projectApi.getAll(),
        taskApi.getAll({
          search: debouncedSearch || undefined,
          projectId: projectId || undefined,
          status: status || undefined,
          priority: priority || undefined,
          sortBy,
          sortOrder,
          page,
          limit: 10,
        }),
      ]);
      setProjects(projList);
      setTasksPage(tasksRes);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load tasks'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, projectId, status, priority, sortBy, sortOrder, page]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const projectMap = new Map(projects.map((p) => [p.id, p]));

  const handleSaveTask = async (data: {
    projectId: string;
    title: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;
    dueDate: string | null;
  }) => {
    setIsSubmitting(true);
    try {
      if (editingTask) {
        await taskApi.update(editingTask.id, data);
        showToast('Task updated successfully', 'success');
      } else {
        await taskApi.create(data);
        showToast('Task created successfully', 'success');
      }
      setModalOpen(false);
      setEditingTask(null);
      fetchData();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to save task'), 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteTask = async () => {
    if (!deleteTarget) return;
    setIsSubmitting(true);
    try {
      await taskApi.delete(deleteTarget.id);
      showToast('Task deleted', 'success');
      setDeleteTarget(null);
      fetchData();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to delete task'), 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action & Filters */}
      <div className={`rounded-2xl p-4 border shadow-sm space-y-4 ${cardSurface}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks by title..."
              className={`w-full pl-9 pr-4 ${inputSurface}`}
            />
          </div>

          <button
            onClick={() => {
              setEditingTask(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-4 py-2.5 text-sm font-medium text-white shadow-sm active:scale-[0.98] transition-all"
          >
            <Plus className="h-4 w-4" />
            New Task
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <select
            value={projectId}
            onChange={(e) => {
              setProjectId(e.target.value);
              setPage(1);
            }}
            className={inputSurface}
          >
            <option value="">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className={inputSurface}
          >
            <option value="">All Statuses</option>
            <option value="Todo">Todo</option>
            <option value="In Progress">In Progress</option>
            <option value="Done">Done</option>
          </select>

          <select
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value);
              setPage(1);
            }}
            className={inputSurface}
          >
            <option value="">All Priorities</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'createdAt' | 'dueDate')}
            className={inputSurface}
          >
            <option value="createdAt">Sort by Created Date</option>
            <option value="dueDate">Sort by Deadline</option>
          </select>

          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as 'asc' | 'desc')}
            className={inputSurface}
          >
            <option value="desc">Newest / Latest First</option>
            <option value="asc">Oldest / Earliest First</option>
          </select>
        </div>
      </div>

      {/* Task List */}
      {loading ? (
        <LoadingState message="Loading tasks..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchData} />
      ) : !tasksPage || tasksPage.items.length === 0 ? (
        <EmptyState
          title="No tasks found"
          description="Try adjusting your search or filter criteria, or create a new task."
          action={
            <button
              onClick={() => {
                setEditingTask(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
            >
              <Plus className="h-4 w-4" />
              Create Task
            </button>
          }
        />
      ) : (
        <div className={`rounded-2xl border shadow-sm overflow-hidden ${cardSurface}`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200/80 dark:border-zinc-800 bg-zinc-100/60 dark:bg-zinc-800/40 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  <th className="py-3.5 px-4">Task</th>
                  <th className="py-3.5 px-4">Project</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Priority</th>
                  <th className="py-3.5 px-4">Deadline</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200/60 dark:divide-zinc-800/60 text-sm">
                {tasksPage.items.map((task) => {
                  const proj = projectMap.get(task.projectId);
                  return (
                    <tr
                      key={task.id}
                      className="hover:bg-zinc-100/50 dark:hover:bg-zinc-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-4 max-w-xs">
                        <button
                          onClick={() => setDetailTask(task)}
                          className="font-medium text-zinc-900 dark:text-zinc-100 hover:text-teal-700 dark:hover:text-teal-400 text-left truncate block w-full"
                        >
                          {task.title}
                        </button>
                        {task.description && (
                          <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                            {task.description}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: proj?.color || '#71717A' }}
                          />
                          <span className="truncate max-w-[140px]">{proj?.name || 'Unknown'}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <TaskStatusBadge status={task.status} />
                      </td>
                      <td className="py-3.5 px-4">
                        <TaskPriorityBadge priority={task.priority} />
                      </td>
                      <td className="py-3.5 px-4 text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                        {task.dueDate ? (
                          <span className="inline-flex items-center gap-1.5 font-mono text-xs">
                            <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                            {new Date(task.dueDate).toLocaleDateString()}
                          </span>
                        ) : (
                          <span className="text-xs text-zinc-400">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => setDetailTask(task)}
                            className="rounded-lg p-1.5 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-800 dark:hover:text-zinc-200"
                            title="View details"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => {
                              setEditingTask(task);
                              setModalOpen(true);
                            }}
                            className="rounded-lg p-1.5 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-800 dark:hover:text-zinc-200"
                            title="Edit task"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(task)}
                            className="rounded-lg p-1.5 text-zinc-500 dark:text-zinc-400 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
                            title="Delete task"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between px-4 py-3 border-t border-zinc-200/80 dark:border-zinc-800 bg-zinc-100/40 dark:bg-zinc-800/30 text-xs text-zinc-600 dark:text-zinc-400">
            <div className="font-mono">
              Page <span className="font-semibold text-zinc-900 dark:text-zinc-100">{tasksPage.page}</span> /{' '}
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">{tasksPage.totalPages}</span> ({tasksPage.total} total)
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2.5 py-1.5 font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-700 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <button
                onClick={() => setPage((p) => Math.min(tasksPage.totalPages, p + 1))}
                disabled={page >= tasksPage.totalPages}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2.5 py-1.5 font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-700 disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      <TaskModal
        isOpen={modalOpen}
        task={editingTask}
        projects={projects}
        isSubmitting={isSubmitting}
        onClose={() => {
          setModalOpen(false);
          setEditingTask(null);
        }}
        onSubmit={handleSaveTask}
      />

      <TaskDetailModal
        task={detailTask}
        project={detailTask ? projectMap.get(detailTask.projectId) : undefined}
        onClose={() => setDetailTask(null)}
        onEdit={(t) => {
          setEditingTask(t);
          setModalOpen(true);
        }}
      />

      <ConfirmDialog
        isOpen={!!deleteTarget}
        title="Delete Task"
        message={`Are you sure you want to permanently delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete Task"
        isLoading={isSubmitting}
        onConfirm={handleDeleteTask}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
