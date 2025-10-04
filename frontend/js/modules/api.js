// API Configuration
const API_BASE_URL = 'http://localhost:3000/api';

export default {
    // Products
    products: {
        getAll: `${API_BASE_URL}/products`,
        getById: (id) => `${API_BASE_URL}/products/${id}`,
        create: `${API_BASE_URL}/products`,
        update: (id) => `${API_BASE_URL}/products/${id}`,
        delete: (id) => `${API_BASE_URL}/products/${id}`,
        uploadImage: `${API_BASE_URL}/upload`
    },
    
    // Orders
    orders: {
        create: `${API_BASE_URL}/orders`,
        getByUser: (userId) => `${API_BASE_URL}/users/${userId}/orders`,
        getById: (id) => `${API_BASE_URL}/orders/${id}`,
        updateStatus: (id) => `${API_BASE_URL}/orders/${id}/status`
    },
    
    // Authentication
    auth: {
        register: `${API_BASE_URL}/auth/register`,
        login: `${API_BASE_URL}/auth/login`,
        me: `${API_BASE_URL}/auth/me`,
        updatePassword: `${API_BASE_URL}/auth/update-password`,
        forgotPassword: `${API_BASE_URL}/auth/forgot-password`,
        resetPassword: `${API_BASE_URL}/auth/reset-password`
    },
    
    // Users
    users: {
        getProfile: `${API_BASE_URL}/users/me`,
        updateProfile: `${API_BASE_URL}/users/me`,
        uploadAvatar: `${API_BASE_URL}/users/me/avatar`
    }
};
