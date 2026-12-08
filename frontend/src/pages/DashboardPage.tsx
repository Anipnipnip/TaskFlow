import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FolderKanban,
  ListTodo,
  TrendingUp,
} from 'lucide-react';
import { dashboardApi, extractErrorMessage } from '../services/api';
import type { DashboardStats, TaskPriority } from '../types';
import { ErrorState, LoadingState } from '../components/StateViews';
import { TaskPriorityBadge, TaskStatusBadge } from '../components/Badges';
import { useTheme } from '../hooks/useTheme';

export const DashboardPage: React.FC = () => {
  const { isGlass } = useTheme();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await dashboardApi.getStats();
      setStats(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load dashboard statistics'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  if (loading) return <LoadingState message="Aggregating dashboard statistics..." />;
  if (error || !stats) return <ErrorState message={error || 'No data'} onRetry={fetchStats} />;

  const cardSurface = isGlass
    ? 'bg-white/75 dark:bg-zinc-900/65 backdrop-blur-xl border-zinc-200/80 dark:border-zinc-800/80'
    : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800';

  const completionPct = Math.round(stats.completionPercentage);
  const priorityOrder: TaskPriority[] = ['High', 'Medium', 'Low'];
  const maxPriorityCount = Math.max(
    1,
    ...priorityOrder.map((p) => stats.priorityStats?.[p] || 0)
  );

  return (
    <div className="space-y-6">
      {/* Top Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          className={`rounded-2xl p-5 border shadow-sm transition-all duration-200 hover:-translate-y-0.5 ${cardSurface}`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Total Projects
            </span>
            <div className="h-9 w-9 rounded-xl bg-teal-500/10 text-teal-700 dark:text-teal-300 flex items-center justify-center">
              <FolderKanban className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 font-mono text-3xl font-bold tabular-nums text-zinc-900 dark:text-zinc-50">
            {stats.totalProjects}
          </div>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            {stats.activeProjectsCount} active · {stats.archivedProjects} archived
          </p>
        </div>

        <div
          className={`rounded-2xl p-5 border shadow-sm transition-all duration-200 hover:-translate-y-0.5 ${cardSurface}`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Total Tasks
            </span>
            <div className="h-9 w-9 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-300 flex items-center justify-center">
              <ListTodo className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 font-mono text-3xl font-bold tabular-nums text-zinc-900 dark:text-zinc-50">
            {stats.totalTasks}
          </div>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            {stats.todoCount} Todo · {stats.inProgressCount} In Progress
          </p>
        </div>

        <div
          className={`rounded-2xl p-5 border shadow-sm transition-all duration-200 hover:-translate-y-0.5 ${cardSurface}`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Completed
            </span>
            <div className="h-9 w-9 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 font-mono text-3xl font-bold tabular-nums text-zinc-900 dark:text-zinc-50">
            {stats.doneCount}
          </div>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">Tasks marked as Done</p>
        </div>

        <div
          className={`rounded-2xl p-5 border shadow-sm transition-all duration-200 hover:-translate-y-0.5 ${cardSurface}`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Completion
            </span>
            <div className="h-9 w-9 rounded-xl bg-zinc-500/10 text-zinc-700 dark:text-zinc-300 flex items-center justify-center">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 font-mono text-3xl font-bold tabular-nums text-zinc-900 dark:text-zinc-50">
            {completionPct}%
          </div>
          <div className="mt-2.5 h-1.5 w-full rounded-full bg-zinc-200/80 dark:bg-zinc-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-teal-600 dark:bg-teal-400 transition-all duration-500"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Middle Row: Status Breakdown + Priority Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className={`rounded-2xl p-6 border shadow-sm ${cardSurface}`}>
          <h2 className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Task Status Breakdown
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Distribution across workflow stages
          </p>

          <div className="mt-5 space-y-4">
            {[
              { label: 'Todo', count: stats.todoCount, color: 'bg-zinc-500' },
              { label: 'In Progress', count: stats.inProgressCount, color: 'bg-amber-500' },
              { label: 'Done', count: stats.doneCount, color: 'bg-teal-600 dark:bg-teal-400' },
            ].map((item) => {
              const pct = stats.totalTasks > 0 ? Math.round((item.count / stats.totalTasks) * 100) : 0;
              return (
                <div key={item.label}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="font-medium text-zinc-700 dark:text-zinc-300">{item.label}</span>
                    <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                      {item.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-zinc-200/70 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${item.color} transition-all duration-500`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className={`rounded-2xl p-6 border shadow-sm ${cardSurface}`}>
          <h2 className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Priority Summary
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Tasks grouped by urgency level
          </p>

          <div className="mt-5 space-y-4">
            {priorityOrder.map((priority) => {
              const count = stats.priorityStats?.[priority] || 0;
              const widthPct = Math.round((count / maxPriorityCount) * 100);
              const barColor =
                priority === 'High'
                  ? 'bg-rose-500'
                  : priority === 'Medium'
                  ? 'bg-amber-500'
                  : 'bg-sky-500';
              return (
                <div key={priority}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="font-medium text-zinc-700 dark:text-zinc-300">
                      {priority} Priority
                    </span>
                    <span className="font-mono text-xs text-zinc-600 dark:text-zinc-400 font-medium tabular-nums">
                      {count} tasks
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-zinc-200/70 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${barColor} transition-all duration-500`}
                      style={{ width: `${count === 0 ? 0 : Math.max(8, widthPct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Row: Recent Tasks & Active Projects */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className={`rounded-2xl p-6 border shadow-sm ${cardSurface}`}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                Recently Created Tasks
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Latest items added to TaskFlow</p>
            </div>
            <Link
              to="/tasks"
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {stats.recentTasks.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400 py-6 text-center">
              No tasks created yet.
            </p>
          ) : (
            <div className="divide-y divide-zinc-200/60 dark:divide-zinc-800/60">
              {stats.recentTasks.map((task) => (
                <div key={task.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                      {task.title}
                    </p>
                    <p className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1 mt-0.5">
                      <Clock className="h-3 w-3" />
                      {new Date(task.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <TaskPriorityBadge priority={task.priority} />
                    <TaskStatusBadge status={task.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={`rounded-2xl p-6 border shadow-sm ${cardSurface}`}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                Active Projects
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Currently open for new tasks</p>
            </div>
            <Link
              to="/projects"
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
            >
              Manage <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {stats.activeProjects.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400 py-6 text-center">
              No active projects found.
            </p>
          ) : (
            <div className="space-y-3">
              {stats.activeProjects.map((project) => (
                <Link
                  key={project.id}
                  to={`/projects?selected=${project.id}`}
                  className="flex items-center justify-between rounded-xl border border-zinc-200/80 dark:border-zinc-800 p-3.5 hover:border-teal-500/40 hover:bg-teal-500/5 transition-all"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="h-3 w-3 rounded-full shrink-0 ring-2 ring-white dark:ring-zinc-900"
                      style={{ backgroundColor: project.color || '#0F766E' }}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                        {project.name}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                        {project.description || 'No description'}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-zinc-400 shrink-0" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
