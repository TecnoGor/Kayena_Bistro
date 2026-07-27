import axios from 'axios';

const api = axios.create({
    baseURL: '/api',
    headers: { 'Content-Type': 'application/json' }
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('kb_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

api.interceptors.response.use(
    (res) => res,
    (err) => {
        if (err.response?.status === 401) {
            localStorage.removeItem('kb_token');
            localStorage.removeItem('kb_user');
            window.location.href = '/login';
        }
        return Promise.reject(err);
    }
);

export const authAPI = {
    login: (data) => api.post('/auth/login', data),
    getProfile: () => api.get('/auth/profile')
};

export const categoriesAPI = {
    getAll: () => api.get('/categories'),
    getById: (id) => api.get(`/categories/${id}`),
    create: (data) => api.post('/categories', data),
    update: (id, data) => api.put(`/categories/${id}`, data),
    remove: (id) => api.delete(`/categories/${id}`)
};

export const productsAPI = {
    getAll: (params) => api.get('/products', { params }),
    getById: (id) => api.get(`/products/${id}`),
    create: (data) => api.post('/products', data),
    update: (id, data) => api.put(`/products/${id}`, data),
    remove: (id) => api.delete(`/products/${id}`),
    updateStock: (id, stock) => api.patch(`/products/${id}/stock`, { stock })
};

export const tablesAPI = {
    getAll: () => api.get('/tables'),
    getById: (id) => api.get(`/tables/${id}`),
    create: (data) => api.post('/tables', data),
    update: (id, data) => api.put(`/tables/${id}`, data),
    updateStatus: (id, status) => api.patch(`/tables/${id}/status`, { status }),
    remove: (id) => api.delete(`/tables/${id}`)
};

export const ordersAPI = {
    getAll: (params) => api.get('/orders', { params }),
    getById: (id) => api.get(`/orders/${id}`),
    create: (data) => api.post('/orders', data),
    addItem: (orderId, data) => api.post(`/orders/${orderId}/items`, data),
    updateItemQty: (orderId, itemId, qty) => api.patch(`/orders/${orderId}/items/${itemId}/qty`, { quantity: qty }),
    removeItem: (orderId, itemId) => api.delete(`/orders/${orderId}/items/${itemId}`),
    close: (orderId, data) => api.patch(`/orders/${orderId}/close`, data),
    cancel: (orderId) => api.patch(`/orders/${orderId}/cancel`)
};

export const billsAPI = {
    getAll: (params) => api.get('/bills', { params }),
    getById: (id) => api.get(`/bills/${id}`),
    getStats: () => api.get('/bills/stats')
};

export const employeesAPI = {
    getAll: () => api.get('/employees'),
    getById: (id) => api.get(`/employees/${id}`),
    create: (data) => api.post('/employees', data),
    update: (id, data) => api.put(`/employees/${id}`, data),
    remove: (id) => api.delete(`/employees/${id}`)
};

export const uploadAPI = {
    image: (file) => {
        const formData = new FormData();
        formData.append('image', file);
        return api.post('/upload', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
    }
};

export default api;
