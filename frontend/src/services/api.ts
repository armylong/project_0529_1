import axios from 'axios';
import { 
  Token, 
  User, 
  Department, 
  BudgetSubject, 
  BudgetBalance, 
  BudgetTransaction, 
  WarningEvent, 
  WarningScanResult,
  LoginRequest,
  OccupyRequest,
  BudgetLimitCreate
} from '@/types';

const API_BASE_URL = '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('access_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: async (data: LoginRequest): Promise<Token> => {
    const response = await api.post<Token>('/auth/login', data);
    return response.data;
  },
  
  getCurrentUser: async (): Promise<User> => {
    const response = await api.get<User>('/auth/me');
    return response.data;
  },
};

export const departmentApi = {
  getAll: async (): Promise<Department[]> => {
    const response = await api.get<Department[]>('/departments');
    return response.data;
  },
};

export const budgetSubjectApi = {
  getAll: async (): Promise<BudgetSubject[]> => {
    const response = await api.get<BudgetSubject[]>('/budget-subjects');
    return response.data;
  },
};

export const budgetLimitApi = {
  create: async (data: BudgetLimitCreate) => {
    const response = await api.post('/budget-limits', data);
    return response.data;
  },
  
  getBalances: async (departmentId?: number, subjectId?: number): Promise<BudgetBalance[]> => {
    const params: Record<string, number> = {};
    if (departmentId) params.department_id = departmentId;
    if (subjectId) params.subject_id = subjectId;
    
    const response = await api.get<BudgetBalance[]>('/budget-limits/balances', { params });
    return response.data;
  },
};

export const budgetTransactionApi = {
  occupy: async (data: OccupyRequest): Promise<BudgetTransaction> => {
    const response = await api.post<BudgetTransaction>('/budget-transactions/occupy', data);
    return response.data;
  },
  
  cancel: async (transactionId: number): Promise<BudgetTransaction> => {
    const response = await api.post<BudgetTransaction>(`/budget-transactions/cancel/${transactionId}`);
    return response.data;
  },
  
  getAll: async (departmentId?: number, subjectId?: number): Promise<BudgetTransaction[]> => {
    const params: Record<string, number> = {};
    if (departmentId) params.department_id = departmentId;
    if (subjectId) params.subject_id = subjectId;
    
    const response = await api.get<BudgetTransaction[]>('/budget-transactions', { params });
    return response.data;
  },
};

export const warningApi = {
  scan: async (): Promise<WarningScanResult> => {
    const response = await api.post<WarningScanResult>('/warnings/scan');
    return response.data;
  },
  
  getAll: async (status?: string, departmentId?: number, subjectId?: number): Promise<WarningEvent[]> => {
    const params: Record<string, string | number> = {};
    if (status) params.status = status;
    if (departmentId) params.department_id = departmentId;
    if (subjectId) params.subject_id = subjectId;
    
    const response = await api.get<WarningEvent[]>('/warnings', { params });
    return response.data;
  },
  
  acknowledge: async (warningId: number): Promise<WarningEvent> => {
    const response = await api.put<WarningEvent>(`/warnings/${warningId}/acknowledge`);
    return response.data;
  },
  
  resolve: async (warningId: number): Promise<WarningEvent> => {
    const response = await api.put<WarningEvent>(`/warnings/${warningId}/resolve`);
    return response.data;
  },
};

export const exportApi = {
  exportCSV: async (): Promise<void> => {
    const response = await api.get('/export/csv', {
      responseType: 'blob',
    });
    
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `budget_data_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  },
};

export default api;
