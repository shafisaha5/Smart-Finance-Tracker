
const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

let token = localStorage.getItem('token');

export const setToken = (t) => {
  token = t;
  t
    ? localStorage.setItem('token', t)
    : localStorage.removeItem('token');
};

export const hasToken = () => !!token;

export async function api(path, method = 'GET', body) {
  const r = await fetch(`${API_URL}/api${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const d = await r.json().catch(() => ({}));

  if (!r.ok) {
    throw new Error(d.message || 'Request failed');
  }

  return d;
}
