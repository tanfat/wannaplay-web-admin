const STORAGE_TOKEN_KEY = 'wannaplay_admin_token';
const STORAGE_USER_KEY = 'wannaplay_admin_user';
const STORAGE_API_BASE_KEY = 'wannaplay_admin_api_base';

export function getDefaultApiBase() {
  return import.meta.env.VITE_API_BASE_URL || '/api';
}

export function getApiBase() {
  return localStorage.getItem(STORAGE_API_BASE_KEY) || getDefaultApiBase();
}

export function setApiBase(url) {
  const cleaned = String(url || '').trim().replace(/\/+$/, '');
  if (!cleaned) {
    localStorage.removeItem(STORAGE_API_BASE_KEY);
    return;
  }
  localStorage.setItem(STORAGE_API_BASE_KEY, cleaned);
}

export function getStoredSession() {
  const token = localStorage.getItem(STORAGE_TOKEN_KEY);
  const rawUser = localStorage.getItem(STORAGE_USER_KEY);
  let user = null;
  if (rawUser) {
    try {
      user = JSON.parse(rawUser);
    } catch {
      user = null;
    }
  }
  return { token, user };
}

export function saveSession(token, user) {
  localStorage.setItem(STORAGE_TOKEN_KEY, token);
  localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(user || {}));
}

export function clearSession() {
  localStorage.removeItem(STORAGE_TOKEN_KEY);
  localStorage.removeItem(STORAGE_USER_KEY);
}

let unauthorizedHandler = null;
export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

export async function apiRequest(path, options = {}) {
  const base = getApiBase();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${base}${normalizedPath}`;

  const { token } = getStoredSession();
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
      body: isFormData
        ? options.body
        : options.body !== undefined
          ? JSON.stringify(options.body)
          : undefined,
    });
  } catch (err) {
    throw new Error(
      `Không thể kết nối máy chủ (${base}). Kiểm tra mạng, Vite proxy hoặc cấu hình CORS: ${err.message}`
    );
  }

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  } else {
    const text = await response.text();
    payload = text ? { message: text } : null;
  }

  if (response.status === 401 && unauthorizedHandler && !options.skipAuthRedirect) {
    unauthorizedHandler(payload?.message || 'Phiên đăng nhập hết hạn.');
  }

  if (!response.ok || (payload && payload.success === false)) {
    const msg =
      payload?.message ||
      payload?.error ||
      `HTTP ${response.status} (${response.statusText || 'Request failed'})`;
    const error = new Error(msg);
    error.status = response.status;
    error.payload = payload;
    throw error;
  }

  return payload;
}
