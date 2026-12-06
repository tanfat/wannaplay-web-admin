export function formatCurrency(value) {
  const num = Number(value || 0);
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(num) ? num : 0);
}

export function formatDateTimeVN(isoStr) {
  if (!isoStr) return '—';
  const date = new Date(isoStr);
  if (Number.isNaN(date.getTime())) return String(isoStr);
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

export function formatDateVN(isoStr) {
  if (!isoStr) return '—';
  const date = new Date(isoStr);
  if (Number.isNaN(date.getTime())) return String(isoStr);
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function getVNDateKey(dateInput) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const map = {};
  parts.forEach((p) => {
    map[p.type] = p.value;
  });
  return `${map.year}-${map.month}-${map.day}`;
}

export function pick(obj, keys, fallback = '') {
  if (!obj || typeof obj !== 'object') return fallback;
  for (const key of keys) {
    if (obj[key] !== undefined && obj[key] !== null && obj[key] !== '') {
      return obj[key];
    }
  }
  return fallback;
}

export function unwrapList(res) {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res.data)) return res.data;
  if (res.data && typeof res.data === 'object') {
    const preferredKeys = [
      'items',
      'rows',
      'list',
      'records',
      'data',
      'users',
      'profiles',
      'user_profiles',
      'userProfiles',
      'owner_profiles',
      'ownerProfiles',
      'facilities',
      'fields',
      'bookings',
      'payments',
      'notifications',
    ];
    for (const k of preferredKeys) {
      if (Array.isArray(res.data[k])) return res.data[k];
    }
    for (const val of Object.values(res.data)) {
      if (Array.isArray(val)) return val;
    }
  }
  if (typeof res === 'object') {
    for (const val of Object.values(res)) {
      if (Array.isArray(val)) return val;
    }
  }
  return [];
}

export function flattenUserFields(item) {
  if (!item || typeof item !== 'object') return {};
  const nested = item.user || item.User || item.account || item.profile || {};
  return {
    ...nested,
    ...item,
  };
}

export function statusBadgeVariant(status) {
  const s = String(status || '').toUpperCase();
  if (['APPROVED', 'CONFIRMED', 'PAID', 'ACTIVE', 'COMPLETED'].includes(s)) {
    return 'success';
  }
  if (['PENDING', 'PARTIALLY_PAID', 'IN_USE'].includes(s)) {
    return 'warning';
  }
  if (['REJECTED', 'CANCELLED', 'SUSPENDED', 'FAILED', 'UNPAID'].includes(s)) {
    return 'danger';
  }
  if (['INACTIVE'].includes(s)) {
    return 'neutral';
  }
  return 'info';
}
