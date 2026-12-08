import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Archive,
  Edit2,
  Eye,
  FolderPlus,
  Plus,
  X,
} from 'lucide-react';
import { extractErrorMessage, projectApi, taskApi } from '../services/api';
import type { Project, Task } from '../types';
import { useToast } from '../hooks/useToast';
import { useTheme } from '../hooks/useTheme';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { ProjectStatusBadge, TaskPriorityBadge, TaskStatusBadge } from '../components/Badges';
import { ProjectModal } from '../components/ProjectModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { TaskModal } from '../components/TaskModal';

export const ProjectsPage: React.FC = () => {
  const { showToast } = useToast();
  const { isGlass } = useTheme();
  const [searchParams, setSearchParams] = useSearchParams();

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [archiveTarget, setArchiveTarget] = useState<Project | null>(null);
  const [isArchiving, setIsArchiving] = useState(false);

  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [projectTasks, setProjectTasks] = useState<Task[]>([]);
  const [loadingTasks, setLoadingTasks] = useState(false);

  const [taskModalOpen, setTaskModalOpen] = useState(false);

  const cardSurface = isGlass
    ? 'bg-white/75 dark:bg-zinc-900/65 backdrop-blur-xl border-zinc-200/80 dark:border-zinc-800/80'
    : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800';

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await projectApi.getAll(statusFilter ? { status: statusFilter } : undefined);
      setProjects(data);

      const selectedId = searchParams.get('selected');
      if (selectedId) {
        const match = data.find((p) => p.id === selectedId);
        if (match) {
          setSelectedProject(match);
        }
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load projects'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchParams]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const loadProjectTasks = useCallback(async (projectId: string) => {
    setLoadingTasks(true);
    try {
      const res = await taskApi.getAll({ projectId, limit: 50 });
      setProjectTasks(res.items || []);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load project tasks'), 'error');
    } finally {
      setLoadingTasks(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (selectedProject) {
      loadProjectTasks(selectedProject.id);
    }
  }, [selectedProject, loadProjectTasks]);

  const handleSaveProject = async (data: { name: string; description: string; color: string }) => {
    setIsSubmitting(true);
    try {
      if (editingProject) {
        const updated = await projectApi.update(editingProject.id, data);
        showToast('Project updated successfully', 'success');
        if (selectedProject?.id === updated.id) {
          setSelectedProject(updated);
        }
      } else {
        await projectApi.create(data);
        showToast('Project created successfully', 'success');
      }
      setModalOpen(false);
      setEditingProject(null);
      fetchProjects();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to save project'), 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleArchiveProject = async () => {
    if (!archiveTarget) return;
    setIsArchiving(true);
    try {
      const archived = await projectApi.archive(archiveTarget.id);
      showToast(`Project "${archiveTarget.name}" archived`, 'success');
      if (selectedProject?.id === archived.id) {
        setSelectedProject(archived);
      }
      setArchiveTarget(null);
      fetchProjects();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to archive project'), 'error');
    } finally {
      setIsArchiving(false);
    }
  };

  const handleCreateTaskInProject = async (data: {
    projectId: string;
    title: string;
    description: string;
    status: 'Todo' | 'In Progress' | 'Done';
    priority: 'Low' | 'Medium' | 'High';
    dueDate: string | null;
  }) => {
    setIsSubmitting(true);
    try {
      await taskApi.create(data);
      showToast('Task added to project', 'success');
      setTaskModalOpen(false);
      if (selectedProject) {
        loadProjectTasks(selectedProject.id);
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to create task'), 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Segmented Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex items-center rounded-xl bg-zinc-200/70 dark:bg-zinc-800/80 p-1 border border-zinc-300/50 dark:border-zinc-700/50">
          {['', 'Active', 'Archived'].map((status) => (
            <button
              key={status || 'All'}
              onClick={() => setStatusFilter(status)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 ${
                statusFilter === status
                  ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-50 shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              {status || 'All Projects'}
            </button>
          ))}
        </div>

        <button
          onClick={() => {
            setEditingProject(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-4 py-2.5 text-sm font-medium text-white shadow-sm active:scale-[0.98] transition-all"
        >
          <FolderPlus className="h-4 w-4" />
          New Project
        </button>
      </div>

      {loading ? (
        <LoadingState message="Loading projects..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchProjects} />
      ) : projects.length === 0 ? (
        <EmptyState
          title="No projects found"
          description="Create your first project to organize tasks and track progress."
          action={
            <button
              onClick={() => {
                setEditingProject(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
            >
              <FolderPlus className="h-4 w-4" />
              Create Project
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {projects.map((project) => (
            <div
              key={project.id}
              className={`rounded-2xl border p-5 shadow-sm flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${cardSurface}`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-3.5 w-3.5 rounded-full shrink-0 ring-2 ring-white dark:ring-zinc-900"
                      style={{ backgroundColor: project.color || '#0F766E' }}
                    />
                    <h3 className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 truncate">
                      {project.name}
                    </h3>
                  </div>
                  <ProjectStatusBadge status={project.status} />
                </div>

                <p className="mt-2.5 text-sm text-zinc-600 dark:text-zinc-400 line-clamp-2 min-h-[2.5rem]">
                  {project.description || 'No description provided.'}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-zinc-200/60 dark:border-zinc-800/60 flex items-center justify-between">
                <button
                  onClick={() => {
                    setSelectedProject(project);
                    setSearchParams({ selected: project.id });
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline"
                >
                  <Eye className="h-3.5 w-3.5" />
                  View Details
                </button>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      setEditingProject(project);
                      setModalOpen(true);
                    }}
                    className="rounded-lg p-1.5 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-800 dark:hover:text-zinc-200"
                    title="Edit project"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  {project.status === 'Active' && (
                    <button
                      onClick={() => setArchiveTarget(project)}
                      className="rounded-lg p-1.5 text-zinc-500 dark:text-zinc-400 hover:bg-amber-500/10 hover:text-amber-600 dark:hover:text-amber-400"
                      title="Archive project"
                    >
                      <Archive className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Project Details Drawer */}
      {selectedProject && (
        <div className="fixed inset-0 z-40 flex justify-end bg-zinc-950/40 backdrop-blur-sm">
          <div className="w-full max-w-xl bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xl h-full shadow-2xl border-l border-zinc-200 dark:border-zinc-800 flex flex-col">
            <div className="p-6 border-b border-zinc-200 dark:border-zinc-800 flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-4 w-4 rounded-full"
                    style={{ backgroundColor: selectedProject.color || '#0F766E' }}
                  />
                  <h2 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                    {selectedProject.name}
                  </h2>
                  <ProjectStatusBadge status={selectedProject.status} />
                </div>
                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                  {selectedProject.description || 'No description provided.'}
                </p>
              </div>
              <button
                onClick={() => {
                  setSelectedProject(null);
                  setSearchParams({});
                }}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-600 dark:hover:text-zinc-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Project Tasks <span className="font-mono text-zinc-500">({projectTasks.length})</span>
                </h3>
                {selectedProject.status === 'Active' ? (
                  <button
                    onClick={() => setTaskModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 px-3 py-1.5 text-xs font-medium text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Task
                  </button>
                ) : (
                  <span className="text-xs text-amber-700 dark:text-amber-300 bg-amber-500/10 px-2.5 py-1 rounded-md border border-amber-500/25">
                    Archived projects cannot receive new tasks
                  </span>
                )}
              </div>

              {loadingTasks ? (
                <LoadingState message="Loading project tasks..." />
              ) : projectTasks.length === 0 ? (
                <div className="rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 p-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
                  No tasks associated with this project yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {projectTasks.map((task) => (
                    <div
                      key={task.id}
                      className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                          {task.title}
                        </p>
                        {task.dueDate && (
                          <p className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                            Due {new Date(task.dueDate).toLocaleDateString()}
                          </p>
                        )}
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
          </div>
        </div>
      )}

      <ProjectModal
        isOpen={modalOpen}
        project={editingProject}
        isSubmitting={isSubmitting}
        onClose={() => {
          setModalOpen(false);
          setEditingProject(null);
        }}
        onSubmit={handleSaveProject}
      />

      <TaskModal
        isOpen={taskModalOpen}
        projects={projects}
        defaultProjectId={selectedProject?.id}
        isSubmitting={isSubmitting}
        onClose={() => setTaskModalOpen(false)}
        onSubmit={handleCreateTaskInProject}
      />

      <ConfirmDialog
        isOpen={!!archiveTarget}
        title="Archive Project"
        message={`Are you sure you want to archive "${archiveTarget?.name}"? Existing tasks will remain viewable, but no new tasks can be added to this project.`}
        confirmLabel="Archive Project"
        isDanger={false}
        isLoading={isArchiving}
        onConfirm={handleArchiveProject}
        onCancel={() => setArchiveTarget(null)}
      />
    </div>
  );
};
