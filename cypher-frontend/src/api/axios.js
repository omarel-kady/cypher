import axios from 'axios';
import { useAuthStore } from '../store/authStore';

export const apiBaseUrl =
    import.meta.env.VITE_API_URL ||
    (typeof window !== 'undefined' ? window.location.origin : 'https://www.cypherplatfrom.me');

const api = axios.create({
    baseURL: apiBaseUrl,
    withCredentials: true, // Send HttpOnly refresh_token cookie
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request interceptor — attach Bearer token
api.interceptors.request.use(
    (config) => {
        const token = useAuthStore.getState().token;
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Response interceptor — silent refresh on 401, extract detail for toasts
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
    failedQueue.forEach((prom) => {
        if (error) prom.reject(error);
        else prom.resolve(token);
    });
    failedQueue = [];
};

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        // Never retry auth endpoints — they have no valid token to refresh against
        const isAuthEndpoint = originalRequest.url?.includes('/auth/login') ||
                               originalRequest.url?.includes('/auth/2fa') ||
                               originalRequest.url?.includes('/auth/refresh');
        if (error.response?.status === 401 && !originalRequest._retry && !isAuthEndpoint) {
            if (isRefreshing) {
                return new Promise((resolve, reject) => {
                    failedQueue.push({ resolve, reject });
                })
                    .then((token) => {
                        originalRequest._retry = true;
                        originalRequest.headers.Authorization = `Bearer ${token}`;
                        return api(originalRequest);
                    })
                    .catch((err) => Promise.reject(err));
            }

            originalRequest._retry = true;
            isRefreshing = true;

            try {
                const { data } = await axios.post(
                    `${apiBaseUrl}/auth/refresh`,
                    {},
                    { withCredentials: true }
                );
                const newToken = data.access_token;
                useAuthStore.getState().setToken(newToken);
                processQueue(null, newToken);
                originalRequest.headers.Authorization = `Bearer ${newToken}`;
                return api(originalRequest);
            } catch (refreshError) {
                processQueue(refreshError, null);
                useAuthStore.getState().clearAuth();
                window.location.href = '/login';
                return Promise.reject(refreshError);
            } finally {
                isRefreshing = false;
            }
        }

        // No response at all = backend is down / unreachable
        if (!error.response) {
            error.userMessage = `Cannot reach the server at ${apiBaseUrl}.`;
            return Promise.reject(error);
        }

        // Extract FastAPI error detail
        const detail = error.response?.data?.detail;
        const message =
            (Array.isArray(detail)
                ? detail.map((e) => e.msg).join(', ')
                : typeof detail === 'object' && detail !== null
                    ? detail.userMessage || detail.message || JSON.stringify(detail)
                    : detail) ||
            error.message ||
            'An unexpected error occurred';

        error.userMessage = message;
        return Promise.reject(error);
    }
);

export default api;
