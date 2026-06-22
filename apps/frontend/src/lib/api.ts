import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

// Create axios instance
export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - Add auth token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - Handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // If 401 and we have a refresh token, try to refresh
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('refreshToken');
        if (!refreshToken) {
          throw new Error('No refresh token');
        }

        const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
          refreshToken,
        });

        const { accessToken, refreshToken: newRefreshToken } = response.data;

        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', newRefreshToken);

        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        // Refresh failed, logout user
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// Auth API
export const authApi = {
  register: async (email: string, password: string) => {
    const response = await api.post('/auth/register', { email, password });
    return response.data;
  },

  login: async (email: string, password: string) => {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },

  getProfile: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },

  refresh: async (refreshToken: string) => {
    const response = await api.post('/auth/refresh', { refreshToken });
    return response.data;
  },
};

// Shops API
export const shopsApi = {
  getShops: async () => {
    const response = await api.get('/shops');
    return response.data;
  },

  getOAuthUrl: async (): Promise<{ url: string; isMockMode: boolean }> => {
    const response = await api.get('/shops/oauth-url');
    return response.data;
  },

  mockOAuthConnect: async () => {
    const response = await api.post('/shops/mock-connect');
    return response.data;
  },

  deactivateShop: async (shopId: string) => {
    const response = await api.post(`/shops/${shopId}/deactivate`);
    return response.data;
  },

  deleteShop: async (shopId: string) => {
    const response = await api.delete(`/shops/${shopId}`);
    return response.data;
  },

  syncShop: async (shopId: string) => {
    const response = await api.post(`/shops/${shopId}/sync`);
    return response.data;
  },
};

// Products API
export const productsApi = {
  getProducts: async (params?: { page?: number; limit?: number; shopId?: string; search?: string }) => {
    const response = await api.get('/products', { params });
    return response.data;
  },

  getProduct: async (id: string) => {
    const response = await api.get(`/products/${id}`);
    return response.data;
  },

  getLowStockAlerts: async (threshold?: number) => {
    const response = await api.get('/products/alerts/low-stock', {
      params: { threshold },
    });
    return response.data;
  },
};

// Orders API
export const ordersApi = {
  getOrders: async (params?: {
    page?: number;
    limit?: number;
    shopId?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
  }) => {
    const response = await api.get('/orders', { params });
    return response.data;
  },

  getOrder: async (id: string) => {
    const response = await api.get(`/orders/${id}`);
    return response.data;
  },

  getRequiringAttention: async () => {
    const response = await api.get('/orders/alerts/requiring-attention');
    return response.data;
  },

  getStatistics: async (shopId?: string) => {
    const response = await api.get('/orders/statistics/summary', {
      params: { shopId },
    });
    return response.data;
  },
};

// Profit API
export const profitApi = {
  getSummary: async (params?: { shopId?: string; startDate?: string; endDate?: string }) => {
    const response = await api.get('/profit/summary', { params });
    return response.data;
  },

  getBySku: async (params?: {
    page?: number;
    limit?: number;
    shopId?: string;
    startDate?: string;
    endDate?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) => {
    const response = await api.get('/profit/by-sku', { params });
    return response.data;
  },

  getTopPerformers: async (params?: { shopId?: string; limit?: number }) => {
    const response = await api.get('/profit/top-performers', { params });
    return response.data;
  },

  getWorstPerformers: async (params?: { shopId?: string; limit?: number }) => {
    const response = await api.get('/profit/worst-performers', { params });
    return response.data;
  },
};
