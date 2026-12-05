import { apiRequest } from './client';

export const adminApi = {
  signIn: (email, password) =>
    apiRequest('/auth/signIn', {
      method: 'POST',
      skipAuthRedirect: true,
      body: { email, password, role: 'ADMIN' },
    }),

  getDashboard: () => apiRequest('/owner/dashboard'),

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
  listFacilityImages: () => apiRequest('/facility-images'),
  createFacilityImage: (payload) =>
    apiRequest('/facility-images/create', { method: 'POST', body: payload }),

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
  listSportTypes: () => apiRequest('/sport-types'),
  listFieldPricing: () => apiRequest('/field-pricing'),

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

  // Payments
  listPayments: () => apiRequest('/payments'),
  getPayment: (paymentId) => apiRequest(`/payments/${paymentId}`),
  createPayment: (payload) =>
    apiRequest('/payments/create', { method: 'POST', body: payload }),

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
};
