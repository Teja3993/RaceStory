const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

async function apiRequest(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
    ...options,
  });

  const body = await res.json().catch(() => null);

  if (!res.ok) {
    const message = body?.error?.message || `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    err.code = body?.error?.code || 'REQUEST_FAILED';
    err.retryable = Boolean(body?.error?.retryable);
    throw err;
  }

  return body;
}

export const apiGet = (path) => apiRequest(path, { method: 'GET' });
export const apiPost = (path, data) =>
  apiRequest(path, { method: 'POST', body: JSON.stringify(data) });
export const apiPatch = (path, data) =>
  apiRequest(path, { method: 'PATCH', body: JSON.stringify(data) });
export const apiDelete = (path) => apiRequest(path, { method: 'DELETE' });
