import axios from 'axios';
import type {
  APIResponse,
  DashboardStats,
  PaginatedTasks,
  Project,
  Task,
  TaskPriority,
  TaskStatus,
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function extractErrorMessage(err: unknown, fallback = 'An unexpected error occurred'): string {
  if (axios.isAxiosError(err)) {
    const serverMsg = (err.response?.data as { message?: string } | undefined)?.message;
    if (serverMsg) return serverMsg;
    if (err.code === 'ECONNABORTED') return 'Request timed out. Please try again.';
    if (!err.response) return 'Unable to reach API Gateway. Please check that backend services are running.';
  }
  if (err instanceof Error) return err.message;
  return fallback;
}

export const dashboardApi = {
  getStats: async (): Promise<DashboardStats> => {
    const res = await apiClient.get<APIResponse<DashboardStats>>('/dashboard/stats');
    return res.data.data;
  },
};

export interface ProjectPayload {
  name: string;
  description?: string | null;
  color?: string | null;
  status?: 'Active' | 'Archived';
}

export const projectApi = {
  getAll: async (params?: { status?: string; search?: string }): Promise<Project[]> => {
    const res = await apiClient.get<APIResponse<Project[]>>('/projects', { params });
    return res.data.data || [];
  },
  getById: async (id: string): Promise<Project> => {
    const res = await apiClient.get<APIResponse<Project>>(`/projects/${id}`);
    return res.data.data;
  },
  create: async (payload: ProjectPayload): Promise<Project> => {
    const res = await apiClient.post<APIResponse<Project>>('/projects', payload);
    return res.data.data;
  },
  update: async (id: string, payload: Partial<ProjectPayload>): Promise<Project> => {
    const res = await apiClient.put<APIResponse<Project>>(`/projects/${id}`, payload);
    return res.data.data;
  },
  archive: async (id: string): Promise<Project> => {
    const res = await apiClient.delete<APIResponse<Project>>(`/projects/${id}`);
    return res.data.data;
  },
};

export interface TaskQueryParams {
  search?: string;
  projectId?: string;
  status?: string;
  priority?: string;
  sortBy?: 'dueDate' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface TaskPayload {
  projectId: string;
  title: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string | null;
}

export const taskApi = {
  getAll: async (params?: TaskQueryParams): Promise<PaginatedTasks> => {
    const res = await apiClient.get<APIResponse<PaginatedTasks>>('/tasks', { params });
    return res.data.data;
  },
  getById: async (id: string): Promise<Task> => {
    const res = await apiClient.get<APIResponse<Task>>(`/tasks/${id}`);
    return res.data.data;
  },
  create: async (payload: TaskPayload): Promise<Task> => {
    const res = await apiClient.post<APIResponse<Task>>('/tasks', payload);
    return res.data.data;
  },
  update: async (id: string, payload: Partial<TaskPayload>): Promise<Task> => {
    const res = await apiClient.put<APIResponse<Task>>(`/tasks/${id}`, payload);
    return res.data.data;
  },
  updateStatus: async (id: string, status: TaskStatus): Promise<Task> => {
    const res = await apiClient.patch<APIResponse<Task>>(`/tasks/${id}/status`, { status });
    return res.data.data;
  },
  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/tasks/${id}`);
  },
};
