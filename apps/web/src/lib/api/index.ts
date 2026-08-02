import { apiClient } from './client';
import type { UserWithProfile, Role } from '@bug-hunt/contracts';

// Auth API
export const authApi = {
  register: (data: { email: string; password: string; displayName: string }) =>
    apiClient.post<{ userId: string; message: string }>('/auth/register', data),

  login: (data: { email: string; password: string }) =>
    apiClient.post<{ accessToken: string; user: UserWithProfile }>('/auth/login', data),

  refresh: () =>
    apiClient.post<{ accessToken: string }>('/auth/refresh'),

  logout: () =>
    apiClient.post<void>('/auth/logout'),
};

// Challenges API
export const challengesApi = {
  list: (params?: { category?: string; difficulty?: string; page?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.category) searchParams.set('category', params.category);
    if (params?.difficulty) searchParams.set('difficulty', params.difficulty);
    if (params?.page) searchParams.set('page', params.page.toString());
    const query = searchParams.toString();
    return apiClient.get<{ challenges: any[]; total: number }>(`/challenges${query ? `?${query}` : ''}`);
  },

  get: (id: string) =>
    apiClient.get<any>(`/challenges/${id}`),

  getToday: () =>
    apiClient.get<any>('/challenges/today'),

  create: (data: any) =>
    apiClient.post<any>('/challenges', data),

  update: (id: string, data: any) =>
    apiClient.put<any>(`/challenges/${id}`, data),

  delete: (id: string) =>
    apiClient.delete<void>(`/challenges/${id}`),
};

// Attempts API
export const attemptsApi = {
  start: (challengeId: string) =>
    apiClient.post<any>('/attempts', { challengeId }),

  submit: (attemptId: string, data: { selectedOption: number }) =>
    apiClient.post<any>(`/attempts/${attemptId}/submit`, data),

  getResult: (attemptId: string) =>
    apiClient.get<any>(`/attempts/${attemptId}/result`),

  getHistory: (page?: number) => {
    const query = page ? `?page=${page}` : '';
    return apiClient.get<{ attempts: any[]; total: number }>(`/attempts/history${query}`);
  },
};

// Leaderboard API
export const leaderboardApi = {
  getDaily: (page?: number) => {
    const query = page ? `?page=${page}` : '';
    return apiClient.get<{ entries: any[]; total: number }>(`/leaderboard/daily${query}`);
  },

  getWeekly: (page?: number) => {
    const query = page ? `?page=${page}` : '';
    return apiClient.get<{ entries: any[]; total: number }>(`/leaderboard/weekly${query}`);
  },

  getAllTime: (page?: number) => {
    const query = page ? `?page=${page}` : '';
    return apiClient.get<{ entries: any[]; total: number }>(`/leaderboard/all-time${query}`);
  },

  getRank: () =>
    apiClient.get<{ rank: number; score: number }>('/leaderboard/rank'),
};

// Profile API
export const profileApi = {
  getMe: () =>
    apiClient.get<UserWithProfile>('/profile/me'),

  updateMe: (data: { displayName?: string; bio?: string }) =>
    apiClient.patch<UserWithProfile>('/profile/me', data),

  getPublic: (userId: string) =>
    apiClient.get<any>(`/profile/${userId}/public`),
};

// Badges API
export const badgesApi = {
  getMine: () =>
    apiClient.get<any[]>('/badges'),

  getUser: (userId: string) =>
    apiClient.get<any[]>(`/badges/${userId}`),
};

// Notifications API
export const notificationsApi = {
  list: () =>
    apiClient.get<any[]>('/notifications'),

  markRead: (id: string) =>
    apiClient.patch<void>(`/notifications/${id}/read`),

  markAllRead: () =>
    apiClient.patch<void>('/notifications/read-all'),
};

// Admin API
export const adminApi = {
  getStats: () =>
    apiClient.get<any>('/admin/stats'),

  getUsers: (page?: number) => {
    const query = page ? `?page=${page}` : '';
    return apiClient.get<{ users: any[]; total: number }>(`/admin/users${query}`);
  },

  updateRole: (userId: string, role: Role) =>
    apiClient.patch<void>(`/admin/users/${userId}/role`, { role }),

  forcePublish: (challengeId: string) =>
    apiClient.post<void>(`/admin/challenges/${challengeId}/force-publish`),
};

// Reports API
export const reportsApi = {
  getOverview: () =>
    apiClient.get<any>('/reports/overview'),

  getUser: (userId: string) =>
    apiClient.get<any[]>(`/reports/user/${userId}`),

  getChallenge: (challengeId: string) =>
    apiClient.get<any[]>(`/reports/challenge/${challengeId}`),
};

// Audit API
export const auditApi = {
  list: (page?: number) => {
    const query = page ? `?page=${page}` : '';
    return apiClient.get<{ entries: any[]; total: number }>(`/audit${query}`);
  },
};
