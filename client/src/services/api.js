import axios from 'axios';

// API Base URL
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor to dynamically inject JWT token from localStorage
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('jansahayata_token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor for global auth & rate-limit error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';

    if (status === 401) {
      const isAuthEndpoint =
        url.includes('/auth/login') ||
        url.includes('/auth/staff-login') ||
        url.includes('/auth/register');

      if (!isAuthEndpoint && localStorage.getItem('jansahayata_token')) {
        localStorage.removeItem('jansahayata_token');
        window.dispatchEvent(new CustomEvent('jansahayata:unauthorized'));
      }
    } else if (status === 403) {
      if (error.response?.data && !error.response.data.message) {
        error.response.data.message = 'You do not have permission to perform this action.';
      }
    } else if (status === 429) {
      const retryAfter = error.response?.headers?.['retry-after'];
      if (error.response?.data && !error.response.data.message) {
        error.response.data.message = retryAfter
          ? `Too many requests. Please wait ${retryAfter} seconds and try again.`
          : 'Too many requests. Please wait a moment and try again.';
      }
    }

    return Promise.reject(error);
  }
);

// ==========================================
// Authentication APIs
// ==========================================
export const authApi = {
  register: (userData) => api.post('/auth/register', userData),
  registerSendOtp: (userData) => api.post('/auth/register-send-otp', userData),
  registerVerifyOtp: (otpData) => api.post('/auth/register-verify-otp', otpData),
  login: (credentials) => api.post('/auth/login', credentials),
  staffLogin: (credentials) => api.post('/auth/staff-login', credentials),
  getMe: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
  firstTimeResetPassword: (data) => api.post('/auth/first-time-reset-password', data),
  sendPasswordOtp: (payload = {}) => api.post('/auth/send-password-otp', payload),
  changePasswordWithOtp: (data) => api.post('/auth/change-password-with-otp', data),
  forgotPasswordSendOtp: (data) => api.post('/auth/forgot-password/send-otp', data),
  forgotPasswordVerifyOtp: (data) => api.post('/auth/forgot-password/verify-otp', data),
  forgotPasswordReset: (data) => api.post('/auth/forgot-password/reset', data),

  // Citizen Self-Service Email Change (Dual OTP & Admin Request)
  sendCurrentEmailOtp: () => api.post('/auth/citizen-email-change/send-current-otp'),
  verifyCurrentEmailOtp: (data) => api.post('/auth/citizen-email-change/verify-current-otp', data),
  sendNewEmailOtp: (data) => api.post('/auth/citizen-email-change/send-new-otp', data),
  confirmNewEmail: (data) => api.post('/auth/citizen-email-change/confirm-new-email', data),
  requestAdminEmailChange: (data) => api.post('/auth/citizen-email-change/request-admin', data),
  getCitizenEmailChangeStatus: () => api.get('/auth/citizen-email-change/status'),

  // Citizen Profile Update & Account Deletion
  updateProfile: (data) => api.patch('/auth/profile', data),
  deleteAccount: (data) => api.delete('/auth/account', { data }),
};

// ==========================================
// Citizen APIs
// ==========================================
export const citizenApi = {
  createComplaint: (formData, turnstileToken = '') => {
    return api.post('/complaints', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
        ...(turnstileToken ? { 'X-Turnstile-Token': turnstileToken } : {}),
      },
    });
  },
  getMyComplaints: (citizenId = 'current') => {
    return api.get(`/complaints/citizen/${citizenId}`);
  },
  getNotifications: () => {
    return api.get('/complaints/notifications');
  },
  markNotificationsRead: (ids) => {
    return api.post('/complaints/notifications/read', { ids });
  },
  clearNotifications: () => {
    return api.post('/complaints/notifications/clear');
  },
  getComplaintDetails: (id) => {
    return api.get(`/complaints/${id}`);
  },
  trackComplaint: (id) => {
    return api.get(`/complaints/track/${id}`);
  },
  updateComplaint: (id, payload) => {
    return api.put(`/complaints/${id}`, payload);
  },
  deleteComplaint: (id) => {
    return api.delete(`/complaints/${id}`);
  },
  verifyResolution: (id, feedback = 'Resolved satisfactorily', rating = null) => {
    return api.post(`/complaints/${id}/verify-resolution`, {
      feedback,
      ...(rating ? { rating } : {}),
    });
  },
  escalateComplaint: (id, reason = '') => {
    return api.post(`/complaints/${id}/escalate`, { reason });
  },
  getNearbyComplaints: (paramsOrLat, lng, category = '') => {
    const params =
      typeof paramsOrLat === 'object' && paramsOrLat !== null
        ? paramsOrLat
        : { lat: paramsOrLat, lng, ...(category ? { category } : {}) };
    return api.get('/complaints/nearby', { params });
  },
  supportComplaint: (id) => {
    return api.post(`/complaints/${id}/support`);
  },
  getNearbyPins: () => {
    return api.get('/complaints/public/nearby-pins');
  },
  disputeResolution: (id, formData) => {
    return api.post(`/complaints/${id}/dispute`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  reopenComplaint: (id, formData) => {
    return api.post(`/complaints/${id}/reopen`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  previewAiAnalysis: (payload) => {
    return api.post('/ai/preview-analysis', payload);
  },
  sevaAssist: (query) => {
    return api.post('/ai/seva-assist', { query });
  },
  getDepartments: () => {
    return api.get('/ai/departments');
  },
  sendComplaintTrackingEmail: (id, email) => {
    return api.post(`/complaints/${id}/send-tracking-email`, { email });
  },
  respondInfo: (id, formData) => {
    return api.post(`/complaints/${id}/respond-info`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  transcribeAudio: (audioFile) => {
    const formData = new FormData();
    formData.append('audio', audioFile);
    return api.post('/ai/transcribe', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  synthesizeTtsAudio: (text, lang = 'en-IN', signal) => {
    return api.post(
      '/ai/tts',
      { text, lang },
      {
        responseType: 'blob',
        signal,
      }
    );
  }
};

// ==========================================
// Government Staff APIs
// ==========================================
export const staffApi = {
  getDashboardStats: () => api.get('/staff/dashboard/stats'),
  getComplaints: (params = {}) => api.get('/staff/complaints', { params }),
  getComplaintDetails: (id) => api.get(`/staff/complaints/${id}`),
  getComplaintVersion: (id) => api.get(`/staff/complaints/${id}/version`),
  getRelatedComplaints: (id) => api.get(`/staff/complaints/${id}/related`),
  translateComplaint: (id) => api.post(`/staff/complaints/${id}/translate`),
  generateAiDraft: (id, draftType = 'reply') => api.post(`/staff/complaints/${id}/ai-draft`, { draftType }),
  transferComplaint: (id, payload) => api.post(`/staff/complaints/${id}/transfer`, payload),
  linkDuplicateComplaint: (id, childComplaintId) => api.post(`/staff/complaints/${id}/link-duplicate`, { childComplaintId }),
  unlinkDuplicateComplaint: (id, childComplaintId) => api.post(`/staff/complaints/${id}/unlink-duplicate`, { childComplaintId }),
  getTransferRequests: (params = {}) => api.get('/staff/transfer-requests', { params }),
  sendReportEmail: (payload) => api.post('/staff/send-report-email', payload),
  getReportSchedules: () => api.get('/staff/reports/schedules'),
  cancelReportSchedule: (id) => api.delete(`/staff/reports/schedules/${id}`),
  getTemplates: () => api.get('/staff/templates'),
  createTemplate: (payload) => api.post('/staff/templates', payload),
  deleteTemplate: (templateId) => api.delete(`/staff/templates/${templateId}`),
  updateStatus: (id, payload) => api.patch(`/staff/complaints/${id}/status`, payload),
  addProgressUpdate: (id, formData) => {
    return api.post(`/staff/complaints/${id}/progress`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  resolveComplaint: (id, formData) => {
    return api.post(`/staff/complaints/${id}/resolve`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  escalateComplaint: (id, payload) => api.post(`/staff/complaints/${id}/escalate`, payload),
  requestInfo: (id, payload) => api.post(`/staff/complaints/${id}/request-info`, payload),
  submitEmailChangeRequest: (payload) => api.post('/staff/email-change-request', payload),
  getEmailChangeStatus: () => api.get('/staff/email-change-request/status')
};

// ==========================================
// Super Admin APIs
// ==========================================
export const adminApi = {
  getDashboardStats: () => api.get('/admin/dashboard/stats'),
  syncPlatformData: () => api.post('/admin/sync-data'),
  getEmployees: (params = {}) => api.get('/admin/employees', { params }),
  createEmployee: (employeeData) => api.post('/admin/employees', employeeData),
  updateEmployee: (id, updateData) => api.patch(`/admin/employees/${id}`, updateData),
  getCitizens: (params = {}) => api.get('/admin/citizens', { params }),
  updateCitizenStatus: (id, status) => api.patch(`/admin/citizens/${id}/status`, { status }),
  getAllComplaints: (params = {}) => api.get('/admin/complaints', { params }),
  reassignComplaint: (id, payload) => api.patch(`/admin/complaints/${id}/reassign`, payload),
  escalateComplaint: (id, payload) => api.post(`/admin/complaints/${id}/escalate`, payload),
  getAuditLogs: (params = {}) => api.get('/admin/audit-logs', { params }),
  triggerSlaSweep: () => api.post('/admin/sla-sweep'),
  getDepartments: () => api.get('/admin/departments'),
  getEmailChangeRequests: (params = {}) => api.get('/admin/email-change-requests', { params }),
  approveEmailChangeRequest: (id, payload = {}) => api.patch(`/admin/email-change-requests/${id}/approve`, payload),
  rejectEmailChangeRequest: (id, payload = {}) => api.patch(`/admin/email-change-requests/${id}/reject`, payload),
  getTransferRequests: (params = {}) => api.get('/admin/transfer-requests', { params }),
  approveTransferRequest: (id, payload = {}) => api.patch(`/admin/transfer-requests/${id}/approve`, payload),
  rejectTransferRequest: (id, payload = {}) => api.patch(`/admin/transfer-requests/${id}/reject`, payload),
  sendReportEmail: (payload) => api.post('/admin/send-report-email', payload),
  getReportSchedules: () => api.get('/admin/reports/schedules'),
  cancelReportSchedule: (id) => api.delete(`/admin/reports/schedules/${id}`)
};

// ==========================================
// Railway Backward Compatibility APIs
// ==========================================
export const railwayApi = {
  getDashboardStats: () => api.get('/railway/dashboard/stats'),
  getComplaints: (params = {}) => api.get('/railway/complaints', { params }),
  getComplaintDetails: (id) => api.get(`/railway/complaints/${id}`),
  updateStatus: (id, payload) => api.patch(`/railway/complaints/${id}/status`, payload),
  addProgressUpdate: (id, formData) => {
    return api.post(`/railway/complaints/${id}/progress`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  resolveComplaint: (id, formData) => {
    return api.post(`/railway/complaints/${id}/resolve`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  escalateComplaint: (id, payload) => api.post(`/railway/complaints/${id}/escalate`, payload)
};

export default api;
