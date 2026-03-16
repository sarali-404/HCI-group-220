import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// ─── Attach token to every request automatically ─────────────
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// ─── Auth ────────────────────────────────────────────────────
export const loginUser = (email, password) =>
    api.post('/auth/login', { email, password });

export const registerUser = (email, password) =>
    api.post('/auth/register', { email, password });

export const getMe = () => api.get('/auth/me');

// ─── Furniture ───────────────────────────────────────────────
export const getFurniture = () => api.get('/furniture');

// ─── Designs ─────────────────────────────────────────────────
export const getUserDesigns = () => api.get('/designs');
export const getDesignById = (id) => api.get(`/designs/${id}`);
export const createDesign = (data) => api.post('/designs', data);
export const updateDesign = (id, data) => api.put(`/designs/${id}`, data);
export const deleteDesign = (id) => api.delete(`/designs/${id}`);

export default api;
