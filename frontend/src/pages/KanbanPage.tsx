import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, GripVertical, Loader2, Plus } from 'lucide-react';
import { extractErrorMessage, projectApi, taskApi } from '../services/api';
import type { Project, Task, TaskPriority, TaskStatus } from '../types';
import { useToast } from '../hooks/useToast';
import { useTheme } from '../hooks/useTheme';
import { ErrorState, LoadingState } from '../components/StateViews';
import { TaskPriorityBadge } from '../components/Badges';
import { TaskModal } from '../components/TaskModal';

const COLUMNS: { status: TaskStatus; title: string; accent: string; tint: string }[] = [
  {
    status: 'Todo',
    title: 'Todo',
    accent: 'bg-zinc-500',
    tint: 'bg-zinc-200/40 dark:bg-zinc-900/50',
  },
  {
    status: 'In Progress',
    title: 'In Progress',
    accent: 'bg-amber-500',
    tint: 'bg-amber-500/5 dark:bg-amber-500/5',
  },
  {
    status: 'Done',
    title: 'Done',
    accent: 'bg-teal-600 dark:bg-teal-400',
    tint: 'bg-teal-500/5 dark:bg-teal-500/5',
  },
];

export const KanbanPage: React.FC = () => {
  const { showToast } = useToast();
  const { isGlass } = useTheme();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const cardSurface = isGlass
    ? 'bg-white/85 dark:bg-zinc-900/80 backdrop-blur-md border-zinc-200/80 dark:border-zinc-800/80'
    : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800';

  const fetchBoard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [projList, tasksRes] = await Promise.all([
        projectApi.getAll(),
        taskApi.getAll({
          projectId: selectedProjectId || undefined,
          limit: 100,
        }),
      ]);
      setProjects(projList);
      setTasks(tasksRes.items || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load Kanban board'));
    } finally {
      setLoading(false);
    }
  }, [selectedProjectId]);

  useEffect(() => {
    fetchBoard();
  }, [fetchBoard]);

  const projectMap = new Map(projects.map((p) => [p.id, p]));

  const handleDrop = async (targetStatus: TaskStatus) => {
    setDragOverColumn(null);
    if (!draggedTaskId) return;

    const task = tasks.find((t) => t.id === draggedTaskId);
    setDraggedTaskId(null);

    if (!task || task.status === targetStatus) return;

    const previousTasks = tasks;
    setUpdatingTaskId(task.id);
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, status: targetStatus } : t))
    );

    try {
      const updated = await taskApi.updateStatus(task.id, targetStatus);
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      showToast(`Moved "${task.title}" to ${targetStatus}`, 'success');
    } catch (err) {
      setTasks(previousTasks);
      showToast(extractErrorMessage(err, 'Failed to update task status'), 'error');
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const handleCreateTask = async (data: {
    projectId: string;
    title: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;
    dueDate: string | null;
  }) => {
    setIsSubmitting(true);
    try {
      await taskApi.create(data);
      showToast('Task created successfully', 'success');
      setModalOpen(false);
      fetchBoard();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to create task'), 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) return <LoadingState message="Loading Kanban board..." />;
  if (error) return <ErrorState message={error} onRetry={fetchBoard} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white/90 dark:bg-zinc-900 px-3.5 py-2 text-sm font-medium text-zinc-800 dark:text-zinc-200 focus:border-teal-600 focus:outline-none"
          >
            <option value="">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            Drag and drop cards between columns to update status
          </span>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-4 py-2.5 text-sm font-medium text-white shadow-sm active:scale-[0.98] transition-all"
        >
          <Plus className="h-4 w-4" />
          New Task
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-start">
        {COLUMNS.map((col) => {
          const columnTasks = tasks.filter((t) => t.status === col.status);
          const isDropTarget = dragOverColumn === col.status;

          return (
            <div
              key={col.status}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverColumn(col.status);
              }}
              onDragLeave={() => setDragOverColumn(null)}
              onDrop={(e) => {
                e.preventDefault();
                handleDrop(col.status);
              }}
              className={`rounded-2xl border p-4 min-h-[480px] transition-all duration-200 ${col.tint} ${
                isGlass ? 'backdrop-blur-md' : ''
              } ${
                isDropTarget
                  ? 'border-teal-500 ring-2 ring-teal-500/20'
                  : 'border-zinc-200/80 dark:border-zinc-800/80'
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${col.accent}`} />
                  <h2 className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                    {col.title}
                  </h2>
                </div>
                <span className="rounded-full bg-white/80 dark:bg-zinc-800 px-2.5 py-0.5 font-mono text-xs font-semibold text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 tabular-nums">
                  {columnTasks.length}
                </span>
              </div>

              <div className="space-y-3">
                {columnTasks.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-white/40 dark:bg-zinc-900/40 p-6 text-center text-xs text-zinc-400">
                    Drop tasks here
                  </div>
                ) : (
                  columnTasks.map((task) => {
                    const proj = projectMap.get(task.projectId);
                    const isUpdating = updatingTaskId === task.id;
                    return (
                      <div
                        key={task.id}
                        draggable={!isUpdating}
                        onDragStart={() => setDraggedTaskId(task.id)}
                        onDragEnd={() => {
                          setDraggedTaskId(null);
                          setDragOverColumn(null);
                        }}
                        className={`rounded-xl p-4 border shadow-sm cursor-grab active:cursor-grabbing hover:border-teal-500/40 hover:-translate-y-0.5 transition-all duration-200 ${cardSurface} ${
                          draggedTaskId === task.id ? 'opacity-50 scale-[0.98]' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 min-w-0">
                            <span
                              className="h-2 w-2 rounded-full shrink-0"
                              style={{ backgroundColor: proj?.color || '#71717A' }}
                            />
                            <span className="truncate">{proj?.name || 'Project'}</span>
                          </div>
                          {isUpdating ? (
                            <Loader2 className="h-4 w-4 animate-spin text-teal-600 dark:text-teal-400 shrink-0" />
                          ) : (
                            <GripVertical className="h-4 w-4 text-zinc-300 dark:text-zinc-600 shrink-0" />
                          )}
                        </div>

                        <h3 className="mt-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100 leading-snug">
                          {task.title}
                        </h3>

                        {task.description && (
                          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2">
                            {task.description}
                          </p>
                        )}

                        <div className="mt-3 pt-3 border-t border-zinc-200/60 dark:border-zinc-800/60 flex items-center justify-between gap-2">
                          <TaskPriorityBadge priority={task.priority} />
                          {task.dueDate && (
                            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                              <Calendar className="h-3 w-3" />
                              {new Date(task.dueDate).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      <TaskModal
        isOpen={modalOpen}
        projects={projects}
        defaultProjectId={selectedProjectId || undefined}
        isSubmitting={isSubmitting}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreateTask}
      />
    </div>
  );
};
