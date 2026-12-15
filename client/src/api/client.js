export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
).replace(/\/+$/, '');

export const TOKEN_STORAGE_KEY = 'padp_digital_token';

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage failures in restricted contexts
  }
}

export function clearToken() {
  setToken(null);
}

function formatErrorMessage(payload, fallbackStatus) {
  if (!payload || typeof payload !== 'object') {
    return `Request failed (${fallbackStatus})`;
  }

  const baseMessage = payload.error || payload.message || `Request failed (${fallbackStatus})`;
  const parts = [];

  if (payload.details && typeof payload.details === 'object' && !Array.isArray(payload.details)) {
    for (const [field, messages] of Object.entries(payload.details)) {
      if (Array.isArray(messages) && messages.length > 0) {
        const prettyField = field.replace(/_/g, ' ');
        parts.push(`${prettyField}: ${messages.join(', ')}`);
      }
    }
  }

  if (Array.isArray(payload.formErrors) && payload.formErrors.length > 0) {
    parts.push(...payload.formErrors);
  }

  if (parts.length > 0) {
    return `${baseMessage} — ${parts.join(' • ')}`;
  }

  return baseMessage;
}

function buildUrl(path, queryParams) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${API_BASE_URL}${normalizedPath}`);

  if (queryParams && typeof queryParams === 'object') {
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url.toString();
}

function handleUnauthorized(path) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  if (normalizedPath.startsWith('/auth/login')) {
    return;
  }
  clearToken();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('padp:unauthorized'));
  }
}

async function request(method, path, { body, params, timeoutMs } = {}) {
  const url = buildUrl(path, params);
  const headers = {
    Accept: 'application/json',
  };

  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const init = { method, headers };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }

  let controller = null;
  let timerId = null;
  if (Number.isFinite(timeoutMs) && timeoutMs > 0 && typeof AbortController !== 'undefined') {
    controller = new AbortController();
    init.signal = controller.signal;
    timerId = setTimeout(() => controller.abort(), timeoutMs);
  }

  let response;
  try {
    response = await fetch(url, init);
  } catch (fetchErr) {
    if (fetchErr?.name === 'AbortError') {
      const timeoutError = new Error('The request timed out while waiting for the server.');
      timeoutError.status = 504;
      timeoutError.isTimeout = true;
      throw timeoutError;
    }
    const networkError = new Error(
      'Unable to reach the PADP API server. Please check that the server is running.',
    );
    networkError.isNetworkError = true;
    throw networkError;
  } finally {
    if (timerId) {
      clearTimeout(timerId);
    }
  }

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const data = isJson
    ? await response.json().catch(() => null)
    : await response.text().catch(() => '');

  if (response.status === 401) {
    handleUnauthorized(path);
  }

  if (!response.ok) {
    const err = new Error(formatErrorMessage(data, response.status));
    err.status = response.status;
    err.data = data;
    if (!isJson && [502, 503, 504].includes(response.status)) {
      err.isGatewayError = true;
    }
    if (data && typeof data === 'object' && data.errors && typeof data.errors === 'object') {
      err.errors = data.errors;
    }
    throw err;
  }

  return data;
}

async function downloadCsv(path, filename = 'padp-export.csv', params) {
  const url = buildUrl(path, params);
  const headers = { Accept: 'text/csv, */*' };
  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(url, { method: 'GET', headers });
  } catch {
    throw new Error('Unable to reach the PADP API server for CSV export.');
  }

  if (response.status === 401) {
    handleUnauthorized(path);
  }

  if (!response.ok) {
    const errData = await response.json().catch(() => null);
    const err = new Error(formatErrorMessage(errData, response.status));
    err.status = response.status;
    err.data = errData;
    if (errData && typeof errData === 'object' && errData.errors && typeof errData.errors === 'object') {
      err.errors = errData.errors;
    }
    throw err;
  }

  const blob = await response.blob();
  const objectUrl = window.URL.createObjectURL(blob);
  try {
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    window.URL.revokeObjectURL(objectUrl);
  }
}

export const api = {
  get: (path, params, options = {}) => request('GET', path, { params, ...options }),
  post: (path, body, params, options = {}) => request('POST', path, { body, params, ...options }),
  patch: (path, body, params, options = {}) => request('PATCH', path, { body, params, ...options }),
  del: (path, params, options = {}) => request('DELETE', path, { params, ...options }),
  downloadCsv,
};

export default api;
