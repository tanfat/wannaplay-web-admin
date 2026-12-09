import { apiRequest } from './client';

export const adminApi = {
  signIn: (email, password) =>
    apiRequest('/auth/signIn', {
      method: 'POST',
      skipAuthRedirect: true,
      body: { email, password, role: 'ADMIN' },
    }),

  getDashboard: () => apiRequest('/owner/dashboard'),

  // Users (ADMIN)
  listUsers: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.role) qs.set('role', params.role);
    if (params.account_status) qs.set('account_status', params.account_status);
    if (params.search) qs.set('search', params.search);
    const query = qs.toString();
    return apiRequest(query ? `/users?${query}` : '/users');
  },
  getUser: (userId) => apiRequest(`/users/${userId}`),

  // Owner profiles (Duyệt chủ sân)
  listOwnerProfiles: () => apiRequest('/owner-profiles'),
  getOwnerProfile: (userId) => apiRequest(`/owner-profiles/${userId}`),
  createOwnerProfile: (payload) =>
    apiRequest('/owner-profiles/create', { method: 'POST', body: payload }),
  updateOwnerProfile: (userId, payload) =>
    apiRequest(`/owner-profiles/${userId}`, { method: 'PUT', body: payload }),
  deleteOwnerProfile: (userId) =>
    apiRequest(`/owner-profiles/${userId}`, { method: 'DELETE' }),

  // User profiles
  listUserProfiles: () => apiRequest('/user-profiles'),
  getUserProfile: (userId) => apiRequest(`/user-profiles/${userId}`),
  createUserProfile: (payload) =>
    apiRequest('/user-profiles/create', { method: 'POST', body: payload }),
  updateUserProfile: (userId, payload) =>
    apiRequest(`/user-profiles/${userId}`, { method: 'PUT', body: payload }),
  deleteUserProfile: (userId) =>
    apiRequest(`/user-profiles/${userId}`, { method: 'DELETE' }),

  // Facilities & Operating hours & Images
  listFacilities: () => apiRequest('/facilities'),
  getFacility: (facilityId) => apiRequest(`/facilities/${facilityId}`),
  createFacility: (payload) =>
    apiRequest('/facilities/create', { method: 'POST', body: payload }),
  updateFacility: (facilityId, payload) =>
    apiRequest(`/facilities/${facilityId}`, { method: 'PUT', body: payload }),
  deleteFacility: (facilityId) =>
    apiRequest(`/facilities/${facilityId}`, { method: 'DELETE' }),
  listOperatingHours: () => apiRequest('/facility-operating-hours'),
  createOperatingHour: (payload) =>
    apiRequest('/facility-operating-hours/create', { method: 'POST', body: payload }),
  updateOperatingHour: (id, payload) =>
    apiRequest(`/facility-operating-hours/${id}`, { method: 'PUT', body: payload }),
  deleteOperatingHour: (id) =>
    apiRequest(`/facility-operating-hours/${id}`, { method: 'DELETE' }),
  listFacilityImages: () => apiRequest('/facility-images'),
  createFacilityImage: (payload) =>
    apiRequest('/facility-images/create', { method: 'POST', body: payload }),
  updateFacilityImage: (id, payload) =>
    apiRequest(`/facility-images/${id}`, { method: 'PUT', body: payload }),
  deleteFacilityImage: (id) =>
    apiRequest(`/facility-images/${id}`, { method: 'DELETE' }),

  // Fields & Sport types & Pricing
  listFields: (facilityId) =>
    apiRequest(facilityId ? `/fields?facility_id=${encodeURIComponent(facilityId)}` : '/fields'),
  getField: (fieldId) => apiRequest(`/fields/${fieldId}`),
  createField: (payload) =>
    apiRequest('/fields/create', { method: 'POST', body: payload }),
  updateField: (fieldId, payload) =>
    apiRequest(`/fields/${fieldId}`, { method: 'PUT', body: payload }),
  updateFieldStatus: (fieldId, status) =>
    apiRequest(`/fields/${fieldId}/status`, {
      method: 'PATCH',
      body: { status },
    }),
  deleteField: (fieldId) =>
    apiRequest(`/fields/${fieldId}`, { method: 'DELETE' }),
  listFieldPricing: () => apiRequest('/field-pricing'),
  createFieldPricing: (payload) =>
    apiRequest('/field-pricing/create', { method: 'POST', body: payload }),
  updateFieldPricing: (id, payload) =>
    apiRequest(`/field-pricing/${id}`, { method: 'PUT', body: payload }),
  deleteFieldPricing: (id) =>
    apiRequest(`/field-pricing/${id}`, { method: 'DELETE' }),

  // Sport types
  listSportTypes: () => apiRequest('/sport-types'),
  getSportType: (id) => apiRequest(`/sport-types/${id}`),
  createSportType: (payload) =>
    apiRequest('/sport-types/create', { method: 'POST', body: payload }),
  updateSportType: (id, payload) =>
    apiRequest(`/sport-types/${id}`, { method: 'PUT', body: payload }),
  deleteSportType: (id) =>
    apiRequest(`/sport-types/${id}`, { method: 'DELETE' }),

  // Roles
  listRoles: () => apiRequest('/roles'),
  getRole: (id) => apiRequest(`/roles/${id}`),
  createRole: (payload) =>
    apiRequest('/roles/create', { method: 'POST', body: payload }),
  updateRole: (id, payload) =>
    apiRequest(`/roles/${id}`, { method: 'PUT', body: payload }),
  deleteRole: (id) =>
    apiRequest(`/roles/${id}`, { method: 'DELETE' }),

  // Upload
  uploadImage: (file, purpose = 'facility') => {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('purpose', purpose);
    return apiRequest('/uploads/image', { method: 'POST', body: formData });
  },

  // Bookings
  listBookings: () => apiRequest('/bookings'),
  getBooking: (bookingId) => apiRequest(`/bookings/${bookingId}`),
  updateBooking: (bookingId, payload) =>
    apiRequest(`/bookings/${bookingId}`, { method: 'PUT', body: payload }),
  deleteBooking: (bookingId) =>
    apiRequest(`/bookings/${bookingId}`, { method: 'DELETE' }),

  // Payments (ADMIN)
  listPayments: () => apiRequest('/payments'),
  getPayment: (paymentId) => apiRequest(`/payments/${paymentId}`),
  createPayment: (payload) =>
    apiRequest('/payments/create', { method: 'POST', body: payload }),
  updatePayment: (paymentId, payload) =>
    apiRequest(`/payments/${paymentId}`, { method: 'PUT', body: payload }),
  deletePayment: (paymentId) =>
    apiRequest(`/payments/${paymentId}`, { method: 'DELETE' }),

  // Payment Transactions (ADMIN)
  listPaymentTransactions: () => apiRequest('/payment-transactions'),
  getPaymentTransaction: (id) => apiRequest(`/payment-transactions/${id}`),
  createPaymentTransaction: (payload) =>
    apiRequest('/payment-transactions/create', { method: 'POST', body: payload }),
  updatePaymentTransaction: (id, payload) =>
    apiRequest(`/payment-transactions/${id}`, { method: 'PUT', body: payload }),
  deletePaymentTransaction: (id) =>
    apiRequest(`/payment-transactions/${id}`, { method: 'DELETE' }),

  // Reviews
  listReviews: () => apiRequest('/reviews'),
  getReview: (id) => apiRequest(`/reviews/${id}`),
  createReview: (payload) =>
    apiRequest('/reviews/create', { method: 'POST', body: payload }),
  updateReview: (id, payload) =>
    apiRequest(`/reviews/${id}`, { method: 'PUT', body: payload }),
  deleteReview: (id) =>
    apiRequest(`/reviews/${id}`, { method: 'DELETE' }),

  // Notifications
  listNotifications: (readFilter = 'all') => {
    const qs =
      readFilter === 'unread'
        ? '?read=false'
        : readFilter === 'read'
          ? '?read=true'
          : '';
    return apiRequest(`/notifications${qs}`);
  },
  getUnreadCount: () => apiRequest('/notifications/unread-count'),
  markNotificationRead: (id) =>
    apiRequest(`/notifications/${id}/read`, { method: 'PUT' }),
  createNotification: (payload) =>
    apiRequest('/notifications/create', { method: 'POST', body: payload }),
  deleteNotification: (id) =>
    apiRequest(`/notifications/${id}`, { method: 'DELETE' }),

  // Owner Wallet & Withdrawals (ADMIN)
  listWithdrawals: ({ status, ownerUserId } = {}) => {
    const params = new URLSearchParams();
    if (status && status !== 'ALL') params.set('status', status);
    if (ownerUserId) params.set('owner_user_id', String(ownerUserId).trim());
    const qs = params.toString();
    return apiRequest(`/owner/withdrawals${qs ? `?${qs}` : ''}`);
  },
  processWithdrawal: (withdrawalId, payload) =>
    apiRequest(`/owner/withdrawals/${withdrawalId}`, {
      method: 'PUT',
      body: payload,
    }),
};
